# PlacementAI implementation plan

## Phase 1 · Repository audit

This audit describes the current working tree. No application rewrite or database migration was performed. Authentication internals and security assessment are outside this review.

### Existing architecture

- React 18, React Router, Vite and Tailwind provide the SPA. Shared navigation, cards and an Axios client live in `frontend/src`. The coding workspace uses Monaco.
- FastAPI registers routers in `backend/app/main.py`. Pydantic handles request models, SQLAlchemy uses PostgreSQL through psycopg, and Alembic owns schema migrations.
- Existing account flows use JWT and password-based login. Account-dependent pages use the existing app layout. This is an inventory, with no assessment of authentication internals.
- Groq supplies JSON responses for resume feedback, interviews, job-description analysis and roadmaps. These features require a configured provider and network access.
- Coding execution is delegated to a configured Judge0-compatible service. The application stores submission results.
- Job search uses Remotive, Jobicy and Arbeitnow. Public discovery also includes Remote OK, with an in-memory cache.

### Frontend routes

| Route | Current behavior |
| --- | --- |
| `/login`, `/register` | Existing account entry pages |
| `/` | Account dashboard and activity summaries |
| `/practice`, `/practice/:slug` | Original coding problem list, editor, run/submit and history |
| `/resume` | PDF upload and provider-generated review |
| `/interview` | Text interviews, feedback and browser speech playback |
| `/jobs` | Personalized job search and saved roles |
| `/roadmap` | AI-generated weekly plan and task completion |
| `/progress`, `/profile` | Activity history and student profile |
| `/guest`, `/study` | Guest checklist, notes and bundled practice questions in tab storage |
| `/discover` | Public job discovery and external search links |
| `/resources/:section` | Coding platform links and local resume builder/checklist |

### Backend API inventory

All application routes below use the `/api/v1` prefix.

| Area | Methods and paths |
| --- | --- |
| Accounts | POST `/auth/register`, POST `/auth/login`, GET `/auth/me` |
| Profile | GET, PUT `/profile/me` |
| Dashboard | GET `/dashboard/summary`, GET `/progress` |
| Coding | GET `/practice/languages`, GET `/practice/problems`, GET `/practice/problems/{slug}`, POST `/practice/submit`, GET `/practice/submissions`, GET `/practice/submissions/{submission_id}` |
| Jobs | GET `/jobs/search`, POST `/jobs/analyze`, GET, POST `/jobs/saved`, PATCH, DELETE `/jobs/saved/{job_id}`, GET `/discovery/jobs` |
| Resume | POST `/resume/analyze` |
| Interview | GET, POST `/interview/sessions`, GET `/interview/sessions/{session_id}`, POST `/interview/sessions/{session_id}/answer`, POST `/interview/sessions/{session_id}/finish` |
| Planning | POST `/roadmap/generate`, GET `/roadmap/latest`, PATCH `/roadmap/{plan_id}/tasks` |
| System | GET `/system/capabilities` |

GET `/health` is outside the version prefix and currently checks HTTP process availability only. The launcher can report ready while PostgreSQL is unavailable. The supplied logs showed a PostgreSQL password rejection during registration and migration.

### Persistence and dependencies

SQLAlchemy metadata currently contains `users`, `saved_jobs`, `interview_sessions`, `practice_activities`, `practice_submissions` and `roadmap_plans`. Interview turns and roadmap content use JSON fields. Resume activity stores a score in activity metadata, with no full analysis history. Two Alembic revisions are present.

Backend dependencies include FastAPI, Uvicorn, SQLAlchemy, psycopg, Pydantic Settings, HTTPX, pypdf, multipart parsing and Alembic. Frontend dependencies include React, Axios, Monaco, Lucide and Recharts. Configuration is read from environment variables and the backend example environment file. Provider availability varies with operator configuration.

### Working foundations and gaps

| Module | Existing foundation | Remaining work |
| --- | --- | --- |
| Coding | 28 original backend problems, filters, samples, submission history and optional Judge0 | No Codeforces synchronization, normalized catalog, bookmarks, pagination or contextual coding assistant. External links do not validate submissions. |
| Aptitude | Bundled questions with explanations and browser-session progress | No persistent question bank, timed tests, negative marking, attempts, adaptive recommendations or analytics. |
| Resume | Text PDF extraction and Groq feedback; local builder with print preview | PDF only, AI supplies the score, no deterministic breakdown, DOCX, analysis history or deletion workflow. Builder draft is in memory. |
| Agent | Individual provider-backed actions | No central tool execution loop, tool registry, activity records or conversation persistence. |
| Planner | Weekly AI roadmap and completion toggles | No dates, rescheduling, skipping, performance-based adjustments or daily time budget. |
| Interview | Behavioral, technical and mixed text sessions with feedback | Broader topic selection, explicit difficulty adaptation, richer evaluations and resume-based context remain. |
| Analytics | Stored activity counts, recent activity and interview scores | No aptitude analytics, topic-level performance or transparent readiness calculation. |
| Jobs | Live feeds, saved jobs and profile-based matching | Source availability and credentials vary; matching is a heuristic, and public search results are capped. |

