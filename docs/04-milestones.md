# JUST-CODE — Milestones

> **Version**: 1.0  
> **Related Docs**: [00-roadmap.md](./00-roadmap.md) · [01-implementation-order.md](./01-implementation-order.md) · [02-project-state.md](./02-project-state.md)  
> **Mapping**: Each milestone maps to one or more phases in [00-roadmap.md](./00-roadmap.md).  
> **Task Details**: Specific implementation tasks are in [01-implementation-order.md](./01-implementation-order.md).

---

## Milestone 1 — Secure Foundation

> **Phase**: 1 (Foundation Hardening)  
> **Priority**: MVP  
> **Estimated Time**: 1–2 weeks  
> **Status**: ⬜ Not Started

### Features

| Feature | Tasks in [01-implementation-order.md](./01-implementation-order.md) |
|---------|-----|
| Security fixes (secrets, XSS, headers) | #1–7 |
| Refresh token authentication | #8–15 |
| Role-Based Access Control | #16–21 |
| Rate limiting | #22–24 |
| Structured logging | #26–29 |
| Legacy cleanup | #30–34 |

### Deliverables

- [ ] All secrets rotated, `.env` removed from Git history
- [ ] Refresh token rotation working (access: 15min, refresh: 7d)
- [ ] Frontend handles silent token refresh
- [ ] `requireRole('admin')` and `requirePermission(perm)` middleware functional
- [ ] Rate limiter active on all routes (configurable per-route limits)
- [ ] Structured logger with request logging
- [ ] Legacy root `package.json`, `vercel.json`, `package-lock.json` removed
- [ ] `README.md` updated with current setup instructions

### Acceptance Criteria

1. **Auth security**: Login → wait 16 minutes → make API request → token silently refreshes → request succeeds (no redirect to login)
2. **Auth revocation**: Logout → try to use old refresh token → 401 Unauthorized
3. **RBAC**: Non-admin user attempts `POST /api/problems` → 403 Forbidden
4. **Rate limiting**: Send 11 rapid requests to `/api/auth/login` → 11th request returns 429 Too Many Requests
5. **XSS**: Inject `<script>alert('xss')</script>` in problem description → script does NOT execute
6. **Secrets**: `git log --all --full-history -- .env` returns no results (secrets purged from history)
7. **Logging**: Every API request produces a structured log line with timestamp, method, path, status code, and response time

---

## Milestone 2 — Infrastructure + Enriched Data

> **Phase**: 2 (Redis + BullMQ + Problem Enrichment)  
> **Priority**: MVP  
> **Estimated Time**: 1–2 weeks  
> **Status**: ⬜ Not Started  
> **Depends On**: Milestone 1

### Features

| Feature | Tasks in [01-implementation-order.md](./01-implementation-order.md) |
|---------|-----|
| Redis integration | #35–39 |
| BullMQ setup | #40–46 |
| Problem model enrichment | #47–54 |
| Testcase collection | #55–59 |
| Database seeding | #60–63 |
| Redis caching layer | #64–67 |
| Problem CRUD APIs (admin) | #68–74 |

### Deliverables

- [ ] Redis connected and accessible from application
- [ ] BullMQ queue infrastructure operational (enqueue/dequeue test verified)
- [ ] Bull Board admin UI accessible at `/admin/queues`
- [ ] Problem model includes: `frontend_id`, `topics`, `companies`, `hints`, `code_snippets`, `solution`, `acceptance_rate`, `is_premium`, `status`
- [ ] Testcases stored in separate collection with sample/hidden distinction
- [ ] `npm run seed` populates database from `problems.json` and `testcases.json`
- [ ] Problem list and detail APIs served from Redis cache
- [ ] Admin can create, update, and archive problems via API
- [ ] Admin can manage testcases (CRUD) via API
- [ ] Problem list API supports topic and company tag filters

### Acceptance Criteria

1. **Redis**: Application starts successfully with Redis connected (logged in startup)
2. **BullMQ**: Enqueue a test job → worker picks it up → job completes (verified via Bull Board)
3. **Problem enrichment**: `GET /api/problems` returns problems with `topics`, `companies`, `frontend_id` fields
4. **Testcases**: `GET /api/problems/:id` returns sample testcases; hidden testcases are NOT returned to client
5. **Seeding**: Run `npm run seed` on empty database → problems and testcases populated from JSON files
6. **Cache**: First `GET /api/problems` hits MongoDB; second request within 5 minutes serves from Redis (verify via response time <5ms)
7. **Admin CRUD**: `POST /api/problems` with admin JWT creates a problem; same request with user JWT returns 403
8. **Filters**: `GET /api/problems?topics=Array&difficulty=Easy` returns filtered results

