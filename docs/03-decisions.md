# JUST-CODE — Architecture Decision Records

> **Version**: 1.0  
> **Related Docs**: [00-roadmap.md](./00-roadmap.md) · [02-project-state.md](./02-project-state.md)

---

## ADR-001: MongoDB Atlas (Cloud-Hosted, Not Containerized)

### Decision

Use MongoDB Atlas (cloud-managed) for all environments. Do **not** run MongoDB in a Docker container.

### Context

The platform needs a reliable, scalable document database. MongoDB is already in use (Mongoose 8). The choice is between self-hosted (Docker container) and managed (Atlas).

### Alternatives Considered

| Option | Pros | Cons |
|--------|------|------|
| **MongoDB Atlas** | Zero ops, automatic backups, scaling, monitoring, free tier | Vendor dependency, network latency, egress costs at scale |
| **MongoDB in Docker** | Full control, no vendor lock-in, local development parity | Requires ops expertise for backups, replication, security, upgrades |
| **PostgreSQL** | Strong ACID, relational queries, mature tooling | Major rewrite of all Mongoose models, different query patterns |

### Why Chosen

- **Explicitly requested** by the project owner ("make mongodb from website not container")
- Atlas free tier (M0) is sufficient for MVP/development
- Eliminates database operations burden (backups, patching, replication)
- Built-in monitoring and alerts
- Connection string in `.env` — easy to switch clusters

### Tradeoffs

- Network latency for DB queries (mitigated by Redis caching layer in Phase 2)
- Cost increases with scale (M10+ clusters for production)
- Cannot run platform fully offline

### Future Impact

- If latency becomes critical, add Redis caching aggressively
- For enterprise scale (>100K users), evaluate Atlas dedicated clusters or self-hosted with MongoDB Ops Manager

---

## ADR-002: Redis for Caching, Rate Limiting, and Queue Backing Store

### Decision

Use Redis as the shared infrastructure for caching, rate limiting, session management, leaderboard sorted sets, and as the backing store for BullMQ job queues.

### Context

Multiple features require low-latency data access patterns that MongoDB alone cannot efficiently serve: rate limiter counters, cached query results, real-time leaderboards, and job queue persistence.

### Alternatives Considered

| Option | Pros | Cons |
|--------|------|------|
| **Redis** | Blazing fast, versatile data structures (strings, hashes, sorted sets, pub/sub), BullMQ native support | Additional infrastructure to manage |
| **Memcached** | Simple, fast | No persistence, no data structures beyond key-value, no pub/sub |
| **In-memory (Node.js)** | Zero infrastructure | Lost on restart, doesn't scale across processes/instances |
| **MongoDB for caching** | No additional service | Too slow for rate limiting (10ms+ per query vs <1ms Redis) |

### Why Chosen

- BullMQ requires Redis — no alternative
- Redis sorted sets are ideal for leaderboards (O(log N) insert, O(log N) range queries)
- Pub/Sub enables Socket.IO horizontal scaling
- Rate limiting with Redis is industry standard (sliding window with atomic operations)
- Single service satisfies 5+ use cases

### Tradeoffs

- Additional service to deploy and monitor
- Redis data is ephemeral by default (mitigated: enable AOF persistence for queue data)
- Learning curve for team unfamiliar with Redis

### Future Impact

- Redis Cluster for horizontal scaling when single instance becomes bottleneck
- Consider Redis Cloud or AWS ElastiCache for managed option at scale

---

## ADR-003: BullMQ for Asynchronous Job Processing

### Decision

Use BullMQ (backed by Redis) for all asynchronous job processing: code execution submissions, notification delivery, and background tasks.

### Context

Code execution is the most resource-intensive operation on the platform. Running it synchronously in the Express request handler blocks the event loop and creates 10-30 second response times. An async queue system is needed where:
1. API immediately returns a job ID
2. Workers process jobs in the background
3. Results are delivered asynchronously (WebSocket or polling)

### Alternatives Considered

