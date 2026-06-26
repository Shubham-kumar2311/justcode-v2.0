# JUST-CODE — Master Development Roadmap

> **Version**: 1.0  
> **Generated**: 2026-06-27  
> **Status**: Living Document  
> **Related Docs**: [01-implementation-order.md](./01-implementation-order.md) · [02-project-state.md](./02-project-state.md) · [03-decisions.md](./03-decisions.md) · [04-milestones.md](./04-milestones.md)

---

## Executive Summary

### Current Project Status

JUST-CODE is an online coding platform (LeetCode-style) currently in **early-stage development**. The core authentication, problem listing, basic code execution (via Judge0 RapidAPI), basic submission tracking, and AI-assisted hints are functional. The platform has a clean TypeScript monorepo with feature-based architecture.

**Production Readiness: ~18%**

| Area | Readiness |
|------|-----------|
| Authentication & User Management | 70% |
| Problem System | 40% |
| Code Execution / Judge | 15% |
| Submission System | 30% |
| AI Features | 25% |
| Community Features | 0% |
| Collaboration Features | 0% |
| Administration | 0% |
| Infrastructure (Redis, BullMQ, Docker, WebSocket) | 0% |
| Security Hardening | 15% |
| Testing | 0% |
| Deployment Pipeline | 5% |

### Overall Architecture

Monorepo with separate `backend/` (Express + TypeScript) and `frontend/` (React + Vite + TypeScript). MongoDB Atlas for persistence. Currently uses Judge0 RapidAPI for code execution (to be replaced with self-hosted Docker judge). AI features use RapidAPI ChatGPT proxy (to be replaced with OpenRouter).

### Main Technologies

| Layer | Technology |
|-------|-----------|
| Frontend | React 19, TypeScript, Vite 8, React Query 5, React Router 7, CodeMirror |
| Backend | Express 4, TypeScript, Mongoose 8, Zod, Passport (Google/GitHub OAuth) |
| Database | MongoDB Atlas (cloud-hosted) |
| Auth | JWT (HTTP-only cookies) + bcrypt + OAuth |
| Current Execution | Judge0 via RapidAPI (synchronous, blocking) |
| Current AI | RapidAPI ChatGPT proxy |

### Major Missing Features

1. **Self-hosted Docker judge** — Currently depends on Judge0 third-party API
2. **Redis + BullMQ** — No async job queue, no caching layer
3. **WebSocket (Socket.IO)** — No real-time result delivery
4. **RBAC** — Only basic user/admin enum, no permissions system
5. **Rate limiting** — No protection against API abuse
6. **Admin dashboard** — No admin UI or problem management
7. **Contest system** — Placeholder stub only
8. **Leaderboard** — Placeholder stub only
9. **Community features** — No discussions, comments, likes, streaks, achievements
10. **Collaboration** — No coding rooms, pair programming, real-time chat
11. **Search system** — Basic regex search only, no full-text or autocomplete
12. **Testing** — Zero test coverage
13. **CI/CD** — No pipeline, no Docker Compose
14. **Problem enrichment** — MongoDB model lacks topics, company tags, hints, code snippets, solutions (data exists in `problems.json` but not in DB schema)

---

## Final Target Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│                          CLIENTS                                 │
│   Browser (React SPA)  ·  Mobile (Future)  ·  API Consumers     │
└────────────┬────────────────────────┬───────────────────────────┘
             │ HTTPS                   │ WSS
             ▼                         ▼
┌─────────────────────────────────────────────────────────────────┐
│                     NGINX (Reverse Proxy)                        │
│   Static files · SSL termination · Rate limiting · Gzip         │
└────────────┬────────────────────────┬───────────────────────────┘
             │                         │
             ▼                         ▼
