# PlacementAI

Native assistant setup and tool reference are in [Placement agent guide](docs/PLACEMENT_AGENT.md). See the [implementation report](docs/PLACEMENT_AGENT_REPORT.md) for validation results and limitations.

## Expanded job and coding catalogs

Job discovery combines public feeds with published company postings from Greenhouse and Lever. Results are deduplicated, mixed across employers and sources, and paginated. Availability and counts vary. Unstop links open its own job and internship pages; its listings are not imported.

The coding workspace bundles 1,000 LeetCode link records and 1,000 Codeforces link records plus the original practice bank. It displays titles, difficulty and available tags, and opens the source for the full problem. It does not copy statements or solutions. GeeksforGeeks links open related searches where an exact link is unavailable.

LeetCode link metadata was imported from the [public metadata catalog](https://github.com/juyingnan/leetcode_problems). Codeforces metadata comes from its [public problemset API](https://codeforces.com/apiHelp/methods#problemset.problems). To refresh the bundled catalogs from the backend directory, run `python -m app.commands.import_leetcode_links` and `python -m app.commands.import_codeforces_links`. The workspace itself uses the bundled files.

Company feeds use the [Greenhouse Job Board API](https://docs.greenhouse.io/job-board) and [Lever Postings API](https://github.com/lever/postings-api). Individual board availability may vary. Set `GREENHOUSE_ENABLED` or `LEVER_ENABLED` to `false` to disable either feed.

PlacementAI is an independent placement preparation workspace for engineering students and early-career candidates. It brings coding practice, spoken mock interviews, resume feedback, personalized engineering job search, learning roadmaps, and progress tracking into one account. It is not tied to a college.

## 🚀 Live Demo

[Open PlacementAI – An AI Agent](https://placement-ai-agent-sfsd.vercel.app)

The graduation-cap image supplied for this project is the browser favicon and app logo.

## What's included

- **Coding practice:** Original placement-style algorithm questions with examples and hidden tests. Work in the browser editor using C, C++, Java, Python 3, or C#. Question statements are original; PlacementAI does not scrape or reproduce LeetCode or HackerRank content.
- **Code execution:** Judge0 integration runs submissions in an isolated code runner. The API never executes student code locally. A Judge0 service must be configured by the operator before Run/Submit works.
- **Mock interviews:** Groq generates interview questions and feedback. Browser speech synthesis reads questions aloud. Supported browsers offer dictation and optional microphone recording with a downloadable local audio file. Microphone recordings may omit synthesized interviewer speech.
- **Real job search:** Public listings come from Remotive, Jobicy and Arbeitnow. Guest discovery also includes Remote OK. Each listing links to its source. Profile role, location, skills, experience, coding level, and job-type preferences guide matching.
- **Resume analyzer and learning roadmap:** Groq-backed actions run only when requested. Missing or unavailable AI configuration produces an explicit error, never a fake result.
- **Authentication and progress:** JWT authentication, PostgreSQL persistence, per-account saved roles, interview history, coding submissions, and completed practice activity.

## Project structure

```text
backend/
  app/
    core/                 Settings and JWT/password security
    data/                 Original problem definitions and language templates
    database/             PostgreSQL SQLAlchemy engine and sessions
    models/               User, saved jobs, interviews, progress, submissions
    routers/              Auth, dashboard, jobs, resume, interview, practice, profile
    schemas/              Pydantic request and response validation
    services/agents/      Groq integration
    services/             Judge0 code runner client
    main.py               FastAPI app and API registration
  alembic/                Database migrations
  .env.example
  requirements.txt
frontend/
  public/                 PlacementAI favicon, logo, and web manifest
  src/
    components/           Shared UI and navigation
    context/              Authentication state
    layouts/              Protected app shell
    pages/                Dashboard and placement modules
    services/             Authenticated Axios client
    App.jsx
    main.jsx
```

## Requirements

- Node.js 20+ and npm
- Python 3.10+
- PostgreSQL 14+
- A Judge0-compatible service to run code (needed for coding submissions)

## 1. Create a PostgreSQL database

Start PostgreSQL, then create a local database and user (replace the example password):

```sql
CREATE USER placementai WITH PASSWORD 'replace-with-a-local-password';
CREATE DATABASE placementai OWNER placementai;
```

The API uses SQLAlchemy with PostgreSQL. Its `DATABASE_URL` format is:

```text
postgresql+psycopg://USER:PASSWORD@HOST:5432/DATABASE
```

## 2. Configure and run the backend

From the project folder in PowerShell:

```powershell
cd backend
if (!(Test-Path .env)) { Copy-Item .env.example .env }
```

Edit `backend/.env`:

- Set `DATABASE_URL` to the credentials/database you created.
- Set `SECRET_KEY` to a random secret of at least 32 characters.
- Add `GROQ_API_KEY` to enable resume analysis, mock interviews, and AI roadmaps.
- The public job providers require no API keys. Their URLs and enable flags are configurable in `.env`.
- Set `JUDGE0_BASE_URL` to your Judge0 CE URL. Leave `JUDGE0_API_KEY` empty for a local instance without API authentication. `JUDGE0_LANGUAGE_IDS` can override the default language IDs.

Then install, migrate, and start FastAPI:

```powershell
py -m venv .venv
.\.venv\Scripts\Activate.ps1
py -m pip install -r requirements.txt
alembic upgrade head
py -m uvicorn app.main:app --reload
```

API: `http://localhost:8000` · API docs: `http://localhost:8000/docs` · Health: `http://localhost:8000/health`.

## 3. Run the frontend

In a second PowerShell terminal from the project folder:

```powershell
cd frontend
npm install
npm run dev
```

Open `http://localhost:5173`. During development, Vite forwards `/api` and `/health` requests to `http://127.0.0.1:8000`. The frontend uses `/api/v1` by default. Set `VITE_API_URL` in `frontend/.env.local` to override the API address. Restart Vite after changing environment variables. For production, configure a reverse proxy for `/api` or set the deployment API URL when building.

## Integrations and data handling

- Job search uses [Remotive](https://github.com/remotive-com/remote-jobs-api), [Jobicy](https://github.com/Jobicy/remote-jobs-api) and [Arbeitnow](https://www.arbeitnow.com/blog/job-board-api). Guest discovery also includes [Remote OK](https://remoteok.com/faq). Confirm eligibility on the original listing. Worldwide remote listings are not treated as India-specific.
- Coding prompts and test cases are authored for PlacementAI. Code is sent to the operator-configured Judge0 service, not run by the FastAPI process. The default language IDs are C 50, C# 51, C++ 54, Java 62, and Python 71; configure them to match your runner. See [Judge0 documentation](https://ce.judge0.com/).
- Code submissions are stored in PostgreSQL with the student's account. Do not include secrets or personal credentials in submitted code.
- Resume PDFs up to 5 MB are parsed in memory and not stored by the resume endpoint. When requested, extracted text is sent to the configured Groq provider. Scanned/image-only PDFs are not supported yet.
- The interview question is AI-generated when configured; its speak button uses the browser's speech synthesis. Answers are typed and sent to the configured Groq provider for feedback.
- Groq is configured through `GROQ_API_KEY` and `GROQ_MODEL`; no provider key is included in source. See [Groq chat documentation](https://console.groq.com/docs/text-chat).

## Main API routes

### Interview recordings and assistant

Apply the latest Alembic migration before using saved video or the assistant. New interviews begin with an introduction and follow an ordered technical, behavioral or mixed curriculum. Groq provides answer feedback. Camera and microphone recording is optional and requires a supported browser on HTTPS or localhost. Stopping a video uploads it to the interview record, up to 50 MB. Saved videos and interviews can be deleted from the interview page.

The Assistant page stores conversations and a document library in the database. It retrieves relevant text passages using keyword ranking before asking Groq to answer. Supported uploads are text-based PDF, DOCX, TXT, MD, CSV and JSON, up to 10 MB each. Extraction is limited to 100 PDF pages and 120,000 text characters per document. Scanned PDFs require OCR first. Select documents in the library to include them in a question. Deleting a document leaves existing conversation answers intact.

Assistant audio questions are transcribed by Groq Whisper. Answers can be read aloud using browser speech synthesis. The assistant can retrieve listings from the configured job feeds and recommend local practice questions. The Practice submission tool sends an explicitly selected solution through the existing practice endpoint and can prepare an explanation request.

- `POST /api/v1/auth/register`, `POST /api/v1/auth/login`, `GET /api/v1/auth/me`
- `GET /api/v1/dashboard/summary`
- `GET /api/v1/jobs/search`, `GET|POST /api/v1/jobs/saved`, `PATCH|DELETE /api/v1/jobs/saved/{id}`, `POST /api/v1/jobs/analyze`
- `POST /api/v1/resume/analyze`
- `POST /api/v1/interview/sessions`, `POST /api/v1/interview/sessions/{id}/answer`, `GET /api/v1/interview/sessions`
- `GET /api/v1/practice/problems`, `GET /api/v1/practice/problems/{slug}`, `POST /api/v1/practice/submit`, `GET /api/v1/practice/submissions`
- `POST /api/v1/roadmap/generate`, `GET /api/v1/roadmap/latest`, `PATCH /api/v1/roadmap/{id}/tasks`, `GET /api/v1/progress`
- `GET|PUT /api/v1/profile/me`, `GET /api/v1/system/capabilities`

## Phase 2

### External coding catalog

After applying migrations, synchronize public Codeforces metadata from the backend folder

```powershell
.\.venv\Scripts\python.exe -m alembic upgrade head
.\.venv\Scripts\python.exe -m app.commands.sync_codeforces
```

Browse the imported catalog under **Coding platforms**. The import stores titles, ratings, tags and source links. Problem statements and test cases are not imported. Ratings are grouped as Easy up to 1200, Medium up to 1900 and Hard above 1900. Unrated problems have no difficulty.

The command skips repeat synchronization within ten minutes. The `--force` option shortens the local cooldown to three seconds. Provider errors leave existing catalog entries intact.

GET `/health` reports process liveness. GET `/ready` checks database connectivity and returns HTTP 503 when it is unavailable. Run migrations separately before using the catalog.

Run the catalog tests from the backend folder with

```powershell
.\.venv\Scripts\python.exe -m unittest discover -s tests -v
```

### Future work

- Expand the original question bank and add curated links to external practice platforms.
- Add microphone input and turn-by-turn spoken answers for mock interviews.
- Add more verified India job sources, refresh policies, and job alerts.
- Add LangGraph orchestration, skill-aware roadmap task completion, and interview analytics.
- Add account recovery, automated tests, monitoring, deployment hardening, and a reviewed data-retention/deletion flow before public launch.


## Public job feeds and Judge0 CE

The job search page uses Remotive, Jobicy and Arbeitnow without provider keys.
Set the enable flags and URLs in `backend/.env` if needed. Search results are
cached for `JOB_CACHE_TTL` seconds (default 1800). Remotive feed refreshes are
at least six hours apart and Jobicy refreshes at least one hour apart, following
their published guidance. Each provider may return a limited snapshot. Jobicy
and Arbeitnow pagination is followed for up to three pages per refresh.
A failed provider produces a notice and other feeds remain available.

Remotive requires source attribution and links to its listing. Jobicy public
listings also retain their source links. Arbeitnow's public documentation asks
commercial users to contact the provider about terms. Review each provider's
current terms before launching a public or commercial service.

Search in **Find jobs**, or use the public discovery endpoint from PowerShell:

```powershell
Invoke-RestMethod "http://localhost:8000/api/v1/discovery/jobs?q=python"
```

Signed-in search supports `q`, `location`, `remote`, `internship`,
`experience` (entry, mid, senior), and `page` on `GET /api/v1/jobs/search`.
A location filter matches the provider's stated location. Worldwide listings
are not relabeled as India listings.

### Judge0 CE

Use the [official Judge0 CE installation instructions](https://github.com/judge0/judge0/blob/master/CHANGELOG.md)
and the release's own Docker Compose files. The documented deployment is for
Linux with Docker and Docker Compose. Windows users can run the Linux deployment
on a separate Linux host or VM. The official release procedure starts the
database and Redis services before the remaining services. After completing
the release's setup, run these commands in its extracted directory:

```text
docker compose up -d db redis
docker compose up -d
```

Allow the services to initialize between commands. The original release
instructions may use `docker-compose` instead of `docker compose`.
PlacementAI connects to `JUDGE0_BASE_URL` (default `http://localhost:2358`).
If the backend runs in a container or on Render, use an address reachable from
that backend; its localhost refers to the container itself. Set
`JUDGE0_REQUEST_TIMEOUT` in seconds and adjust `JUDGE0_LANGUAGE_IDS` to match
the installed Judge0 language catalog. An optional `JUDGE0_API_KEY` is used
only when your instance expects a token.

Judge0 needs its own compute, memory, storage and supporting services. Capacity
depends on the number of simultaneous submissions and language compilers.
Hosting may incur costs even when the software is free. Judge0 does not expose
a distinct memory-limit status in its standard status list, so some memory
failures can appear as runtime errors.

To test, open Coding workspace, select a problem and choose Python or Java.
Run examples or enter custom standard input, then submit to run the full test
set. The result displays available time, memory, output and errors. The
assistant's Practice submission tool uses the same submission endpoint.

### Start and test on Windows

From the project root, with PostgreSQL and Judge0 available

```powershell
cd backend
.\.venv\Scripts\python.exe -m alembic upgrade head
.\.venv\Scripts\python.exe -m uvicorn app.main:app --host 127.0.0.1 --port 8000
```

In a second terminal from the project root

```powershell
cd frontend
npm install
npm run dev
```

Run the backend tests with mocked external responses

```powershell
cd backend
.\.venv\Scripts\python.exe -m unittest discover -s tests -v
```

Build the frontend with `npm run build` in `frontend`. For public hosting,
plan for provider usage terms, feed refreshes, database capacity, and separate
Judge0 worker capacity. The in-memory feed cache is per backend process and
resets on restart; multiple replicas can increase upstream requests.

## Community notes and assistant tools

Apply migration `20261210_0005` before starting the updated backend. The shared
PDF library stores files in PostgreSQL and lists them for signed-in members.
Members can publish PDFs up to 20 MB and delete their own contributions.
Profile links are saved with the member's profile.

The assistant discovers registered tools from `GET /api/v1/assistant/tools`.
Members can enable or disable them in the assistant sidebar. The initial tools
search jobs, coding questions and community notes. To add a tool, define a
Pydantic argument model and async handler in
`backend/app/services/agents/tools.py`, then register it in `REGISTRY`.
Handlers receive validated arguments and the current user/database context.
Restart the backend after adding a tool. Groq function calling must be
supported by the configured model. See
[Groq local tool calling](https://console.groq.com/docs/tool-use/local-tool-calling).

The study library content lives in `frontend/src/data/studyNotes.js` and
`moreStudyNotes.js`. Add chapters using the existing title, explanation,
example, question and answer fields.
