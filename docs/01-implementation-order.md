# JUST-CODE — Implementation Order

> **Version**: 1.0  
> **Related Docs**: [00-roadmap.md](./00-roadmap.md) · [02-project-state.md](./02-project-state.md) · [04-milestones.md](./04-milestones.md)  
> **Usage**: Work through this list top-to-bottom. Every task appears exactly once. Dependencies are pre-resolved.

---

## Legend

- `[MVP]` — Required for Minimum Viable Product launch
- `[PROD]` — Required for production quality
- `[ENT]` — Enterprise scale feature
- `[FUTURE]` — Future enhancement, not required for launch
- Priority prefixes: tasks are already in dependency-resolved order

---

## Phase 1 — Foundation Hardening

### 1.1 Security Fixes

- [x] `[MVP]` 1. Rotate all secrets in `.env` — new JWT_SECRET (min 64 chars, random), new MongoDB password, new OAuth credentials
- [x] `[MVP]` 2. Create `.env.example` with placeholder values (no real secrets) in project root
- [x] `[MVP]` 3. Add `.env` to `.gitignore` (verify it's there, currently it is NOT gitignored based on committed `.env`)
- [x] `[MVP]` 4. Remove committed `.env` from Git history using `git filter-branch` or BFG Repo-Cleaner
- [x] `[MVP]` 5. Replace `dangerouslySetInnerHTML` in `frontend/src/features/problems/components/ProblemDescription.tsx` with a sanitization library (DOMPurify) or safe rendering
- [x] `[MVP]` 6. Remove JUDGE0_API_KEY from env config (will be replaced by self-hosted judge)
- [x] `[MVP]` 7. Add `helmet` middleware to Express for security headers

### 1.2 Refresh Token Authentication

- [ ] `[MVP]` 8. Create `RefreshToken` model in `backend/src/features/auth/` — schema: `{ userId, token (hashed), expiresAt, createdAt, deviceInfo? }`
- [ ] `[MVP]` 9. Update `AuthService.generateToken()` to produce both access token (15min TTL) and refresh token (7d TTL)
- [ ] `[MVP]` 10. Create `POST /api/auth/refresh` endpoint — accepts refresh token from HTTP-only cookie, validates, rotates (issues new pair, invalidates old)
- [ ] `[MVP]` 11. Update `AuthController.login()` and `signup()` to set two cookies: `access_token` (15min) and `refresh_token` (7d)
- [ ] `[MVP]` 12. Update `AuthController.logout()` to invalidate refresh token in DB and clear both cookies
- [ ] `[MVP]` 13. Update `auth.middleware.ts` to try access token first, then attempt silent refresh if expired
- [ ] `[MVP]` 14. Update frontend `AuthContext.tsx` to handle 401 by calling `/api/auth/refresh` before redirecting to login
- [ ] `[MVP]` 15. Update frontend `axios.ts` interceptor to retry failed requests after token refresh

### 1.3 Role-Based Access Control (RBAC)

- [x] `[MVP]` 16. Create `Permission` enum in `backend/src/shared/constants/permissions.ts` — define permissions: `MANAGE_PROBLEMS`, `MANAGE_USERS`, `MANAGE_CONTESTS`, `VIEW_ADMIN_DASHBOARD`, `MODERATE_CONTENT`
- [x] `[MVP]` 17. Create role-permission mapping: `user` → `[]`, `admin` → `[all permissions]`
- [x] `[MVP]` 18. Create `requireRole` middleware in `backend/src/middleware/requireRole.middleware.ts` — checks `req.user.role` against required role
- [x] `[MVP]` 19. Create `requirePermission` middleware — checks if user's role has required permission
- [x] `[MVP]` 20. Add `role` field to JWT payload (currently missing — only has `_id`, `email`, `username`)
- [x] `[MVP]` 21. Guard future admin routes with `requireRole('admin')` or `requirePermission('MANAGE_PROBLEMS')`

### 1.4 Rate Limiting

- [x] `[MVP]` 22. Install `express-rate-limit` package
- [x] `[MVP]` 23. Create rate limiter configs in `backend/src/middleware/rateLimiter.middleware.ts`:
  - Global: 100 requests per 15 minutes per IP
  - Auth endpoints: 10 requests per 15 minutes per IP
  - Code execution: 20 requests per 15 minutes per user
  - AI endpoints: 10 requests per 15 minutes per user
  - Submissions: 30 requests per 15 minutes per user
- [x] `[MVP]` 24. Apply rate limiters to routes in `server.ts` and individual route files
- [ ] `[PROD]` 25. Migrate rate limiter store from in-memory to Redis store (after Phase 2 Redis setup)

### 1.5 Structured Logging

- [x] `[MVP]` 26. Replace custom `Logger` class in `backend/src/utils/logger.ts` with Winston or Pino
- [x] `[MVP]` 27. Add request logging middleware (method, path, status, response time)
- [x] `[MVP]` 28. Add structured error logging with stack traces in non-production
- [x] `[MVP]` 29. Suppress sensitive data from logs (passwords, tokens)

### 1.6 Legacy Cleanup

- [x] `[MVP]` 30. Check `backend/src/` for unused files and delete them (e.g. dummy routers left over from scaffold)
- [x] `[MVP]` 31. Verify all routes are correctly mounted in `server.ts`
- [x] `[MVP]` 32. Ensure strict TypeScript types (no `any` if possible, fix any `ts-node` warnings)
- [x] `[MVP]` 33. Clean up root `node_modules/` if it exists
- [x] `[MVP]` 34. Update root `README.md` with current project setup instructions

---

## Phase 2 — Redis + BullMQ + Problem Enrichment

### 2.1 Redis Integration

- [ ] `[MVP]` 35. Install `ioredis` package in backend
- [ ] `[MVP]` 36. Create `backend/src/config/redis.ts` — Redis client singleton with connection config from env vars
- [ ] `[MVP]` 37. Add `REDIS_URL` to env config (`backend/src/config/env.ts`)
- [ ] `[MVP]` 38. Create `backend/src/utils/cache.ts` — cache utility with `get(key)`, `set(key, value, ttl)`, `del(key)`, `flush(pattern)` methods
- [ ] `[MVP]` 39. Add graceful shutdown for Redis connection in `server.ts`

### 2.2 BullMQ Setup

- [ ] `[MVP]` 40. Install `bullmq` package in backend
- [ ] `[MVP]` 41. Create `backend/src/config/queue.ts` — BullMQ connection config using Redis client
- [ ] `[MVP]` 42. Create `backend/src/features/execution/execution.bullmq.ts` — `BullMQExecutionQueue` class implementing `ExecutionQueue` interface (replaces `InMemoryExecutionQueue`)
- [ ] `[MVP]` 43. Create submission queue: `backend/src/queues/submission.queue.ts`
- [ ] `[MVP]` 44. Create notification queue: `backend/src/queues/notification.queue.ts` (stub for now)
- [ ] `[MVP]` 45. Update `execution.service.ts` to use BullMQ queue instead of in-memory queue
- [ ] `[MVP]` 46. Add BullMQ dashboard route (Bull Board) at `/admin/queues` behind admin auth

### 2.3 Problem Model Enrichment

- [ ] `[MVP]` 47. Update `Problem` model (`backend/src/features/problems/problem.model.ts`) — add fields:
  - `frontend_id: number` (unique, user-facing problem number)
  - `topics: string[]` (e.g., ["Array", "Hash Table"])
  - `companies: string[]` (e.g., ["Google", "Amazon"])
  - `hints: string[]`
  - `code_snippets: Map<string, string>` (language → starter code)
  - `solution: string` (editorial)
  - `follow_ups: string[]`
  - `acceptance_rate: number`
  - `total_submissions: number`
  - `total_accepted: number`
  - `is_premium: boolean`
  - `status: 'published' | 'draft' | 'archived'`
- [ ] `[MVP]` 48. Update `IProblem` interface to match new fields
- [ ] `[MVP]` 49. Update problem validation schemas for new fields
- [ ] `[MVP]` 50. Create MongoDB text index on Problem: `{ title: 'text', description: 'text' }`
- [ ] `[MVP]` 51. Create compound index: `{ frontend_id: 1 }` (unique)
- [ ] `[MVP]` 52. Create index: `{ slug: 1 }` (unique — already exists)
- [ ] `[MVP]` 53. Create index: `{ difficulty: 1, frontend_id: 1 }` (for filtered listing sorted by number)
- [ ] `[MVP]` 54. Create index: `{ topics: 1 }` (for topic-based filtering)

### 2.4 Testcase Collection

- [ ] `[MVP]` 55. Create `Testcase` model in `backend/src/features/problems/testcase.model.ts`:
  - `problemId: ObjectId` (ref Problem)
  - `input: string`
  - `expected_output: string`
  - `is_sample: boolean` (visible to user vs hidden)
  - `explanation: string?` (for sample testcases)
  - `order: number`
  - `is_active: boolean`
  - `createdAt, updatedAt`
- [ ] `[MVP]` 56. Create index: `{ problemId: 1, order: 1 }`
- [ ] `[MVP]` 57. Update `execution.service.ts` to fetch testcases from Testcase collection instead of `problem.run_test`
- [ ] `[MVP]` 58. Update `problem.service.ts` `getProblemById()` to return sample testcases from Testcase collection
- [ ] `[MVP]` 59. Keep `run_test` field in Problem model temporarily for backward compatibility, mark as deprecated

### 2.5 Database Seeding

- [ ] `[MVP]` 60. Create `backend/src/scripts/seed.ts` — reads `problems.json` and `testcases.json`, populates Problem and Testcase collections
- [ ] `[MVP]` 61. Map `problems.json` fields to enriched Problem schema (title, description, difficulty, topics, hints, code_snippets, examples, constraints, solution)
- [ ] `[MVP]` 62. Map `testcases.json` hidden tests to Testcase collection
- [ ] `[MVP]` 63. Add `npm run seed` script to `backend/package.json`

### 2.6 Redis Caching Layer

- [ ] `[MVP]` 64. Cache problem list in Redis with key pattern `problems:page:{page}:limit:{limit}:difficulty:{diff}` — TTL 5 minutes
- [ ] `[MVP]` 65. Cache individual problem detail with key `problem:{id}` — TTL 10 minutes
- [ ] `[MVP]` 66. Invalidate problem cache on problem create/update/delete
- [ ] `[MVP]` 67. Cache user profile stats with key `user:profile:{userId}` — TTL 2 minutes

### 2.7 Problem CRUD APIs (Admin)

- [ ] `[MVP]` 68. Create `POST /api/problems` — admin creates problem (guarded by `requirePermission('MANAGE_PROBLEMS')`)
- [ ] `[MVP]` 69. Create `PUT /api/problems/:id` — admin updates problem
- [ ] `[MVP]` 70. Create `DELETE /api/problems/:id` — admin soft-deletes problem (sets status to 'archived')
- [ ] `[MVP]` 71. Create `POST /api/problems/:id/testcases` — admin adds testcase
- [ ] `[MVP]` 72. Create `PUT /api/problems/:id/testcases/:testcaseId` — admin updates testcase
- [ ] `[MVP]` 73. Create `DELETE /api/problems/:id/testcases/:testcaseId` — admin deletes testcase
- [ ] `[MVP]` 74. Update problem list API to support topic and company filters

---

## Phase 3 — Self-Hosted Docker Judge

### 3.1 Docker Infrastructure

- [ ] `[MVP]` 75. Create `judge/` directory at project root
- [ ] `[MVP]` 76. Create `judge/images/cpp/Dockerfile` — GCC 13, non-root user `judge`, minimal Alpine image
- [ ] `[MVP]` 77. Create `judge/images/java/Dockerfile` — OpenJDK 21 slim, non-root user
- [ ] `[MVP]` 78. Create `judge/images/python/Dockerfile` — Python 3.12 slim, non-root user
- [ ] `[MVP]` 79. Create `judge/images/node/Dockerfile` — Node 20 slim, non-root user
- [ ] `[MVP]` 80. Create `judge/images/c/Dockerfile` — GCC 13 (can share with C++ image)
- [ ] `[MVP]` 81. Create `judge/build-images.sh` — script to build all language images with `justcode-judge-{lang}` tag
- [ ] `[MVP]` 82. Each Dockerfile: install only the compiler/runtime, create `/sandbox` work directory, set `WORKDIR /sandbox`

### 3.2 Docker Sandbox Manager

- [ ] `[MVP]` 83. Install `dockerode` package in backend
- [ ] `[MVP]` 84. Create `backend/src/features/execution/sandbox/docker-sandbox.ts`:
  - `createContainer(language, sourceCode, stdin, timeLimit, memoryLimit)` — creates container with:
    - Network disabled (`NetworkDisabled: true`)
    - Read-only root FS (`ReadonlyRootfs: true`) with writable `/sandbox` tmpfs
    - CPU limit (1 CPU, configurable)
    - Memory limit (256MB default, configurable)
    - PID limit (64 processes)
    - No capabilities (`CapDrop: ['ALL']`)
    - Timeout via `setTimeout` + container kill
  - `executeInContainer(containerId)` — starts container, waits for completion, collects stdout/stderr/exit code
  - `removeContainer(containerId)` — force-remove container
  - `getContainerStats(containerId)` — collect runtime and peak memory usage

### 3.3 Compilation Pipeline

- [ ] `[MVP]` 85. Create `backend/src/features/execution/sandbox/compiler.ts`:
  - Define compile commands per language: C (`gcc`), C++ (`g++`), Java (`javac`)
  - Python and JavaScript: skip compilation (interpreted)
  - Compile step writes source to `/sandbox/solution.{ext}`, runs compile command, captures stderr
  - Return: `{ success: boolean, compilationOutput: string | null, executablePath: string }`

### 3.4 Execution Pipeline

- [ ] `[MVP]` 86. Create `backend/src/features/execution/sandbox/executor.ts`:
  - Takes compiled executable (or source for interpreted languages) + stdin
  - Runs inside container with time limit
  - Captures: stdout, stderr, exit code, wall time, peak memory (from Docker stats)
  - Return: `{ stdout, stderr, exitCode, runtimeMs, memoryKB, timedOut }`

### 3.5 Output Comparator + Verdict Generator

- [ ] `[MVP]` 87. Create `backend/src/features/execution/sandbox/comparator.ts`:
  - `compareOutput(expected, actual)` — trim trailing whitespace/newlines, compare line by line
  - Support strict mode (exact match) and lenient mode (ignore trailing whitespace)
- [ ] `[MVP]` 88. Create `backend/src/features/execution/sandbox/verdict.ts`:
  - Generate verdict from testcase results:
    - `ACCEPTED` — all testcases pass
    - `WRONG_ANSWER` — at least one testcase has wrong output
    - `TIME_LIMIT_EXCEEDED` — container timed out
    - `MEMORY_LIMIT_EXCEEDED` — container exceeded memory
    - `RUNTIME_ERROR` — non-zero exit code
    - `COMPILATION_ERROR` — compile step failed
    - `INTERNAL_ERROR` — judge system error

### 3.6 Judge Worker

- [ ] `[MVP]` 89. Create `backend/src/workers/judge.worker.ts`:
  - Connects to BullMQ submission queue
  - For each job:
    1. Fetch submission from DB
    2. Update status to `COMPILING`
    3. Create Docker container for the language
    4. Compile source code (if compiled language)
    5. If compilation fails → set verdict `COMPILATION_ERROR`, notify, done
    6. Update status to `RUNNING`
    7. Execute against each testcase sequentially inside the SAME container
    8. Compare each output, record per-testcase result
    9. Update status to `JUDGING`
    10. Calculate overall verdict, total runtime, peak memory
    11. Store results in Submission document
    12. Update status to verdict
    13. Notify frontend via Socket.IO
    14. Cleanup: remove container
  - Handle worker crashes gracefully (container cleanup on SIGTERM)
- [ ] `[MVP]` 90. Create `backend/src/workers/index.ts` — worker entry point (separate process from API server)
- [ ] `[MVP]` 91. Add `npm run worker` script to `backend/package.json`
- [ ] `[MVP]` 92. Update `DockerProvider` in `backend/src/features/execution/providers/docker.provider.ts` to use the sandbox manager

### 3.7 Submission Lifecycle

- [ ] `[MVP]` 93. Update `Submission` model — add fields:
  - `status: 'PENDING' | 'COMPILING' | 'RUNNING' | 'JUDGING' | 'ACCEPTED' | 'WRONG_ANSWER' | 'TIME_LIMIT_EXCEEDED' | 'MEMORY_LIMIT_EXCEEDED' | 'RUNTIME_ERROR' | 'COMPILATION_ERROR' | 'INTERNAL_ERROR'`
  - `verdict: string` (same as final status)
  - `runtime: number` (total ms across all testcases)
  - `memory: number` (peak KB)
  - `compilationOutput: string | null`
  - `score: number` (percentage of testcases passed)
  - `totalTestcases: number`
  - `passedTestcases: number`
- [ ] `[MVP]` 94. Update `submission.service.ts` — `submitCode()` now:
  1. Validate request
  2. Create Submission with status `PENDING`
  3. Enqueue job to BullMQ
  4. Return `{ submissionId, status: 'PENDING' }` immediately (non-blocking)
- [ ] `[MVP]` 95. Create `GET /api/submissions/:id` — get submission by ID (for polling fallback)
- [ ] `[MVP]` 96. Create `GET /api/submissions/:id/result` — get detailed results with per-testcase data
- [ ] `[MVP]` 97. Update `GET /api/submissions/history` to return enriched data (verdict, runtime, memory)

### 3.8 Socket.IO Integration

- [ ] `[MVP]` 98. Install `socket.io` (backend) and `socket.io-client` (frontend)
- [ ] `[MVP]` 99. Create `backend/src/config/socket.ts` — Socket.IO server attached to Express HTTP server
- [ ] `[MVP]` 100. Authenticate Socket.IO connections via JWT cookie (middleware)
- [ ] `[MVP]` 101. Create room pattern: user joins `user:{userId}` room on connect
- [ ] `[MVP]` 102. Judge worker emits events to user room: `submission:status_update`, `submission:result`
- [ ] `[MVP]` 103. Create `frontend/src/lib/socket.ts` — Socket.IO client singleton
- [ ] `[MVP]` 104. Create `frontend/src/hooks/useSubmissionSocket.ts` — hook that listens for submission updates
- [ ] `[MVP]` 105. Update `ProblemDetailPage.tsx` — show real-time submission status (PENDING → COMPILING → RUNNING → result)

### 3.9 Run Code (Quick Execute — Non-Submit)

- [ ] `[MVP]` 106. Update `POST /api/execution/run` — enqueue as low-priority job (or run synchronously for <5 testcases)
- [ ] `[MVP]` 107. Run code uses only sample testcases (not hidden testcases)
- [ ] `[MVP]` 108. Return results via Socket.IO or polling

---

## Phase 4 — Submissions Upgrade + Search + AI Migration

### 4.1 Submission Enhancements

- [ ] `[MVP]` 109. Create `GET /api/users/:id/submissions` — public submission history for a user
- [ ] `[MVP]` 110. Create `GET /api/problems/:id/submissions` — all submissions for a problem (admin or own submissions)
- [ ] `[MVP]` 111. Add execution logs to submission: `executionLogs: [{ testcaseIndex, stdout, stderr, runtime, memory }]`
- [ ] `[PROD]` 112. Create submission replay: store timestamped code snapshots during editing, replay in `ReplayPage`
- [ ] `[MVP]` 113. Create `SavedCode` model: `{ userId, problemId, language, code, updatedAt }` — auto-save drafts
- [ ] `[MVP]` 114. Create `POST /api/saved-code` and `GET /api/saved-code/:problemId` endpoints
- [ ] `[MVP]` 115. Update `ProblemDetailPage.tsx` — auto-save code every 30 seconds, restore on page load
- [ ] `[MVP]` 116. Create `Bookmark` model: `{ userId, problemId, createdAt }`
- [ ] `[MVP]` 117. Create `POST /api/bookmarks/:problemId` (toggle) and `GET /api/bookmarks` endpoints
- [ ] `[MVP]` 118. Add bookmark icon to problem list and detail pages

### 4.2 Search System

- [ ] `[MVP]` 119. Create `GET /api/search` endpoint — accepts `q` query param
- [ ] `[MVP]` 120. Implement search logic:
  - If `q` is numeric: search by `frontend_id` (exact match, highest priority)
  - Else: MongoDB text search on `title` + `description`, plus regex on `topics` and `companies`
- [ ] `[MVP]` 121. Implement result ranking: exact number > exact title > title prefix > title contains > topic match > company match > description match
- [ ] `[MVP]` 122. Create `GET /api/search/autocomplete` — debounced, returns top 5 problem titles + topics + companies matching prefix
- [ ] `[MVP]` 123. Cache frequent search queries in Redis (key: `search:{hash(query)}`, TTL: 5 min)
- [ ] `[MVP]` 124. Cache autocomplete suggestions in Redis (key: `autocomplete:{prefix}`, TTL: 2 min)
- [ ] `[MVP]` 125. Create frontend `SearchBar` component with autocomplete dropdown
- [ ] `[MVP]` 126. Update `ProblemsPage.tsx` — add topic filter, company filter, status filter (Solved/Attempted/Unsolved), sorting (relevance, number, difficulty, acceptance rate)

### 4.3 OpenRouter AI Provider

- [ ] `[MVP]` 127. Add `OPENROUTER_API_KEY` and `OPENROUTER_MODEL` to env config
- [ ] `[MVP]` 128. Create `backend/src/features/ai/providers/openrouter.provider.ts` — implements `AIProvider` interface:
  - Uses `https://openrouter.ai/api/v1/chat/completions` endpoint
  - Sets `HTTP-Referer` and `X-Title` headers per OpenRouter requirements
  - Supports model selection via env var (default: a cost-effective model)
- [ ] `[MVP]` 129. Update `AI_PROVIDER` env var options: `'rapidapi' | 'openrouter'` (default to `'openrouter'`)
- [ ] `[MVP]` 130. Update `AIService` constructor to instantiate `OpenRouterProvider` when configured
- [ ] `[MVP]` 131. Test all 3 AI endpoints with OpenRouter: hint, review, complexity
- [ ] `[PROD]` 132. Add AI response caching in Redis (key: hash of prompt, TTL: 1 hour)
- [ ] `[FUTURE]` 133. Create AI debugger endpoint: `POST /api/ai/debug` — analyzes code + error output to suggest fixes
- [ ] `[FUTURE]` 134. Create AI interview mode: `POST /api/ai/interview` — simulates technical interview with follow-up questions

---

## Phase 5 — Community + Progress Tracking

### 5.1 Progress Tracking

- [ ] `[PROD]` 135. Create `UserStats` fields on User model (or separate collection): `{ totalSolved, easySolved, mediumSolved, hardSolved, currentStreak, maxStreak, lastSolveDate, solveHistory: [{ date, count }] }`
- [ ] `[PROD]` 136. Update submission flow to recalculate stats on `ACCEPTED` verdict
- [ ] `[PROD]` 137. Create `GET /api/users/:id/stats` — public stats endpoint
- [ ] `[PROD]` 138. Create heatmap data endpoint: `GET /api/users/:id/activity` — returns solve counts per day for last 365 days
- [ ] `[PROD]` 139. Build frontend activity heatmap component (GitHub-style contribution graph)
- [ ] `[PROD]` 140. Build frontend streak counter display

### 5.2 Achievements

- [ ] `[PROD]` 141. Create `Achievement` model: `{ key, title, description, icon, criteria }`
- [ ] `[PROD]` 142. Create `UserAchievement` model: `{ userId, achievementKey, unlockedAt }`
- [ ] `[PROD]` 143. Define initial achievements: First Solve, 10 Solves, 50 Solves, 100 Solves, 7-Day Streak, 30-Day Streak, First Contest, Speed Demon (solve in <5min), Polyglot (solve in 3+ languages)
- [ ] `[PROD]` 144. Create achievement checker service — runs after each accepted submission
- [ ] `[PROD]` 145. Create `GET /api/users/:id/achievements` endpoint
- [ ] `[PROD]` 146. Build frontend achievements display on profile page

### 5.3 Daily Challenges

- [ ] `[PROD]` 147. Create `DailyChallenge` model: `{ date (unique), problemId, difficulty }`
- [ ] `[PROD]` 148. Create cron job (node-cron) to select daily challenge at midnight UTC — picks random unseen problem, rotating difficulty (Easy → Medium → Hard)
- [ ] `[PROD]` 149. Create `GET /api/daily-challenge` endpoint
- [ ] `[PROD]` 150. Build frontend daily challenge banner on dashboard/problems page

### 5.4 Discussions

- [ ] `[PROD]` 151. Create `Discussion` model: `{ problemId, userId, title, content, upvotes, createdAt, updatedAt }`
- [ ] `[PROD]` 152. Create `Comment` model: `{ discussionId, userId, content, upvotes, parentCommentId?, createdAt }`
- [ ] `[PROD]` 153. Create discussion CRUD endpoints: `POST/GET /api/problems/:id/discussions`, `GET/PUT/DELETE /api/discussions/:id`
- [ ] `[PROD]` 154. Create comment CRUD endpoints: `POST/GET /api/discussions/:id/comments`
- [ ] `[PROD]` 155. Create upvote/downvote toggle: `POST /api/discussions/:id/vote`, `POST /api/comments/:id/vote`
- [ ] `[PROD]` 156. Build frontend discussion list and detail components on problem page (new tab alongside Description)
- [ ] `[PROD]` 157. Add markdown rendering for discussion/comment content

### 5.5 Playlists + Learning Paths

- [ ] `[PROD]` 158. Create `Playlist` model: `{ userId, title, description, problemIds: [ObjectId], isPublic, createdAt }`
- [ ] `[PROD]` 159. Create playlist CRUD: `POST/GET /api/playlists`, `GET/PUT/DELETE /api/playlists/:id`
- [ ] `[PROD]` 160. Create `LearningPath` model (admin-created): `{ title, description, stages: [{ title, problemIds }], difficulty, estimatedHours }`
- [ ] `[PROD]` 161. Create `GET /api/learning-paths` and `GET /api/learning-paths/:id`
- [ ] `[PROD]` 162. Build frontend playlist management page
- [ ] `[PROD]` 163. Build frontend learning path browser and progress tracker

---

## Phase 6 — Contest System + Leaderboard

### 6.1 Contest Infrastructure

- [ ] `[PROD]` 164. Create `Contest` model: `{ title, description, startTime, endTime, duration, problemIds, createdBy, status: 'upcoming'|'active'|'ended', rules, scoringType: 'icpc'|'ioi' }`
- [ ] `[PROD]` 165. Create `ContestRegistration` model: `{ contestId, userId, registeredAt }`
- [ ] `[PROD]` 166. Create `ContestSubmission` model: `{ contestId, userId, problemId, submissionId, score, penalty, submittedAt }`
- [ ] `[PROD]` 167. Create contest CRUD endpoints (admin): `POST/GET/PUT/DELETE /api/contests`
- [ ] `[PROD]` 168. Create contest registration: `POST /api/contests/:id/register`, `GET /api/contests/:id/registrations`
- [ ] `[PROD]` 169. Create contest submission endpoint: `POST /api/contests/:id/submit` — validates contest is active, user is registered, within time
- [ ] `[PROD]` 170. Create contest leaderboard: `GET /api/contests/:id/leaderboard` — real-time sorted by score/penalty
- [ ] `[PROD]` 171. Emit Socket.IO events for leaderboard updates during active contests
- [ ] `[PROD]` 172. Build frontend contest list, registration, contest arena, and leaderboard pages

### 6.2 Virtual Contests

- [ ] `[FUTURE]` 173. Create virtual contest mode — user can start a past contest, timer starts from their entry
- [ ] `[FUTURE]` 174. Track virtual contest submissions separately
- [ ] `[FUTURE]` 175. Show comparison with original contest standings

### 6.3 Global Leaderboard

- [ ] `[PROD]` 176. Create global leaderboard using Redis sorted set (key: `leaderboard:global`, score: total solves or rating)
- [ ] `[PROD]` 177. Create `GET /api/leaderboard` — paginated, supports filters (weekly, monthly, all-time)
- [ ] `[PROD]` 178. Update leaderboard on each accepted submission
- [ ] `[PROD]` 179. Build frontend leaderboard page with user ranking table

---

## Phase 7 — Admin Dashboard + Collaboration

### 7.1 Admin Dashboard

- [ ] `[PROD]` 180. Create admin dashboard page at `/admin` — protected by `requireRole('admin')`
- [ ] `[PROD]` 181. Admin overview: total users, total problems, total submissions, active contests, queue health
- [ ] `[PROD]` 182. Problem management UI: create, edit, archive problems; manage testcases with inline editor
- [ ] `[PROD]` 183. User management UI: search users, view profiles, change roles, ban/unban
- [ ] `[PROD]` 184. Create `AuditLog` model: `{ userId, action, resource, resourceId, details, timestamp, ip }`
- [ ] `[PROD]` 185. Log admin actions (role changes, problem edits, bans) to audit log
- [ ] `[PROD]` 186. Create `GET /api/admin/audit-logs` — paginated audit log viewer
- [ ] `[PROD]` 187. Create judge monitoring panel: queue length, active workers, average execution time, error rate
- [ ] `[PROD]` 188. Create submission moderation tools: flag suspicious submissions, bulk review

### 7.2 Notifications

- [ ] `[PROD]` 189. Create `Notification` model: `{ userId, type, title, message, read, data, createdAt }`
- [ ] `[PROD]` 190. Create notification service: generates notifications for achievements, contest start, daily challenge, discussion replies
- [ ] `[PROD]` 191. Create `GET /api/notifications` and `PUT /api/notifications/:id/read` endpoints
- [ ] `[PROD]` 192. Deliver notifications via Socket.IO in real-time
- [ ] `[PROD]` 193. Build frontend notification bell with dropdown and unread count

### 7.3 Coding Rooms

- [ ] `[FUTURE]` 194. Create `CodingRoom` model: `{ title, createdBy, language, problemId?, maxParticipants, status, inviteCode }`
- [ ] `[FUTURE]` 195. Create `RoomParticipant` model: `{ roomId, userId, role: 'host'|'participant'|'spectator', joinedAt }`
- [ ] `[FUTURE]` 196. Create room CRUD: `POST /api/rooms`, `GET /api/rooms/:id`, `POST /api/rooms/:id/join`
- [ ] `[FUTURE]` 197. Create `RoomInvite` model and invite system
- [ ] `[FUTURE]` 198. Implement shared editor using Yjs (CRDT) + Socket.IO for real-time collaboration
- [ ] `[FUTURE]` 199. Implement in-room chat via Socket.IO
- [ ] `[FUTURE]` 200. Build frontend coding room UI with shared editor, chat panel, participant list
- [ ] `[FUTURE]` 201. Implement spectator mode (read-only editor view)

### 7.4 Settings & Platform

- [ ] `[PROD]` 202. Create user settings page: theme preference, editor settings (font size, tab size, key bindings), notification preferences, privacy settings
- [ ] `[PROD]` 203. Store settings in User model or separate `UserSettings` collection
- [ ] `[PROD]` 204. Create `GET /api/users/settings` and `PUT /api/users/settings` endpoints

---

## Phase 8 — Production Launch

### 8.1 Docker Compose

- [ ] `[PROD]` 205. Create `docker-compose.yml` at project root:
  - `backend` service (Express API)
  - `worker` service (Judge worker)
  - `redis` service (Redis 7)
  - `frontend` service (Nginx serving Vite build)
  - Note: MongoDB stays on Atlas (not containerized per requirement)
- [ ] `[PROD]` 206. Create `Dockerfile` for backend
- [ ] `[PROD]` 207. Create `Dockerfile` for frontend (multi-stage: build with Node, serve with Nginx)
- [ ] `[PROD]` 208. Create `nginx.conf` for frontend container + API proxy
- [ ] `[PROD]` 209. Create `.dockerignore` files

### 8.2 CI/CD

- [ ] `[PROD]` 210. Create `.github/workflows/ci.yml` — on push/PR to main:
  - Lint (ESLint)
  - Type check (tsc --noEmit)
  - Run unit tests
  - Run integration tests
  - Build check (both backend and frontend)
- [ ] `[PROD]` 211. Create `.github/workflows/deploy.yml` — on merge to main:
  - Build Docker images
  - Push to container registry
  - Deploy to staging/production

### 8.3 Testing

- [ ] `[PROD]` 212. Install testing frameworks: Vitest (frontend), Jest + Supertest (backend)
- [ ] `[PROD]` 213. Write unit tests for: AuthService, ExecutionService (comparator, verdict), ProblemService (pagination, filters)
- [ ] `[PROD]` 214. Write integration tests for: auth flow (signup → login → refresh → logout), submission flow (submit → queue → result)
- [ ] `[PROD]` 215. Write API tests for all endpoints using Supertest
- [ ] `[PROD]` 216. Write frontend component tests for: LoginPage, ProblemsPage, CodeEditor
- [ ] `[ENT]` 217. Setup E2E tests with Playwright: full user journey (signup → solve problem → check profile)
- [ ] `[ENT]` 218. Setup load testing with k6 or Artillery: simulate 100 concurrent submissions

### 8.4 Monitoring & Observability

- [ ] `[PROD]` 219. Create `GET /api/health` endpoint — returns DB status, Redis status, queue health
- [ ] `[PROD]` 220. Add Prometheus metrics endpoint (request count, latency, queue depth, active containers)
- [ ] `[PROD]` 221. Integrate error tracking (Sentry) for both backend and frontend
- [ ] `[PROD]` 222. Create Grafana dashboard (or use provider's built-in monitoring)
- [ ] `[PROD]` 223. Setup alerting for: API error rate >5%, queue depth >100, judge worker down, Redis connection lost

### 8.5 Performance Optimization

- [ ] `[PROD]` 224. Enable Gzip compression in Express (`compression` middleware)
- [ ] `[PROD]` 225. Add `Cache-Control` headers for static assets
- [ ] `[PROD]` 226. Optimize frontend bundle: code splitting, tree shaking, lazy imports (already partially done)
- [ ] `[PROD]` 227. Add MongoDB connection pooling configuration
- [ ] `[PROD]` 228. Add Redis connection pooling

### 8.6 SEO & Accessibility

- [ ] `[PROD]` 229. Add `<title>`, `<meta description>` to all pages using `react-helmet-async`
- [ ] `[PROD]` 230. Add Open Graph meta tags for social sharing
- [ ] `[PROD]` 231. Ensure all interactive elements have proper `aria-label` attributes
- [ ] `[PROD]` 232. Ensure keyboard navigation works across all pages
- [ ] `[PROD]` 233. Test and fix mobile responsiveness on all pages

### 8.7 Documentation

- [ ] `[PROD]` 234. Create API documentation using Swagger/OpenAPI (auto-generated from Zod schemas if possible)
- [ ] `[PROD]` 235. Create deployment runbook in `docs/deployment.md`
- [ ] `[PROD]` 236. Create development setup guide in `docs/development.md`
- [ ] `[PROD]` 237. Update `README.md` with architecture overview, setup instructions, tech stack

### 8.8 Final Polish

- [ ] `[PROD]` 238. Create `FeatureFlag` model and service — ability to toggle features without deployment
- [ ] `[PROD]` 239. Create 404 Not Found page
- [ ] `[PROD]` 240. Create 500 Error page
- [ ] `[PROD]` 241. Add loading skeletons to all pages (replace "Loading..." text)
- [ ] `[PROD]` 242. Add empty state designs for all list pages
- [ ] `[PROD]` 243. Final cross-browser testing (Chrome, Firefox, Safari, Edge)
- [ ] `[PROD]` 244. Security audit: run `npm audit`, review OWASP top 10 checklist