┌────────────────────────┐  ┌─────────────────────────┐
│   Express API Server   │  │   Socket.IO Server      │
│                        │  │                         │
│  ┌──────────────────┐  │  │  Real-time events:      │
│  │ Auth (JWT+OAuth) │  │  │  - Submission results   │
│  │ RBAC Middleware   │  │  │  - Contest updates      │
│  │ Rate Limiter      │  │  │  - Coding room sync     │
│  │ Validation (Zod)  │  │  │  - Notifications        │
│  └──────────────────┘  │  └────────────┬────────────┘
│                        │               │
│  Features:             │               │
│  - Auth                │               │
│  - Users / Profiles    │               │
│  - Problems (CRUD)     │               │
│  - Submissions         │               │
│  - Execution           │               │
│  - AI (OpenRouter)     │               │
│  - Contests            │               │
│  - Leaderboard         │               │
│  - Discussions         │               │
│  - Admin               │               │
│  - Search              │               │
│  - Notifications       │               │
└────────┬───────────────┘               │
         │                               │
         ▼                               │
┌──────────────────┐  ┌─────────────────────────────────┐
│  MongoDB Atlas   │  │         Redis                    │
│                  │  │                                  │
│  Collections:    │  │  - Session cache                 │
│  - Users         │  │  - Rate limiter counters         │
│  - Problems      │  │  - Search cache                  │
│  - Testcases     │  │  - Leaderboard sorted sets       │
│  - Submissions   │  │  - BullMQ job queue backing      │
│  - Contests      │  │  - Feature flags                 │
│  - Discussions   │  │  - Pub/Sub for Socket.IO         │
│  - etc.          │  │                                  │
└──────────────────┘  └──────────┬──────────────────────┘
                                 │
                                 ▼
                    ┌──────────────────────┐
                    │      BullMQ          │
                    │                      │
                    │  Queues:             │
                    │  - submission-queue   │
                    │  - execution-queue    │
                    │  - notification-queue │
                    │  - ai-queue           │
                    └──────────┬───────────┘
                               │
                               ▼
                    ┌──────────────────────┐
                    │   Judge Workers      │
                    │   (1..N instances)   │
                    │                      │
                    │  For each submission: │
                    │  1. Pull from queue   │
                    │  2. Spawn Docker      │
                    │  3. Compile + Run     │
                    │  4. Compare outputs   │
                    │  5. Calculate metrics │
                    │  6. Store results     │
                    │  7. Notify via WS     │
                    └──────────┬───────────┘
                               │
                               ▼
         ┌─────────────────────────────────────────┐
         │        Docker Sandbox Containers         │
         │                                         │
         │  Language Images:                       │
         │  - judge-cpp (GCC 13)                   │
         │  - judge-java (OpenJDK 21)              │
         │  - judge-python (Python 3.12)           │
         │  - judge-node (Node 20)                 │
         │  - judge-c (GCC 13)                     │
         │                                         │
         │  Isolation:                             │
         │  - No network                           │
         │  - Read-only root FS                    │
         │  - CPU/memory/PID limits                │
         │  - Automatic cleanup                    │
         └─────────────────────────────────────────┘