| Option | Pros | Cons |
|--------|------|------|
| **BullMQ** | Purpose-built for Node.js, Redis-backed, reliable, retries, priority queues, rate limiting, dashboard (Bull Board) | Redis dependency |
| **RabbitMQ** | Mature, language-agnostic, advanced routing | Separate infrastructure, heavier, less Node.js native |
| **AWS SQS** | Managed, scalable | Vendor lock-in, AWS dependency, polling-based |
| **Custom in-memory queue** | No dependencies | No persistence, no retries, no monitoring, lost on crash |
| **Agenda (MongoDB-backed)** | Uses existing MongoDB | Polling-based (slower), less battle-tested for high-throughput |

### Why Chosen

- Already using Redis (ADR-002) — zero additional infrastructure
- First-class Node.js/TypeScript support
- Built-in: retries with exponential backoff, job priority, delayed jobs, rate limiting, job events
- Bull Board provides admin UI for queue monitoring
- Used in production by major companies (Coinbase, Automattic)
- Existing codebase already has `ExecutionQueue` interface — BullMQ implementation is a clean swap

### Tradeoffs

- Tight coupling to Redis (acceptable since Redis is already required)
- Job serialization/deserialization overhead (negligible for our payload sizes)
- Workers must be deployed as separate processes

### Future Impact

- Multiple judge workers can consume from the same queue (horizontal scaling)
- Priority queues allow contest submissions to be processed before regular submissions
- Delayed jobs enable scheduled features (daily challenges, contest start)

---

## ADR-004: Self-Hosted Docker Sandbox for Code Execution

### Decision

Execute user-submitted code inside isolated Docker containers on our own infrastructure. Do **not** use Judge0 or any third-party execution API for production.

### Context

The current implementation uses Judge0 via RapidAPI, which has:
- Rate limits (100 requests/day on free tier)
- Network latency (500ms+ per request)
- Cost at scale ($50+/month for moderate usage)
- No control over execution environment
- The project requirements explicitly state: "must NOT use Judge0 or any third-party execution API"

### Alternatives Considered

| Option | Pros | Cons |
|--------|------|------|
| **Self-hosted Docker** | Full control, no rate limits, no per-execution cost, customizable | Must manage security (container escapes), resource limits, cleanup |
| **Judge0 self-hosted** | Pre-built solution, API compatible | Heavy Docker-in-Docker setup, complex deployment, still third-party code |
| **Judge0 RapidAPI** | Zero infrastructure, works immediately | Rate limited, costly at scale, latency, dependency, explicitly prohibited |
| **Firecracker microVMs** | Maximum isolation (VM-level) | Very complex setup, AWS-specific, overkill for MVP |
| **gVisor** | Better isolation than Docker | Additional layer of complexity, performance overhead |
| **nsjail / bubblewrap** | Lightweight sandboxing | Less mature, fewer resources, harder to configure |

### Why Chosen

- Docker is well-understood, well-documented, and widely deployed
- Provides sufficient isolation for a coding platform (network disabled, read-only FS, resource limits, no capabilities)
- Node.js `dockerode` library provides clean programmatic API
- Language-specific images ensure consistent execution environments
- One container per submission provides strong isolation between users
- Keep Judge0 provider as fallback for development (no Docker needed locally)

### Tradeoffs

- Requires VPS with Docker Engine (cannot run on serverless platforms like Vercel)
- Container cold-start adds 1-3 seconds per submission (mitigate: container pooling as future optimization)
- Security responsibility is on us (must keep images updated, monitor for escapes)
- More complex deployment than a managed service

### Future Impact

- Container pooling (pre-warmed containers) can reduce latency to <500ms
- Language plugin system: new languages just need a new Dockerfile
- Custom time/memory limits per problem
- Support for interactive problems, multi-file submissions

### Security Model

```
Container Isolation:
├── NetworkDisabled: true          # No internet access
├── ReadonlyRootfs: true           # Read-only root filesystem
├── Tmpfs: /sandbox (writable)     # Only /sandbox is writable
├── CapDrop: ['ALL']               # No Linux capabilities
├── PidsLimit: 64                  # Prevent fork bombs
├── Memory: 256MB (configurable)   # Hard memory limit
├── CpuPeriod/CpuQuota: 1 CPU     # CPU throttling
├── User: 'judge' (non-root)      # Non-root execution
└── Timeout: 10s (configurable)   # Kill after timeout
```

