# Placement AI native agent

## Architecture

The original app uses React/Vite, FastAPI, SQLAlchemy and PostgreSQL. The assistant already had document retrieval, stored conversations, a limited Groq tool selector and a separate JSON answer request. The agent now uses Groq's native local function calling in the existing chat endpoint.

    React assistant
      -> FastAPI conversation message endpoint
      -> agent service -> Groq
      -> tool registry -> validated executor -> existing services / database / providers
      -> tool results -> Groq final answer -> saved conversation and React cards

A text-only request can be answered without tools. Groq requests named functions with JSON arguments. The backend runs the registered handler, returns a matching tool result, and repeats within configured limits. Intermediate provider messages are kept for the request only. The existing conversation stores the visible answer, sources, result cards and activity metadata.

The configured openai/gpt-oss-20b model supports local tool use according to [Groq's tool documentation](https://console.groq.com/docs/tool-use/overview). The implementation uses the project's existing HTTPX dependency and Groq's OpenAI-compatible endpoint.

## Components

- backend/app/services/agents/agent_service.py manages conversation messages and sequential tool calls.
- registry.py lists tool descriptions, handlers and whether they write data.
- tool_schemas.py supplies Pydantic input models and generated JSON schemas.
- executor.py validates arguments, applies timeouts and normalizes results.
- placement_tools.py wraps existing application services and the local question banks.
- prompts.py defines the placement assistant's behavior.
- frontend/src/components/AgentResponse.jsx renders activity, code blocks and result cards.

The user must enable “Allow requested actions that save changes for this message” to start an interview, evaluate an interview or aptitude answer, submit code, or save a goal. A study plan is returned without saving unless this option is enabled. Saving a plan creates an existing-style roadmap, which becomes the latest plan. Results are self-contained within the chat history. The app does not stream progress while waiting.

## Tools

| Tool | Service and limitations |
| --- | --- |
| search_jobs | Existing Remotive, Jobicy and Arbeitnow feeds. Provider availability and geographic eligibility vary. |
| get_coding_question | Local original problem bank, public examples only. |
| list_coding_platforms | Curated official practice links, optionally filtered by purpose or platform name. Supports up to 12 links. |
| run_code | Configured Judge0 service. Availability requires a running provider. |
| submit_code | Existing practice submission service and Judge0. |
| get_aptitude_question | Existing frontend question bank copied into backend JSON; difficulty labels are curated. |
| evaluate_aptitude_answer | Checks the answer and stores the latest result per question. |
| get_user_progress | Stored activities, submissions, interview feedback and goals. Browser-local coding completion is not available to the server. |
| get_weak_topics | Recorded attempts and interview scores, with minimum sample thresholds. |
| recommend_practice | Uses recorded weak topics where possible, with general fallback. |
| create_study_plan | Daily schedule, optionally stored in the existing roadmap model. |
| analyze_resume | ATS-style rules applied to an uploaded assistant document. The resume-check endpoint stores scores only. Upload a resume in the assistant first. |
| get_company_preparation | General role-based curriculum. Current company hiring information is not verified. |
| start_mock_interview | Existing technical, behavioral and mixed sessions. Difficulty does not change the existing plan. |
| evaluate_interview_answer | Existing interview answer service and Groq feedback. |
| save_user_goal | New user goal table with duplicate check. |
| search_shared_notes | Existing community note metadata. |

## Configuration and setup

Keep the existing backend/.env and database URL. Copy only the new settings from backend/.env.example if overrides are needed.

- AGENT_ENABLED=true
- AGENT_MAX_ITERATIONS=5
- AGENT_TOOL_TIMEOUT_SECONDS=30
- AGENT_MAX_TOOLS_PER_REQUEST=10
- AGENT_MAX_RESULT_ITEMS=20
- GROQ_API_KEY and GROQ_MODEL configure Groq on the backend.
- JUDGE0_BASE_URL and optional JUDGE0_API_KEY configure the existing runner.

From PowerShell in the project root, use separate terminals for backend and frontend.

    docker start placementai-db-new
    cd backend
    .\.venv\Scripts\Activate.ps1
    python -m pip install -r requirements.txt
    python -m alembic upgrade head
    python -m uvicorn app.main:app --reload --port 8000

Run the Docker command only if this is the existing database container. The migration adds user_goals; review the existing database configuration before applying it. No migration was applied automatically.

    cd frontend
    npm install
    npm run dev

Open http://localhost:5173 and sign in. Open Assistant and ask “Find Java internships in India”, “Give me an easy array question”, or “Show my progress”. For a saved action, enable the checkbox for that message. The activity panel shows actual completed or failed tool calls.

Swagger is at http://localhost:8000/docs. The chat endpoint is POST /api/v1/assistant/conversations/{id}/messages. First register or log in using the JSON endpoints under /api/v1/auth, then send the access token as a Bearer token. Create a conversation with POST /api/v1/assistant/conversations using {"title":"Practice"}. Example message body:

    {"message":"Give me an easy array question","document_ids":[],"confirm_actions":false}

The response contains message.content, message.tools and message.tool_activity. An empty activity list means no tool was requested.

## Development

Run backend tests from backend with python -m unittest discover -s tests. Tests use mocked provider responses and SQLite fixtures. Run npm run build from frontend. The project has no configured frontend test or lint script.

To add a tool, define a typed argument model, implement an async handler using an existing service, register it in registry.py and add a test. Set the tool's enabled field to false to disable it globally. Users can also deselect tools in the assistant sidebar. Keep provider credentials on the server. Uploaded documents and provider results are treated as reference data.

## Limits and deployment

Code execution requires the configured Judge0 service. The app does not install or start it. Existing code execution limits depend on that provider. The code-run rate counter is process-local and resets on restart. Database access uses the existing synchronous SQLAlchemy sessions, so asynchronous timeouts cannot interrupt a blocking database query. Production deployments need appropriate database timeouts, shared rate limiting, provider monitoring and independent deployment review. No live Groq, job feed, PostgreSQL migration or Judge0 execution was verified during this implementation.