```

### Component Details

| Component | Technology | Hosting |
|-----------|-----------|---------|
| **Frontend** | React 19 + Vite (SPA) | Vercel / Nginx static |
| **Backend API** | Express 4 + TypeScript | VPS / Railway / Render |
| **Database** | MongoDB Atlas (managed) | Cloud (NOT containerized per requirement) |
| **Cache / Queue Store** | Redis 7 | VPS / Redis Cloud |
| **Job Queue** | BullMQ 5 | Runs inside backend process + separate worker processes |
| **Judge Workers** | Node.js processes | VPS with Docker daemon access |
| **Code Execution** | Docker containers (ephemeral) | VPS with Docker Engine |
| **Real-time** | Socket.IO 4 | Same server as Express (shared HTTP server) |
| **AI Provider** | OpenRouter API | External API (replaces current RapidAPI) |
| **Reverse Proxy** | Nginx | VPS (production only) |
| **Authentication** | JWT (access + refresh tokens in HTTP-only cookies) | N/A |
| **CI/CD** | GitHub Actions | GitHub |

---

## Development Phases

### Phase 1: Foundation Hardening
> **Goal**: Secure the existing codebase, fix technical debt, and establish infrastructure prerequisites.

| Attribute | Detail |
|-----------|--------|
| **Features** | Refresh token rotation, RBAC system, rate limiting, secrets rotation, input sanitization, structured logging, `.env.example` |
| **Dependencies** | None (builds on existing code) |
| **Estimated Complexity** | Medium |
| **Estimated Time** | 1–2 weeks |
| **Deliverables** | Hardened auth with refresh tokens; role-based middleware; rate limiter on all routes; secrets removed from Git; XSS fix in ProblemDescription |
| **Risks** | Refresh token migration may break existing sessions (mitigate: keep backward compat for 1 release) |
| **Definition of Done** | All auth flows use refresh tokens; RBAC middleware blocks non-admin from admin routes; rate limiter returns 429 on abuse; no secrets in `.env` committed to Git; XSS vector in `dangerouslySetInnerHTML` replaced with sanitized rendering |

**Why first**: Every subsequent feature depends on secure auth and proper authorization. Building on an insecure foundation creates compounding risk.

---

### Phase 2: Redis + BullMQ + Problem Enrichment
> **Goal**: Establish the async infrastructure backbone and enrich the problem data model to match production requirements.

| Attribute | Detail |
|-----------|--------|
| **Features** | Redis integration, BullMQ setup, enriched Problem model (topics, company tags, hints, code_snippets, solutions), Testcase model (separate collection), problem seeding script from `problems.json` / `testcases.json`, Redis caching for problem list/detail |
| **Dependencies** | Phase 1 (RBAC for admin problem management) |
| **Estimated Complexity** | Medium-High |
| **Estimated Time** | 1–2 weeks |
| **Deliverables** | Redis connected; BullMQ queue infrastructure ready; Problem schema enriched; Testcase collection created; seed script working; problem list cached in Redis |
| **Risks** | Redis connection failures need graceful degradation; enriched Problem model may require data migration |
| **Definition of Done** | `redis-cli ping` returns PONG from app; BullMQ can enqueue/dequeue test jobs; Problem model includes topics, companies, hints, code_snippets; testcases stored in separate collection; `npm run seed` populates DB from JSON files; problem list API serves from Redis cache with TTL |

**Why second**: Redis and BullMQ are prerequisites for the judge system (Phase 3). Enriched problem model is needed before building search, filters, and admin features.

---

### Phase 3: Self-Hosted Docker Judge
> **Goal**: Replace Judge0 with a fully self-hosted code execution engine using Docker containers, BullMQ workers, and Socket.IO for real-time results.

| Attribute | Detail |
|-----------|--------|
| **Features** | Docker sandbox manager, language-specific Docker images (C, C++, Java, Python, JavaScript), compilation pipeline, execution pipeline, output comparator, verdict generator, runtime/memory measurement, per-testcase results, judge worker process, Socket.IO integration for live result delivery, submission status lifecycle (PENDING → COMPILING → RUNNING → JUDGING → COMPLETED/ERROR) |
| **Dependencies** | Phase 2 (Redis + BullMQ) |
| **Estimated Complexity** | Very High |
| **Estimated Time** | 3–4 weeks |
| **Deliverables** | 5 Docker language images built; `DockerProvider` fully implemented; judge worker consuming from BullMQ; submissions return immediately with ID; results delivered via WebSocket; execution logs stored; Judge0 provider kept as fallback |
| **Risks** | Docker-in-Docker complexity; container escape vulnerabilities; resource exhaustion; cold-start latency on first container spawn |
| **Definition of Done** | User submits code → gets immediate `submissionId` → judge worker picks up job → spawns Docker container → compiles → executes all testcases → stores per-testcase results with runtime/memory → updates verdict → frontend receives result via Socket.IO within 10 seconds for typical problems |

**Why third**: The self-hosted judge is the platform's core differentiator and the most complex component. It must be stable before building contest and leaderboard features that depend on reliable execution.

---

### Phase 4: Submission System Upgrade + Search + AI Migration
> **Goal**: Complete the submission lifecycle, build production-grade search, and migrate AI to OpenRouter.

| Attribute | Detail |
|-----------|--------|
| **Features** | Enhanced submission model (runtime, memory, score, compilation output, execution logs), submission history with filters, submission replay, saved code (drafts), bookmarks, global search with autocomplete, advanced filters (topic, company, status, difficulty), sorting, text indexes, OpenRouter AI provider (replacing RapidAPI), AI code review, AI debugger, AI complexity analysis |
| **Dependencies** | Phase 3 (judge produces runtime/memory data), Phase 2 (enriched problem model for search) |
| **Estimated Complexity** | High |
| **Estimated Time** | 2–3 weeks |
| **Deliverables** | Full submission detail view; replay functionality; saved code per problem/language; bookmark system; search with autocomplete; OpenRouter integration; all 3 AI endpoints migrated |
| **Risks** | Search performance at scale; OpenRouter API rate limits / costs |
| **Definition of Done** | Submissions store runtime, memory, compilation output; users can view per-testcase results; saved code persists between sessions; bookmarks toggle works; search returns ranked results with autocomplete in <200ms; AI endpoints use OpenRouter; AI hint/review/complexity all functional |

**Why fourth**: Requires judge output data from Phase 3. Search requires enriched problem model from Phase 2.

---

### Phase 5: Community + Progress Tracking
> **Goal**: Add social and gamification features that drive user engagement and retention.

| Attribute | Detail |
|-----------|--------|
| **Features** | User progress tracking (solve count, streaks, heatmap), achievements system, daily challenges, discussions (per-problem), comments, likes/upvotes, user public profiles, playlists, learning paths |
| **Dependencies** | Phase 4 (complete submission data for progress tracking) |
| **Estimated Complexity** | Medium-High |
| **Estimated Time** | 2–3 weeks |
| **Deliverables** | Progress dashboard; streak tracking; achievement badges; daily challenge engine; discussion threads per problem; public profiles with stats |
| **Risks** | Gamification done poorly can feel hollow; discussion moderation needs consideration |
| **Definition of Done** | Profile shows solve count by difficulty + streak calendar; at least 10 achievements defined and earnable; daily challenge rotates at midnight UTC; users can post/comment on problem discussions; playlists can be created and shared |

**Why fifth**: Community features require a stable core platform. Progress tracking depends on reliable submission data.

---

### Phase 6: Contest System + Leaderboard
> **Goal**: Build competitive programming infrastructure with real-time contests and global leaderboards.

| Attribute | Detail |
|-----------|--------|
| **Features** | Contest creation (admin), contest registration, timed contest participation, contest leaderboard (real-time via Socket.IO), penalty-based scoring, virtual contests (replay past contests), global leaderboard (rating system), weekly/monthly leaderboards |
| **Dependencies** | Phase 3 (reliable judge), Phase 5 (progress tracking) |
| **Estimated Complexity** | High |
| **Estimated Time** | 2–3 weeks |
| **Deliverables** | Admin can create contests with problem sets; users register and compete; real-time leaderboard updates; virtual contest mode; global ranking system |
| **Risks** | Concurrent submissions during contests strain judge capacity; rating algorithm fairness |
| **Definition of Done** | Contest with 100 simultaneous users completes without judge failures; leaderboard updates within 5 seconds of submission; virtual contest reproduces original contest conditions; global leaderboard ranks users by rating |

**Why sixth**: Contests are a high-value feature but require bulletproof judge and submission systems.

---

### Phase 7: Admin Dashboard + Collaboration
> **Goal**: Build administrative tools and real-time collaboration features.

| Attribute | Detail |
|-----------|--------|
| **Features** | Admin dashboard (user management, problem CRUD, contest management, submission monitoring, audit logs, reports), coding rooms (invite-based), shared editor (operational transform or CRDT), real-time chat in rooms, spectator mode |
| **Dependencies** | Phase 1 (RBAC), Phase 3 (judge monitoring), Phase 6 (contest management) |
| **Estimated Complexity** | High |
| **Estimated Time** | 3–4 weeks |
| **Deliverables** | Full admin panel; problem creation/editing UI; user moderation tools; coding rooms with shared editor; in-room chat |
| **Risks** | Real-time collaboration (OT/CRDT) is inherently complex; admin panel scope creep |
| **Definition of Done** | Admin can CRUD problems with testcases via UI; admin can ban/unban users; admin can view audit logs; 2 users can edit same file in a coding room with conflict resolution; chat messages appear in <500ms |

**Why seventh**: Admin tools are internal-facing and don't block user-facing features. Collaboration requires stable WebSocket infrastructure from Phase 3.

---

### Phase 8: Production Launch Preparation
> **Goal**: Harden everything for production: testing, CI/CD, monitoring, documentation, performance optimization.

| Attribute | Detail |
|-----------|--------|
| **Features** | Docker Compose (full stack), GitHub Actions CI/CD, unit tests (Vitest + Jest), integration tests, API tests (Supertest), E2E tests (Playwright), structured logging (Winston/Pino), monitoring (health checks, Prometheus metrics), error tracking (Sentry), CDN for static assets, Gzip compression, bundle optimization, SEO meta tags, accessibility audit, mobile responsiveness polish, API documentation (Swagger/OpenAPI), deployment documentation |
| **Dependencies** | All previous phases |
| **Estimated Complexity** | Medium-High |
| **Estimated Time** | 2–3 weeks |
| **Deliverables** | `docker-compose.yml` that boots entire stack; CI pipeline runs tests on PR; >60% test coverage on critical paths; production logging; monitoring dashboard; API docs; deployment runbook |
| **Risks** | Test writing is time-consuming; monitoring setup varies by hosting provider |
| **Definition of Done** | `docker-compose up` starts backend, Redis, judge worker, and frontend; GitHub Actions runs lint + test on every PR; critical paths (auth, submission, judge) have test coverage; production errors logged to external service; API docs accessible at `/api/docs`; deployment documented step-by-step |

**Why last**: Launch prep should happen after all features are stable. Writing tests against changing APIs is wasteful.

---

## Feature Dependency Graph

```
                    ┌──────────────────┐
                    │  Phase 1:        │
                    │  Foundation      │
                    │  Hardening       │
                    │                  │
                    │  - Refresh Tokens│
                    │  - RBAC          │
                    │  - Rate Limiting │
                    │  - Security Fixes│
                    └────────┬─────────┘
                             │
                             ▼
                    ┌──────────────────┐
                    │  Phase 2:        │
                    │  Redis + BullMQ  │
                    │  + Problem       │
                    │    Enrichment    │
                    └────────┬─────────┘
                             │
                             ▼
                    ┌──────────────────┐
                    │  Phase 3:        │
                    │  Self-Hosted     │
                    │  Docker Judge    │
                    │  + Socket.IO     │
                    └────────┬─────────┘
                             │
                ┌────────────┼────────────┐
                │            │            │
                ▼            │            ▼
   ┌──────────────────┐     │  ┌──────────────────┐
   │  Phase 4:        │     │  │  Phase 5:        │
   │  Submissions +   │     │  │  Community +     │
   │  Search + AI     │     │  │  Progress        │
   └────────┬─────────┘     │  └────────┬─────────┘
            │               │           │
            └───────┬───────┘           │
                    │                   │
                    ▼                   │
           ┌──────────────────┐        │
           │  Phase 6:        │◄───────┘
           │  Contests +      │
           │  Leaderboard     │
           └────────┬─────────┘
                    │
                    ▼
           ┌──────────────────┐
           │  Phase 7:        │
           │  Admin +         │
           │  Collaboration   │
           └────────┬─────────┘
                    │
                    ▼
           ┌──────────────────┐
           │  Phase 8:        │
           │  Production      │
           │  Launch          │
           └──────────────────┘