---

## ADR-005: JWT in HTTP-Only Cookies with Refresh Token Rotation

### Decision

Use JWT access tokens (15-minute TTL) and refresh tokens (7-day TTL) stored in HTTP-only, secure, SameSite cookies. Implement refresh token rotation (new pair on each refresh, old token invalidated).

### Context

The current implementation uses a single JWT with 7-day TTL stored in an HTTP-only cookie named `uid`. This is functional but has security issues:
- Long-lived tokens are dangerous if stolen (7-day window of compromise)
- No way to revoke a token (no refresh mechanism)
- No token rotation

### Alternatives Considered

| Option | Pros | Cons |
|--------|------|------|
| **JWT in HTTP-only cookies with refresh rotation** | Secure against XSS (HTTP-only), short access token window, revocable via refresh token DB | Two cookies, refresh logic complexity |
| **JWT in localStorage** | Simple implementation | Vulnerable to XSS, cannot use HTTP-only flag |
| **Session-based (server-side)** | Easy revocation, no client-side tokens | Stateful (requires Redis/DB for every request), doesn't scale as well |
| **OAuth2 with external provider** | Delegated auth, less code | Dependency on external service, complex for email/password auth |

### Why Chosen

- HTTP-only cookies prevent JavaScript access (XSS protection)
- Short-lived access tokens (15min) limit compromise window
- Refresh token rotation detects token theft (reuse of rotated token invalidates entire family)
- Already using cookies — minimal migration effort
- Supports horizontal scaling (stateless access token verification, stateful refresh only on rotation)

### Tradeoffs

- More complex auth flow (access + refresh + rotation logic)
- Refresh tokens need DB storage (small overhead)
- Cross-domain deployments require `SameSite: None` + `Secure` (already handled in existing code)

### Future Impact

- Device management: refresh tokens can be tracked per device
- "Sign out everywhere" feature: invalidate all refresh tokens
- Token blacklisting can be added via Redis for immediate revocation if needed

---

## ADR-006: Socket.IO for Real-Time Communication

### Decision

Use Socket.IO for all real-time communication: submission status updates, contest leaderboard updates, coding room collaboration, notifications, and chat.

### Context

The platform needs real-time bidirectional communication for multiple features. The judge worker needs to push submission results to the frontend without the client polling. Contests need live leaderboard updates. Coding rooms need synchronized editors.

### Alternatives Considered

| Option | Pros | Cons |
|--------|------|------|
| **Socket.IO** | Auto-reconnection, room management, fallback transports, mature ecosystem, Redis adapter for scaling | Slightly heavier than raw WebSockets |
| **Raw WebSockets** | Minimal overhead, native browser API | No auto-reconnect, no rooms, no fallback, more manual work |
| **Server-Sent Events (SSE)** | Simple, HTTP-based, auto-reconnect | Unidirectional (server → client only), no rooms |
| **Long Polling** | Works everywhere, no special infrastructure | Higher latency, more server load |
| **Pusher / Ably** | Managed, scalable | Cost, vendor dependency, limited customization |

### Why Chosen

- Room abstraction maps directly to our use cases (user rooms for submissions, contest rooms for leaderboards, coding rooms for collaboration)
- Auto-reconnection handles flaky connections
- Redis adapter enables horizontal scaling (multiple Socket.IO servers sharing state)
- Middleware support for JWT authentication on connection
- Large ecosystem and documentation
- Can share the same HTTP server with Express

### Tradeoffs

- Slightly larger bundle than raw WebSockets (~40KB gzipped)
- Need to manage connection lifecycle (memory leaks from abandoned connections)
- Redis adapter required for multi-instance deployments

### Future Impact

- Redis Pub/Sub adapter enables multiple API server instances
- Namespace separation for different feature areas (submissions, contests, rooms)

---