---

## Milestone 3 — Self-Hosted Judge

> **Phase**: 3 (Docker Judge + Socket.IO)  
> **Priority**: MVP  
> **Estimated Time**: 3–4 weeks  
> **Status**: ⬜ Not Started  
> **Depends On**: Milestone 2

### Features

| Feature | Tasks in [01-implementation-order.md](./01-implementation-order.md) |
|---------|-----|
| Docker images (5 languages) | #75–82 |
| Docker sandbox manager | #83–84 |
| Compilation pipeline | #85 |
| Execution pipeline | #86 |
| Output comparator + verdict generator | #87–88 |
| Judge worker process | #89–92 |
| Submission lifecycle | #93–97 |
| Socket.IO integration | #98–105 |
| Run code (quick execute) | #106–108 |

### Deliverables

- [ ] 5 Docker language images built and tested: C, C++, Java, Python, JavaScript
- [ ] `DockerProvider` fully implemented (replaces stub)
- [ ] Docker sandbox enforces: no network, read-only root FS, CPU/memory/PID limits, non-root user
- [ ] Judge worker process runs independently (`npm run worker`)
- [ ] Submissions return immediately with `{ submissionId, status: 'PENDING' }`
- [ ] Judge worker processes submission: compile → execute → compare → verdict
- [ ] Per-testcase results stored: input, expected, actual, runtime (ms), memory (KB), passed/failed
- [ ] Overall metrics: total runtime, peak memory, score (% passed)
- [ ] Socket.IO server running alongside Express
- [ ] Frontend receives real-time status updates: PENDING → COMPILING → RUNNING → verdict
- [ ] "Run Code" uses sample testcases only, returns results quickly
- [ ] Judge0 provider retained as fallback (selectable via env var)

### Acceptance Criteria

1. **C++ submission**: Submit a valid C++ solution for Two Sum → receive `ACCEPTED` verdict with runtime and memory metrics
2. **Python submission**: Submit a Python solution with wrong output → receive `WRONG_ANSWER` with per-testcase comparison
3. **Compilation error**: Submit invalid Java code → receive `COMPILATION_ERROR` with compiler output
4. **Time limit**: Submit an infinite loop → receive `TIME_LIMIT_EXCEEDED` within 15 seconds
5. **Memory limit**: Submit code that allocates 500MB → receive `MEMORY_LIMIT_EXCEEDED`
6. **Security**: Submit code that tries `import os; os.system('rm -rf /')` → contained, no host damage
7. **Real-time**: Submit code → see status change from PENDING → COMPILING → RUNNING → ACCEPTED in the UI without page refresh
8. **Non-blocking**: Submit code → API responds in <200ms → result arrives via WebSocket
9. **Run code**: Click "Run Code" → see results against sample testcases only (not hidden)
10. **Worker resilience**: Kill worker process → restart → pending jobs are processed (BullMQ persistence)

---

## Milestone 4 — Complete Submission System + Search + AI

> **Phase**: 4 (Submissions + Search + AI Migration)  
> **Priority**: MVP  
> **Estimated Time**: 2–3 weeks  
> **Status**: ⬜ Not Started  
> **Depends On**: Milestone 3

### Features

| Feature | Tasks in [01-implementation-order.md](./01-implementation-order.md) |
|---------|-----|
| Submission enhancements | #109–118 |
| Search system | #119–126 |
| OpenRouter AI provider | #127–132 |

### Deliverables

- [ ] Full submission detail page with per-testcase results, runtime, memory
- [ ] Saved code (auto-save drafts per problem/language)
- [ ] Bookmark toggle on problems
- [ ] Global search with autocomplete (debounced, cached)
- [ ] Problem filters: topic, company, status, difficulty, acceptance rate
- [ ] Sorting: relevance, number, difficulty, acceptance rate, recently added
- [ ] OpenRouter AI provider implemented and working
- [ ] All 3 AI endpoints (hint, review, complexity) functional with OpenRouter
- [ ] AI responses cached in Redis

### Acceptance Criteria