```

### Per-Feature Dependencies

| Feature | Depends On |
|---------|-----------|
| RBAC | Refresh token auth |
| Rate Limiter | Redis (can start with in-memory, upgrade to Redis) |
| Problem Enrichment | RBAC (admin-only writes) |
| Testcase Collection | Problem enrichment |
| Redis Cache | Redis infrastructure |
| BullMQ Queues | Redis infrastructure |
| Docker Judge | BullMQ, Docker Engine |
| Socket.IO | Judge (for result delivery) |
| Submission Upgrade | Judge (for runtime/memory data) |
| Saved Code | Auth |
| Bookmarks | Auth |
| Search | Enriched problem model, text indexes |
| OpenRouter AI | Auth (to prevent abuse) |
| Progress Tracking | Submission data |
| Achievements | Progress tracking |
| Streaks | Progress tracking |
| Daily Challenges | Problem system, cron jobs |
| Discussions | Auth, problem system |
| Contests | Judge, RBAC (admin creates), Socket.IO (live leaderboard) |
| Leaderboard | Submission data, Redis sorted sets |
| Admin Dashboard | RBAC, all feature models |
| Coding Rooms | Socket.IO, auth |
| Shared Editor | Coding rooms, OT/CRDT |
| CI/CD | Docker Compose, test suite |

---

## Critical Path

The **minimum sequence** to reach a production-ready MVP:

```
1. Refresh Token Auth + RBAC + Rate Limiting + Security Fixes
                          ↓