## ADR-007: OpenRouter as AI Provider

### Decision

Use OpenRouter API as the primary AI provider, replacing the current RapidAPI ChatGPT-42 proxy. Keep the provider interface to allow future swaps.

### Context

The current AI implementation uses a RapidAPI proxy (`chatgpt-42.p.rapidapi.com`) to access ChatGPT. The project owner explicitly requested OpenRouter ("also make ai thing with openrouter"). OpenRouter provides a unified API to access multiple LLMs (GPT-4, Claude, Llama, Gemini, etc.) with a single API key.

### Alternatives Considered

| Option | Pros | Cons |
|--------|------|------|
| **OpenRouter** | Access to 100+ models, single API key, pay-per-token, OpenAI-compatible API format, easy model switching | Third-party dependency, costs vary by model |
| **Direct OpenAI API** | First-party, reliable | Single vendor, higher cost, no model choice |
| **RapidAPI ChatGPT proxy** (current) | Already working | Unreliable proxy, rate limited, unclear data handling |
| **Self-hosted LLM (Ollama)** | No API costs, full control | Requires GPU, lower quality models, more infrastructure |
| **Google Gemini API** | Competitive pricing, generous free tier | Single vendor |

### Why Chosen

- **Explicitly requested** by the project owner
- OpenAI-compatible API format — minimal code changes (same request/response shape)
- Model flexibility: start with cost-effective models (e.g., `google/gemini-2.0-flash-exp`), upgrade to premium models for better quality
- Single API key for all models
- Existing `AIProvider` interface in codebase makes this a clean swap

### Tradeoffs

- Third-party dependency (mitigated by provider interface — can swap back)
- Per-token cost (mitigated by caching AI responses in Redis)
- Model availability depends on OpenRouter's partnerships

### Implementation Notes

```typescript
// OpenRouter uses OpenAI-compatible format
const response = await fetch('https://openrouter.ai/api/v1/chat/completions', {
  method: 'POST',
  headers: {
    'Authorization': `Bearer ${OPENROUTER_API_KEY}`,
    'HTTP-Referer': 'https://justcode.dev',  // Required by OpenRouter
    'X-Title': 'JUST-CODE',                  // Optional, shows in OpenRouter dashboard
    'Content-Type': 'application/json',
  },
  body: JSON.stringify({
    model: 'google/gemini-2.0-flash-exp',  // Configurable via env
    messages: [{ role: 'user', content: prompt }],
  }),
});
```

### Future Impact

- Can switch models without code changes (just update env var)
- A/B test different models for quality
- Cost optimization by routing different features to different models (cheap model for hints, expensive model for code review)

---

## ADR-008: Role-Based Access Control (RBAC)

### Decision

Implement a simple role-permission mapping RBAC system. Two roles initially (`user`, `admin`), with permission granularity for future extensibility.

### Context

The current codebase has a `role` field on the User model (`'user' | 'admin'`) but no middleware or permission system to enforce it. Admin routes don't exist yet, but will be needed for problem management, user moderation, and contest creation.

### Alternatives Considered

| Option | Pros | Cons |
|--------|------|------|
| **Simple role-permission map** | Easy to implement and understand, sufficient for current needs | Static permission mapping, no dynamic role creation |
| **CASL / AccessControl library** | Dynamic ability definitions, flexible | Additional dependency, learning curve, overkill for 2 roles |
| **Attribute-Based Access Control (ABAC)** | Fine-grained policies (e.g., "user can edit own problems") | Complex, overkill |
| **External auth service (Auth0, Clerk)** | Full-featured, managed | Vendor lock-in, cost, migration effort |

### Why Chosen

- Two roles (`user`, `admin`) cover all current use cases
- Permission enum provides granularity without role proliferation
- `requireRole(role)` and `requirePermission(perm)` middleware are 10-line implementations
- Can evolve to dynamic roles later by moving mapping to database
- No additional dependencies

### Design