The frontend study library contains bundled question data and tab-scoped storage. This is useful for guests and should be labeled as local practice. Account analytics should eventually use server records. Existing provider responses are real when configured, but several JSON response checks are partial. No central agent or complete production readiness has been verified.

## Phase 2 · Catalog foundation and readiness

Implemented a database connectivity endpoint at `/ready`, a normalized external problem table and Alembic revision, a Codeforces metadata adapter, a synchronization command and a paginated catalog API. The Coding platforms page now includes catalog search by title, provider, difficulty and exact topic.

Run `python -m alembic upgrade head` and `python -m app.commands.sync_codeforces` from the backend environment. The sync command uses the public Codeforces API, deduplicates provider IDs, updates existing rows and applies a local cooldown. It stores metadata and original links only. See the [Codeforces API introduction](https://codeforces.com/apiHelp) for its request limits.

Five catalog tests passed using mocked provider responses and SQLite. All three migrations applied to a disposable SQLite database. The frontend production build passed. A live Codeforces request failed with a connection error in the test environment. PostgreSQL migration behavior and live synchronization remain unverified.

Next work includes bookmarks, manual external progress, solved filters, daily recommendations and contextual coding assistance. Existing original problems and their workspace remain unchanged.

### Proposed implementation sequence

1. **Baseline and database readiness.** Preserve existing routes and data. Add a database-aware readiness endpoint and actionable startup status. Verify migrations against a disposable database. Document local and hosted deployment prerequisites.
2. **Coding catalog.** Add provider interfaces, a problem table with unique provider/external ID, tags and user bookmarks/progress. Import public Codeforces metadata through a manually triggered synchronization command with bounded retries and rate limits. Use source links and avoid importing statements or examples without permission. The [Codeforces API method reference](https://codeforces.com/apiHelp/methods) documents `problemset.problems`.
3. **Coding dashboard and workspace.** Add paginated catalog filters, bookmarks and daily recommendations. Keep original problems and existing runner integration. External problems use links and explicitly labeled manual progress unless an authorized judging path exists.
4. **Aptitude engine.** Persist categories, topics, questions, options, tests and attempts. Add scoring, timing, negative marking, explanations and weak-topic recommendations. Validate generated questions before reuse.
5. **Resume analysis.** Add PDF and DOCX extraction, quality checks and deterministic score components with an explicit estimated compatibility label. Store analysis history with a deletion flow. Use the provider for contextual feedback and avoid invented experience.
6. **Agent orchestration.** Introduce a bounded tool registry and execution loop using existing services. Record actual tool outcomes and expose progress in the UI. Separate reads from state changes and require confirmation for consequential actions.
7. **Study planner.** Extend existing plans with dates, study budgets, task status and rescheduling. Generate recommendations from stored performance and preserve plans until explicitly replaced.
8. **Interviews and analytics.** Extend session topics and follow-ups, then aggregate actual attempts, scores and plan completion. Provide empty states and document any readiness formula.
9. **Verification.** Add isolated backend tests and frontend integration checks throughout each phase. Cover synchronization, scoring, parsing, planning, agent execution, persistence and error states. Run end-to-end checks with configured external services before release.

### Verification and limitations

- FastAPI OpenAPI generation succeeded and exposed the routes listed above. SQLAlchemy metadata listed six tables.
- The backend problem catalog contains 28 entries. A simple discovery text-normalization check returned a string as expected.
- The frontend production build passed during the preceding work. A local test of FastAPI through the Vite proxy returned HTTP 200 for health and capabilities.
- No automated test suite was found in the current file inventory. Live database migrations, account flows, external AI responses and runner execution were not verified in this audit.
- The Git baseline contains extensive unrelated changes and deleted files. Preserve the working tree and review those changes before committing. This audit did not revert or replace them.
- Security assessment, authentication internals and security-focused testing were outside this review. A separate qualified review is needed before public deployment.