2. Redis + BullMQ + Enriched Problem Model + Testcase Collection
                          ↓
3. Self-Hosted Docker Judge + Socket.IO + Submission Lifecycle
                          ↓
4. Search + Filters + OpenRouter AI
                          ↓
5. Progress Tracking + Basic Leaderboard
                          ↓
6. Docker Compose + CI/CD + Monitoring + Basic Tests
                          ↓
                   PRODUCTION MVP
```

**Estimated time to MVP**: 10–14 weeks of focused development.

Features **NOT** on the critical path for MVP:
- Contests / Virtual Contests
- Coding Rooms / Collaboration
- Discussions / Comments
- Achievements / Streaks / Daily Challenges
- Admin Dashboard (can use DB admin tools initially)
- Pair Programming / Spectator Mode
- Submission Replay / Code Playback
- Organizations / Classrooms

---

## Nice-to-Have Features

These features are valuable but not required for production launch. Ordered by impact:

| Priority | Feature | Complexity | Impact |
|----------|---------|-----------|--------|
| 1 | Contest System | High | Very High — competitive coding is a major draw |
| 2 | Daily Challenges | Low | High — drives daily active users |
| 3 | Achievements & Streaks | Medium | High — gamification improves retention |
| 4 | Discussions | Medium | Medium — community-generated content |
| 5 | Coding Rooms | High | Medium — differentiation from LeetCode |
| 6 | Virtual Contests | Medium | Medium — extends contest value |
| 7 | AI Interview Mode | Medium | Medium — resume value |
| 8 | Submission Replay | Medium | Low-Medium — nice visualization |
| 9 | Pair Programming | Very High | Low-Medium — niche use case |
| 10 | Organizations / Classrooms | High | Low — enterprise feature |
| 11 | Spectator Mode | Medium | Low — requires coding rooms first |
| 12 | Tournament Mode | High | Low — requires contest system first |
| 13 | Container Pooling | Medium | Low — optimization for scale |
| 14 | Language Plugin System | High | Low — extensibility for future |