```typescript
const ROLE_PERMISSIONS = {
  user: [],
  admin: ['MANAGE_PROBLEMS', 'MANAGE_USERS', 'MANAGE_CONTESTS', 'VIEW_ADMIN_DASHBOARD', 'MODERATE_CONTENT'],
} as const;

// Future: add 'moderator' role with subset of admin permissions
// Future: move mapping to DB for dynamic role management
```

### Tradeoffs

- Static mapping requires code deployment to change permissions
- No per-resource permissions (e.g., "user can edit their own discussion post" needs separate logic)

### Future Impact

- Add `moderator` role with `MODERATE_CONTENT` permission only
- Move role-permission mapping to database for admin-configurable roles
- Add resource-ownership checks (e.g., `requireOwnership(resource)`)

---

## ADR-009: Self-Hosted Judge Architecture (BullMQ + Docker + Socket.IO)

### Decision

Implement the judge as a separate Node.js worker process that:
1. Consumes jobs from a BullMQ queue
2. Spawns ephemeral Docker containers for code execution
3. Runs all testcases inside a single container per submission
4. Stores per-testcase results in the Submission document
5. Notifies the frontend via Socket.IO

### Context

This is the most critical architectural decision in the project. The judge system must be:
- **Secure**: untrusted code must not escape the sandbox
- **Reliable**: no lost submissions, no silent failures
- **Fast**: results within 10 seconds for typical problems
- **Observable**: admin can monitor queue depth, worker health, execution times
- **Scalable**: can add more workers to handle more submissions

### Design: Submission Lifecycle

```
User clicks "Submit"
        │
        ▼
POST /api/submissions/submit
        │
        ├─ Validate request (Zod)
        ├─ Create Submission { status: 'PENDING' }
        ├─ Enqueue job to BullMQ (submission queue)
        └─ Return { submissionId, status: 'PENDING' }  ← Immediate response
        
        ... Meanwhile, in the judge worker process ...
        
Judge Worker picks up job
        │
        ├─ Update Submission status → 'COMPILING'
        ├─ Emit Socket.IO: { event: 'submission:status', data: { status: 'COMPILING' } }
        │
        ├─ Create Docker container (language-specific image)
        ├─ Write source code to /sandbox/solution.{ext}
        ├─ Compile (if C/C++/Java)
        │   ├─ Success → continue
        │   └─ Failure → verdict: COMPILATION_ERROR, store output, notify, done
        │
        ├─ Update status → 'RUNNING'
        ├─ Emit Socket.IO: { event: 'submission:status', data: { status: 'RUNNING' } }
        │
        ├─ For each testcase (inside SAME container):
        │   ├─ Write stdin to file
        │   ├─ Execute with time/memory limits
        │   ├─ Capture stdout, stderr, exit code, runtime, memory
        │   ├─ Compare output with expected
        │   └─ Store testcase result
        │
        ├─ Update status → 'JUDGING'
        ├─ Calculate: overall verdict, total runtime, peak memory, score
        ├─ Update Submission with all results
        ├─ Update status → verdict (ACCEPTED / WRONG_ANSWER / etc.)
        │
        ├─ Emit Socket.IO: { event: 'submission:result', data: { verdict, testcaseResults, runtime, memory } }
        │
        └─ Cleanup: remove Docker container
```

### Why "Same Container for All Testcases"

Running all testcases in a single container (vs. one container per testcase):
- **Faster**: eliminates container creation overhead per testcase (1-3s each)
- **Consistent**: compilation happens once, all testcases use same binary
- **Simpler**: single container lifecycle to manage

The downside (shared state between testcases) is mitigated by clearing stdin/stdout between runs.

### Tradeoffs

- Separate worker process increases deployment complexity
- Docker dependency means the platform cannot run on serverless hosts
- Container cold-start adds latency (mitigate with future container pooling)
- Single container for all testcases means a crash in one testcase affects subsequent ones (acceptable — real judges work this way)

### Future Impact

- Add container pooling: keep warm containers for popular languages
- Add priority queues: contest submissions processed first
- Add judge scaling: deploy N worker instances on separate machines
- Add custom resource limits per problem
- Add interactive problem support (stdin/stdout interleaving)