1. **Submission detail**: Click on a past submission → see per-testcase results with runtime/memory for each
2. **Saved code**: Write code on problem page → navigate away → come back → code is restored
3. **Bookmarks**: Bookmark a problem → navigate to bookmarks → see the problem listed
4. **Search by number**: Type "1" in search → Two Sum appears as first result
5. **Search by title**: Type "two" in search → Two Sum appears with autocomplete suggestion
6. **Filters**: Select topic "Array" + difficulty "Easy" → filtered problem list
7. **AI hint**: Ask "How do I start this problem?" → receive a helpful hint from OpenRouter
8. **AI review**: Submit code for review → receive syntax correction or "code looks good"
9. **AI complexity**: Submit code → receive "Time: O(n), Space: O(n)" analysis

---

## Milestone 5 — Community & Engagement

> **Phase**: 5 (Community + Progress Tracking)  
> **Priority**: Production  
> **Estimated Time**: 2–3 weeks  
> **Status**: ⬜ Not Started  
> **Depends On**: Milestone 4

### Features

| Feature | Tasks in [01-implementation-order.md](./01-implementation-order.md) |
|---------|-----|
| Progress tracking + heatmap | #135–140 |
| Achievements | #141–146 |
| Daily challenges | #147–150 |
| Discussions + comments | #151–157 |
| Playlists + learning paths | #158–163 |

### Deliverables

- [ ] Profile page shows: solve count by difficulty, streak count, max streak, activity heatmap
- [ ] Achievement badges displayed on profile (at least 10 earnable achievements)
- [ ] Daily challenge rotates at midnight UTC, displayed on problems page
- [ ] Problem discussions with threaded comments and upvotes
- [ ] Markdown rendering in discussion/comment content
- [ ] User-created playlists (collections of problems)
- [ ] Admin-created learning paths with staged problem sets

### Acceptance Criteria

1. **Heatmap**: Solve 3 problems on different days → heatmap shows 3 green cells
2. **Streak**: Solve a problem each day for 3 days → streak counter shows "3-day streak"
3. **Achievement**: Solve first problem → "First Solve" achievement unlocked, visible on profile
4. **Daily challenge**: Visit problems page → daily challenge banner shows today's problem
5. **Discussion**: Post a discussion on Two Sum → other users can see it → someone replies → reply appears threaded
6. **Upvotes**: Upvote a discussion → vote count increases → vote again → vote toggled off
7. **Playlist**: Create a "Must-Do Easy" playlist → add 5 problems → share link → other user can view it

---

## Milestone 6 — Competitive Programming

> **Phase**: 6 (Contest System + Leaderboard)  
> **Priority**: Production  
> **Estimated Time**: 2–3 weeks  
> **Status**: ⬜ Not Started  
> **Depends On**: Milestone 3 (judge) + Milestone 5 (progress tracking)

### Features

| Feature | Tasks in [01-implementation-order.md](./01-implementation-order.md) |
|---------|-----|
| Contest infrastructure | #164–172 |
| Virtual contests | #173–175 |
| Global leaderboard | #176–179 |

### Deliverables

- [ ] Admin can create contests with title, start/end time, problem set, and rules
- [ ] Users can register for upcoming contests
- [ ] Contest arena: timer, problem list, editor, submission within contest context
- [ ] Real-time contest leaderboard (Socket.IO updates within 5 seconds)
- [ ] ICPC-style scoring (penalty time) and IOI-style scoring (partial marks)
- [ ] Global leaderboard page with weekly/monthly/all-time views
- [ ] Leaderboard backed by Redis sorted sets for sub-millisecond reads

### Acceptance Criteria

1. **Contest creation**: Admin creates a 2-hour contest with 4 problems → contest appears in upcoming list
2. **Registration**: User registers for contest → appears in registrants list
3. **Contest participation**: Contest starts → registered user can see problems → submits solution → leaderboard updates
4. **Live leaderboard**: Two users submit solutions → leaderboard reflects both within 5 seconds
5. **Contest end**: Timer expires → submissions no longer accepted → final standings shown
6. **Global leaderboard**: User solves 10 problems → appears on global leaderboard with correct rank

---

## Milestone 7 — Administration & Collaboration

> **Phase**: 7 (Admin Dashboard + Collaboration)  
> **Priority**: Production (admin), Future (collaboration)  
> **Estimated Time**: 3–4 weeks  
> **Status**: ⬜ Not Started  
> **Depends On**: Milestone 1 (RBAC) + Milestone 3 (judge)

### Features

