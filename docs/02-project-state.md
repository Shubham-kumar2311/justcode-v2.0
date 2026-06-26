# JUST-CODE — Project State

> **Version**: 1.0  
> **Last Updated**: 2026-06-27 (Phase 1.1 Security Fixes complete)  
> **Related Docs**: [00-roadmap.md](./00-roadmap.md) · [01-implementation-order.md](./01-implementation-order.md) · [04-milestones.md](./04-milestones.md)

---

## Completed

Features that are fully implemented and functional:

### Security (Phase 1.1)

| Feature | Files | Notes |
|---------|-------|-------|
| **Environment template** | [.env.example](file:///e:/JUSTCODE/.env.example) | Placeholder values only; documents all required env vars |
| **Git secret exclusion** | [.gitignore](file:///e:/JUSTCODE/.gitignore) | `.env` gitignored; not present in Git history |
| **XSS sanitization** | [ProblemDescription.tsx](file:///e:/JUSTCODE/frontend/src/features/problems/components/ProblemDescription.tsx) | DOMPurify sanitizes HTML before render |
| **Security headers** | [server.ts](file:///e:/JUSTCODE/backend/src/server.ts) | Helmet middleware applied globally |
| **Judge0 env decoupling** | [env.ts](file:///e:/JUSTCODE/backend/src/config/env.ts), [judge0.provider.ts](file:///e:/JUSTCODE/backend/src/features/execution/providers/judge0.provider.ts) | JUDGE0_API_KEY removed from typed env config; optional via process.env for dev fallback |

### RBAC (Phase 1.3)

| Feature | Files | Notes |
|---------|-------|-------|
| **Permission enum** | [permissions.ts](file:///e:/JUSTCODE/backend/src/shared/constants/permissions.ts) | Defines strongly typed permissions |
| **Role-permission mapping** | [roles.ts](file:///e:/JUSTCODE/backend/src/shared/constants/roles.ts) | Maps roles to permissions |
| **RBAC Middleware** | [requireRole.middleware.ts](file:///e:/JUSTCODE/backend/src/middleware/requireRole.middleware.ts), [requirePermission.middleware.ts](file:///e:/JUSTCODE/backend/src/middleware/requirePermission.middleware.ts) | `requireRole` and `requirePermission` middlewares |
| **JWT role payload** | [auth.service.ts](file:///e:/JUSTCODE/backend/src/features/auth/auth.service.ts) | JWT payload now includes user role |

### Rate Limiting (Phase 1.4)

| Feature | Files | Notes |
|---------|-------|-------|
| **Rate limiter configs** | [rateLimiter.middleware.ts](file:///e:/JUSTCODE/backend/src/middleware/rateLimiter.middleware.ts) | Defines global, auth, execution, ai, and submission limits |
| **Applied to routes** | [server.ts](file:///e:/JUSTCODE/backend/src/server.ts), [*.routes.ts](file:///e:/JUSTCODE/backend/src/features/) | Applied rate limiters globally and per-route |

### Backend

| Feature | Files | Notes |
|---------|-------|-------|
| **Express server with TypeScript** | [server.ts](file:///e:/JUSTCODE/backend/src/server.ts) | Clean setup with middleware chain, 8 route mounts |
| **MongoDB connection** | [db.ts](file:///e:/JUSTCODE/backend/src/config/db.ts) | MongoDB Atlas via Mongoose 8 |
| **Environment config** | [env.ts](file:///e:/JUSTCODE/backend/src/config/env.ts) | Typed config with validation and fallbacks |
| **CORS config** | [cors.ts](file:///e:/JUSTCODE/backend/src/config/cors.ts) | Dev/prod aware |
| **JWT authentication** | [auth.service.ts](file:///e:/JUSTCODE/backend/src/features/auth/auth.service.ts) | Login, signup, JWT generation, bcrypt hashing |
| **OAuth (Google + GitHub)** | [passport.ts](file:///e:/JUSTCODE/backend/src/config/passport.ts) | Auto-creates users, handles email linking, generates unique usernames |
| **Dual-hash password migration** | [auth.service.ts](file:///e:/JUSTCODE/backend/src/features/auth/auth.service.ts#L77-L100) | Legacy HMAC-SHA256 → bcrypt on login |
| **User model** | [user.model.ts](file:///e:/JUSTCODE/backend/src/features/users/user.model.ts) | Schema with solvedProblems tracking |
| **User profile CRUD** | [user.service.ts](file:///e:/JUSTCODE/backend/src/features/users/user.service.ts) | Get profile with stats, update profile |
| **Problem model** | [problem.model.ts](file:///e:/JUSTCODE/backend/src/features/problems/problem.model.ts) | Basic schema with examples, run_test, constraints |
| **Problem listing with pagination** | [problem.service.ts](file:///e:/JUSTCODE/backend/src/features/problems/problem.service.ts) | Paginated, filterable by difficulty and search |
| **Problem detail with user status** | [problem.service.ts](file:///e:/JUSTCODE/backend/src/features/problems/problem.service.ts#L48-L84) | Returns last submission code/language for the user |
| **Submission model** | [submission.model.ts](file:///e:/JUSTCODE/backend/src/features/submissions/submission.model.ts) | With testCaseResults, indexes for efficient queries |
| **Submission creation + history** | [submission.service.ts](file:///e:/JUSTCODE/backend/src/features/submissions/submission.service.ts) | Submit code, update user stats, paginated history |
| **Execution provider interface** | [execution.types.ts](file:///e:/JUSTCODE/backend/src/features/execution/execution.types.ts) | Strategy pattern: `ExecutionProvider` interface |
| **Judge0 provider** | [judge0.provider.ts](file:///e:/JUSTCODE/backend/src/features/execution/providers/judge0.provider.ts) | Full implementation with base64 encoding/decoding |
| **In-memory execution queue** | [execution.queue.ts](file:///e:/JUSTCODE/backend/src/features/execution/execution.queue.ts) | Stub queue that directly awaits provider |
| **Parallel test execution** | [execution.service.ts](file:///e:/JUSTCODE/backend/src/features/execution/execution.service.ts) | `Promise.all` for all testcases |
| **AI provider interface** | [ai.types.ts](file:///e:/JUSTCODE/backend/src/features/ai/ai.types.ts) | Strategy pattern: `AIProvider` interface |
| **RapidAPI AI provider** | [rapidapi.provider.ts](file:///e:/JUSTCODE/backend/src/features/ai/providers/rapidapi.provider.ts) | Working ChatGPT-42 integration |
| **AI hint, review, complexity** | [ai.service.ts](file:///e:/JUSTCODE/backend/src/features/ai/ai.service.ts) | 3 prompt-based AI endpoints |
| **Zod validation middleware** | [validate.middleware.ts](file:///e:/JUSTCODE/backend/src/middleware/validate.middleware.ts) | Factory pattern, supports body/query/params |
| **Centralized error handler** | [errorHandler.middleware.ts](file:///e:/JUSTCODE/backend/src/middleware/errorHandler.middleware.ts) | Handles AppError, Mongoose validation, duplicate key |
| **Custom error classes** | [errors/](file:///e:/JUSTCODE/backend/src/shared/errors) | AppError, NotFoundError, ValidationError, UnauthorizedError, ConflictError |
| **Language constants** | [languages.ts](file:///e:/JUSTCODE/backend/src/shared/constants/languages.ts) | 5 languages with Judge0 IDs and default code |
| **Auth middleware (optional)** | [auth.middleware.ts](file:///e:/JUSTCODE/backend/src/middleware/auth.middleware.ts) | Parses JWT, sets req.user, never blocks |
| **RequireAuth middleware** | [requireAuth.middleware.ts](file:///e:/JUSTCODE/backend/src/middleware/requireAuth.middleware.ts) | Blocks unauthenticated requests |
| **Pagination validator** | [pagination.validator.ts](file:///e:/JUSTCODE/backend/src/shared/validators/pagination.validator.ts) | Shared pagination schema with coercion |
| **ObjectId validator** | [objectId.validator.ts](file:///e:/JUSTCODE/backend/src/shared/validators/objectId.validator.ts) | MongoDB ObjectId format validation |

### Frontend

| Feature | Files | Notes |
|---------|-------|-------|
| **React 19 + Vite + TypeScript** | [package.json](file:///e:/JUSTCODE/frontend/package.json) | Modern stack with latest versions |
| **React Query 5** | [react-query.ts](file:///e:/JUSTCODE/frontend/src/lib/react-query.ts) | Configured with 5min stale time |
| **Axios with proxy** | [axios.ts](file:///e:/JUSTCODE/frontend/src/lib/axios.ts) | Proxied `/api`, withCredentials for cookies |
| **Auth context + provider** | [AuthContext.tsx](file:///e:/JUSTCODE/frontend/src/context/AuthContext.tsx) | Check auth on mount via GET /auth/me |
| **Route lazy loading** | [AppRouter.tsx](file:///e:/JUSTCODE/frontend/src/routes/AppRouter.tsx) | 6 routes with React.lazy + Suspense |
| **Protected routes** | [ProtectedRoute.tsx](file:///e:/JUSTCODE/frontend/src/components/ProtectedRoute.tsx) | Redirects to /login with return path |
| **Landing page** | [LandingPage.tsx](file:///e:/JUSTCODE/frontend/src/pages/LandingPage.tsx) | Hero + features section |
| **Login page (email + OAuth)** | [LoginPage.tsx](file:///e:/JUSTCODE/frontend/src/features/auth/pages/LoginPage.tsx) | Form + Google/GitHub OAuth buttons |
| **Signup page** | [SignupPage.tsx](file:///e:/JUSTCODE/frontend/src/features/auth/pages/SignupPage.tsx) | Username + email + password form |
| **Problem list with search/filter** | [ProblemsPage.tsx](file:///e:/JUSTCODE/frontend/src/features/problems/pages/ProblemsPage.tsx) | Table with search, difficulty filter, pagination |
| **Problem detail (split pane)** | [ProblemDetailPage.tsx](file:///e:/JUSTCODE/frontend/src/features/problems/pages/ProblemDetailPage.tsx) | 40/60 split: description left, editor+terminal right |
| **CodeMirror editor** | [CodeEditor.tsx](file:///e:/JUSTCODE/frontend/src/features/problems/components/CodeEditor.tsx) | 5 language extensions, VSCode dark theme |
| **Terminal with AI tab** | [Terminal.tsx](file:///e:/JUSTCODE/frontend/src/features/problems/components/Terminal.tsx) | Output display + Ask AI chat interface |
| **Problem description** | [ProblemDescription.tsx](file:///e:/JUSTCODE/frontend/src/features/problems/components/ProblemDescription.tsx) | Title, difficulty badge, description, examples, constraints |
| **Stopwatch timer** | [Stopwatch.tsx](file:///e:/JUSTCODE/frontend/src/features/problems/components/Stopwatch.tsx) | Start/pause/reset timer |
| **Profile page with stats** | [ProfilePage.tsx](file:///e:/JUSTCODE/frontend/src/features/users/pages/ProfilePage.tsx) | Stats cards, submission history, settings form |
| **Layout + Navbar** | [Layout.tsx](file:///e:/JUSTCODE/frontend/src/components/Layout.tsx), [Navbar.tsx](file:///e:/JUSTCODE/frontend/src/components/Navbar.tsx) | Sticky nav, auth-aware, footer |
| **CSS design system** | [index.css](file:///e:/JUSTCODE/frontend/src/index.css) | Dark theme, CSS variables, glassmorphism, animations |

---

## Partial

Features that are started but incomplete:

| Feature | What Exists | What's Missing |
|---------|-------------|----------------|
| **Problem model** | Basic schema with `id`, `title`, `slug`, `difficulty`, `description`, `examples`, `run_test`, `constraints`, `input_form` | Missing: `frontend_id`, `topics[]`, `companies[]`, `hints[]`, `code_snippets{}`, `solution`, `follow_ups[]`, `acceptance_rate`, `total_submissions`, `is_premium`, `status` |
| **Submission model** | `userId`, `problemId`, `code`, `language`, `testCaseResults[]`, `status` (Solved/Attempted) | Missing: `verdict` (detailed status enum), `runtime`, `memory`, `score`, `compilationOutput`, `executionLogs[]`, `totalTestcases`, `passedTestcases` |
| **Code execution** | Judge0 via RapidAPI works (synchronous) | Missing: Docker-based self-hosted judge, async queue, real-time result delivery |
| **AI features** | Hint, review, complexity — all work via RapidAPI | Missing: OpenRouter provider, AI debugger, AI interview mode |
| **Search** | Basic regex search on title + description | Missing: full-text search, autocomplete, topic/company filters, relevance ranking, Redis caching |
| **Problem data** | `problems.json` has rich data (15 language code snippets, hints, solutions, topics) | Data not migrated to MongoDB; DB model lacks these fields |
| **Testcase storage** | Hidden tests in `problem.run_test` field | Missing: separate Testcase collection, sample vs hidden distinction, ordering, explanations |
| **Docker execution** | `DockerProvider` class exists with interface | Stub implementation — returns `isAvailable: false`, `execute` throws "not implemented" |
| **OpenAI provider** | `OpenAIProvider` class exists with interface | Stub implementation — throws "not implemented" |
| **Contest system** | Route file exists, returns "coming soon" | No model, service, controller, or frontend |
| **Leaderboard** | Route file exists, returns "coming soon" | No model, service, controller, or frontend |

---

## Missing

Features with zero implementation:

### Infrastructure
- Redis integration
- BullMQ job queues
- Socket.IO / WebSocket
- Docker sandbox manager
- Judge worker process
- Nginx reverse proxy
- Docker Compose
- CI/CD pipeline (GitHub Actions)

### Security
- Refresh token rotation
- ~~RBAC permission system~~ ✅
- ~~Rate limiting~~ ✅ (In-memory, Redis pending)
- CSRF protection (beyond SameSite cookie)
- ~~Security headers (Helmet)~~ ✅
- ~~Input sanitization (XSS in ProblemDescription)~~ ✅
- API versioning

### Core Features
- Saved code / drafts
- Bookmarks
- Submission replay / code playback
- Per-testcase runtime/memory metrics
- Execution logs

### Community
- Discussions
- Comments
- Likes / upvotes
- Achievements
- Streaks
- Daily challenges
- Progress heatmap
- Public user profiles

### Collaboration
- Coding rooms
- Shared editor
- Real-time chat
- Pair programming
- Spectator mode
- Friend invites / battles

### Platform
- Notifications system
- User settings page
- Analytics
- Premium features / paywall
- Mobile responsiveness polish
- SEO meta tags
- Accessibility compliance
- Feature flags

### Administration
- Admin dashboard
- Problem CRUD via UI
- Testcase management UI
- User moderation
- Audit logs
- Reports
- Queue monitoring

### Data / Models
- Companies collection / tags
- Learning paths
- Playlists

### Testing & Monitoring
- Unit tests
- Integration tests
- API tests
- E2E tests
- Load tests
- Structured logging (Winston/Pino)
- Health check endpoints
- Error tracking (Sentry)
- Performance monitoring (Prometheus/Grafana)

---

## Technical Debt

| ID | Issue | Location | Severity | Recommendation |
|----|-------|----------|----------|---------------|
| TD-1 | **Secrets committed to Git** | [.env](file:///e:/JUSTCODE/.env) | 🟢 Resolved | `.env` gitignored; `.env.example` added; `.env` not in Git history. **Action required**: rotate MongoDB Atlas password and OAuth credentials in provider consoles if previously exposed elsewhere. |
| TD-2 | **Weak JWT secret** | `.env` | 🟢 Resolved | Local `.env` updated with 64+ char dev secret; production must use cryptographically random value per `.env.example` |
| TD-3 | **XSS via dangerouslySetInnerHTML** | [ProblemDescription.tsx](file:///e:/JUSTCODE/frontend/src/features/problems/components/ProblemDescription.tsx#L41) | 🟢 Resolved | DOMPurify sanitizes description HTML before render |
| TD-4 | **No refresh tokens** | Auth system | 🟡 High | Access tokens are long-lived (7d). Implement refresh token rotation |
| TD-5 | **Console-based logger** | [logger.ts](file:///e:/JUSTCODE/backend/src/utils/logger.ts) | 🟡 Medium | Replace with Winston/Pino for structured logging, log levels, transports |
| TD-6 | **Duplicated `authMiddleware` application** | [problem.routes.ts](file:///e:/JUSTCODE/backend/src/features/problems/problem.routes.ts#L11-L12) applies `authMiddleware` per route, but `server.ts` already applies it globally | 🟢 Low | Remove redundant per-route `authMiddleware` calls in problem and execution routes |
| TD-7 | **`mongoose.model('Submission')` direct call** | [problem.service.ts](file:///e:/JUSTCODE/backend/src/features/problems/problem.service.ts#L69) | 🟢 Low | Import `Submission` model directly instead of `mongoose.model()` |
| TD-8 | **Legacy root package.json** | [package.json](file:///e:/JUSTCODE/package.json) | 🟡 Medium | References old `app.js` entry point that doesn't exist. Remove entirely. |
| TD-9 | **Legacy vercel.json** | [vercel.json](file:///e:/JUSTCODE/vercel.json) | 🟡 Medium | References old `app.js`. Remove or update for new architecture. |
| TD-10 | **`any` type casts in controllers** | Multiple controller files, e.g., `req.query as any` | 🟢 Low | Use proper Zod-inferred types |
| TD-11 | **Unbounded `solvedProblems[]` array in User model** | [user.model.ts](file:///e:/JUSTCODE/backend/src/features/users/user.model.ts#L48-L61) | 🟡 Medium | Power users with 1000+ submissions will degrade performance. Consider separate UserStats collection. |
| TD-12 | **No `HttpStatus` enum usage** | [http-status.ts](file:///e:/JUSTCODE/backend/src/shared/constants/http-status.ts) is defined but unused | 🟢 Low | Replace hardcoded status numbers (200, 201, 400) with enum values |
| TD-13 | **Frontend: inline styles everywhere** | All frontend components use `style={{}}` objects | 🟡 Medium | Extract to CSS classes or CSS modules for maintainability |
| TD-14 | **`getDifficultyColor` duplicated** | Defined in both [ProblemsPage.tsx](file:///e:/JUSTCODE/frontend/src/features/problems/pages/ProblemsPage.tsx#L33-L40) and [ProblemDescription.tsx](file:///e:/JUSTCODE/frontend/src/features/problems/components/ProblemDescription.tsx#L16-L23) | 🟢 Low | Extract to shared utility |
| TD-15 | **No `.env.example` file** | Project root | 🟢 Resolved | `.env.example` created with documented placeholder values |

---

## Known Bugs

| ID | Bug | Location | Impact | Notes |
|----|-----|----------|--------|-------|
| BUG-1 | **`.env` is committed to Git with real credentials** | [.env](file:///e:/JUSTCODE/.env) | 🟢 Resolved | `.env` is gitignored and absent from Git history. Rotate Atlas/OAuth credentials manually if they were exposed in other copies or forks. |
| BUG-2 | **`run_test` field mismatch with `problems.json`** | Problem model expects `run_test[].input: string[]` and `run_test[].output: string`, but `problems.json` data structure uses different format (nested objects with named fields) | 🟡 Medium | Seed script must transform data format |
| BUG-3 | **Auth middleware applied twice on problem routes** | `server.ts` applies `authMiddleware` globally (line 34), and [problem.routes.ts](file:///e:/JUSTCODE/backend/src/features/problems/problem.routes.ts#L11-L12) applies it again per route | 🟢 Low | Double parsing of JWT cookie. Functional but wasteful. |
| BUG-4 | **`useEffect` dependency warning in ProblemDetailPage** | [ProblemDetailPage.tsx](file:///e:/JUSTCODE/frontend/src/features/problems/pages/ProblemDetailPage.tsx#L31-L42): `code` in dependency array causes unnecessary re-renders when typing | 🟡 Medium | Should use `useRef` for initial code check or remove `code` from deps |
| BUG-5 | **OAuth callback routes use relative redirect on failure** | [auth.routes.ts](file:///e:/JUSTCODE/backend/src/features/auth/auth.routes.ts#L32): `failureRedirect: '/login?error=OAuthFailed'` is a server-side path, but the frontend is a separate SPA | 🟢 Low | Should redirect to `${env.FRONTEND_URL}/login?error=OAuthFailed` |

---

## Current Architecture

```
JUSTCODE/
├── backend/                          # Express + TypeScript API server
│   └── src/
│       ├── server.ts                 # Entry: Express app + middleware + route mounts
│       ├── config/                   # DB, env, CORS, Passport OAuth
│       ├── middleware/               # auth, requireAuth, errorHandler, validate
│       ├── shared/                   # errors, constants, types, validators
│       ├── utils/                    # logger (console wrapper)
│       └── features/
│           ├── auth/                 # JWT + bcrypt + OAuth (routes/controller/service/validation)
│           ├── users/                # Profile CRUD (model/routes/controller/service/validation)
│           ├── problems/             # List + detail (model/routes/controller/service/validation)
│           ├── submissions/          # Submit + history (model/routes/controller/service/validation)
│           ├── execution/            # Code runner (providers/judge0, docker stub, queue, service)
│           ├── ai/                   # Hint/review/complexity (providers/rapidapi, openai stub)
│           ├── contests/             # Placeholder (single route returning "coming soon")
│           └── leaderboard/          # Placeholder (single route returning "coming soon")
│
├── frontend/                         # React 19 + Vite + TypeScript SPA
│   └── src/
│       ├── App.tsx                   # QueryClient + Router + AuthProvider
│       ├── main.tsx                  # ReactDOM entry
│       ├── index.css                 # Dark theme design system
│       ├── context/                  # AuthContext (check /auth/me on mount)
│       ├── lib/                      # axios (proxied), react-query config
│       ├── routes/                   # AppRouter (6 routes, lazy loaded)
│       ├── components/               # Layout, Navbar, ProtectedRoute
│       ├── pages/                    # LandingPage
│       └── features/
│           ├── auth/pages/           # LoginPage, SignupPage
│           ├── problems/pages/       # ProblemsPage, ProblemDetailPage
│           ├── problems/components/  # CodeEditor, Terminal, ProblemDescription, Stopwatch
│           └── users/pages/          # ProfilePage
│
├── problems.json                     # 2 sample problems with rich metadata
├── testcases.json                    # Hidden testcases for problem 1
├── .env.example                      # Environment template (safe to commit)
├── package.json                      # ⚠️ Legacy root (references nonexistent app.js)
└── vercel.json                       # ⚠️ Legacy (references nonexistent app.js)
```

### Request Flow

```
Browser → Vite Dev Proxy (/api) → Express Server
                                      │
                                      ├─ authMiddleware (parse JWT, set req.user)
                                      ├─ Route-specific middleware (requireAuth, validate)
                                      ├─ Controller (handles request)
                                      ├─ Service (business logic)
                                      ├─ Model (MongoDB via Mongoose)
                                      └─ errorHandler (catches thrown errors → JSON response)
```

### Authentication Flow

```
1. POST /api/auth/signup → bcrypt hash → save User → generate JWT → set HTTP-only cookie
2. POST /api/auth/login  → find user → compare bcrypt (or legacy HMAC + migrate) → JWT → cookie
3. GET  /api/auth/me     → requireAuth → return req.user from JWT payload
4. POST /api/auth/logout → clear cookie
5. GET  /api/auth/google → Passport → OAuth flow → find-or-create User → JWT → redirect to frontend
```

### Execution Flow (Current — Judge0)

```
1. POST /api/execution/run (or /api/submissions/submit)
2. ExecutionService.runCode(code, language, problemId)
3. Fetch problem from DB (includes run_test hidden testcases)
4. For each testcase, create ExecutionJob
5. InMemoryExecutionQueue.enqueue() → directly calls Judge0Provider.execute()
6. Judge0Provider: POST to judge0-ce.p.rapidapi.com with base64-encoded source + stdin
7. Wait for response (synchronous, blocking)
8. Parse result, compare stdout with expected output
9. Return all testCaseResults + submissionStatus to client
10. (If submit) Save Submission to DB, update User.solvedProblems
```

---

## Next Recommended Task

> **Priority 1: Refresh token authentication**
>
> **Specific task**: Items #8–15 in [01-implementation-order.md](./01-implementation-order.md) — Phase 1.2 Refresh Token Authentication
>
> **Rationale**: Security fixes (Phase 1.1) are complete. Short-lived access tokens with refresh rotation are the next foundation requirement before RBAC and rate limiting.
>
> **Estimated time**: 4–6 hours