| Feature | Tasks in [01-implementation-order.md](./01-implementation-order.md) |
|---------|-----|
| Admin dashboard | #180–188 |
| Notifications | #189–193 |
| Coding rooms | #194–201 |
| Settings | #202–204 |

### Deliverables

- [ ] Admin dashboard at `/admin` with overview stats
- [ ] Problem management UI (create, edit, archive, manage testcases)
- [ ] User management UI (search, view, change role, ban)
- [ ] Audit log for all admin actions
- [ ] Judge monitoring panel (queue depth, worker health, execution stats)
- [ ] Real-time notifications (bell icon with dropdown)
- [ ] User settings page (theme, editor preferences, notification preferences)
- [ ] *(Future)* Coding rooms with shared editor, chat, spectator mode

### Acceptance Criteria

1. **Admin dashboard**: Admin visits `/admin` → sees total users, problems, submissions, queue health
2. **Problem management**: Admin creates a problem with 3 testcases via UI → problem appears in public listing
3. **User moderation**: Admin searches for a user → changes role to admin → user has admin access
4. **Audit log**: Admin bans a user → action appears in audit log with timestamp and admin identity
5. **Notifications**: User earns achievement → notification appears in real-time via bell icon
6. **Settings**: User changes editor font size → setting persists across sessions

---

## Milestone 8 — Production Launch

> **Phase**: 8 (Production Launch Preparation)  
> **Priority**: Production  
> **Estimated Time**: 2–3 weeks  
> **Status**: ⬜ Not Started  
> **Depends On**: All previous milestones

### Features

| Feature | Tasks in [01-implementation-order.md](./01-implementation-order.md) |
|---------|-----|
| Docker Compose | #205–209 |
| CI/CD | #210–211 |
| Testing | #212–218 |
| Monitoring | #219–223 |
| Performance | #224–228 |
| SEO & Accessibility | #229–233 |
| Documentation | #234–237 |
| Final polish | #238–244 |

### Deliverables

- [ ] `docker-compose up` boots entire platform (backend, worker, Redis, frontend/Nginx)
- [ ] GitHub Actions CI: lint + type check + tests on every PR
- [ ] GitHub Actions CD: build + deploy on merge to main
- [ ] >60% test coverage on critical paths (auth, submission, judge)
- [ ] Health check endpoint: `GET /api/health`
- [ ] Error tracking connected (Sentry or equivalent)
- [ ] Gzip compression and static asset caching enabled
- [ ] SEO meta tags on all pages
- [ ] Keyboard navigation works across all pages
- [ ] Mobile-responsive on all pages
- [ ] API documentation at `/api/docs`
- [ ] Deployment runbook and dev setup guide in `docs/`
- [ ] Feature flag system for gradual rollouts
- [ ] Custom 404 and 500 error pages
- [ ] Loading skeletons on all pages

### Acceptance Criteria

1. **Docker Compose**: `git clone` → `cp .env.example .env` → `docker-compose up` → platform accessible at `localhost`
2. **CI**: Push a PR with a failing test → CI blocks merge
3. **CD**: Merge to main → deployment triggered → new version live within 10 minutes
4. **Tests**: `npm test` passes with >60% coverage report
5. **Health**: `GET /api/health` returns `{ status: 'ok', db: 'connected', redis: 'connected', queue: { depth: 0 } }`
6. **Errors**: Trigger a 500 error → error appears in Sentry with stack trace
7. **Mobile**: Open platform on mobile viewport → all pages are usable without horizontal scrolling
8. **SEO**: Google Lighthouse SEO score > 90

---

## Milestone Summary Timeline

```
Week  1-2:   Milestone 1 — Secure Foundation
Week  3-4:   Milestone 2 — Infrastructure + Data
Week  5-8:   Milestone 3 — Self-Hosted Judge        ← Critical path, most complex
Week  9-11:  Milestone 4 — Submissions + Search + AI
Week 12-14:  Milestone 5 — Community & Engagement
Week 15-17:  Milestone 6 — Competitive Programming
Week 18-21:  Milestone 7 — Admin & Collaboration
Week 22-24:  Milestone 8 — Production Launch

Total estimated: 20–24 weeks to full production launch
Total estimated for MVP (Milestones 1-4 + parts of 8): 10–14 weeks
```

> [!NOTE]
> Milestones 5 and 6 can run in parallel if multiple developers are available. Milestone 7's collaboration features (coding rooms, shared editor) are marked as `[FUTURE]` and can be deferred beyond initial production launch.
