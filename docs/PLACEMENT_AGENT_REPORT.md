# Placement agent implementation report

## A. Project inspection

The repository contains a React/Vite frontend and FastAPI backend using SQLAlchemy, PostgreSQL and existing JWT login. Existing services include Groq JSON responses, a limited native tool selector, document retrieval, job feeds, a local coding bank, Judge0 integration, interview sessions, resume analysis, roadmaps and progress activities. The assistant previously selected tools separately from answer generation. Existing routes and stored conversations remain in place.

## B. Implementation

The existing chat endpoint now calls a native Groq function loop. The backend selects registered handlers, validates Pydantic arguments, returns matching tool results to Groq, and saves visible messages and activity. The React assistant shows actual activity and structured cards. Existing HTTPX, SQLAlchemy and authentication dependencies are reused.

The configured default model is supported for local tools according to [Groq documentation](https://console.groq.com/docs/tool-use/overview). The actual environment's configured model and API key were not tested against Groq.

## C. Tool status

“Working” means implemented against the indicated service. External availability is unverified. “Partial” identifies functional limitations.

| Tool | Status | Underlying service | Tested | Notes |
| --- | --- | --- | --- | --- |
| search_jobs | Working | Existing job aggregator | Mocked | Feed availability varies; location is filtered by existing service |
| get_coding_question | Working | Local problem bank | Yes | Public examples only |
| run_code | Partial | Judge0 | Mocked | Requires running configured service |
| submit_code | Partial | Existing practice and Judge0 | Existing runner tests | Live submission unverified |
| get_aptitude_question | Working | Local question bank | Yes | Small bank with curated difficulty |
| evaluate_aptitude_answer | Working | PracticeActivity | Yes | Latest result per question |
| get_user_progress | Working | Activities, submissions, interviews, goals | SQLite | Browser-local completion is excluded |
| get_weak_topics | Working | Recorded attempts and interview feedback | Indirect | Requires sufficient recorded data |
| recommend_practice | Working | Local bank and progress | Indirect | General fallback when data is insufficient |
| create_study_plan | Working | Local scheduling and RoadmapPlan | SQLite | Saves only when explicitly allowed |
| analyze_resume | Partial | Assistant documents and ATS rules | Missing-document path | Upload a resume in Assistant first |
| get_company_preparation | Partial | General role curriculum | No direct test | No verified current company-specific hiring data |
| start_mock_interview | Partial | Existing interview service | Existing interview tests | Three existing interview types; difficulty does not change the plan |
| evaluate_interview_answer | Working | Existing interview service | Existing mocked interview tests | Requires Groq |
| save_user_goal | Working | New user_goals table | SQLite | Requires migration; duplicate check |
| search_shared_notes | Working | Existing shared notes | Existing notes tests | Metadata search |

## D. Files created

- backend/app/models/goal.py
- backend/alembic/versions/20261210_0006_user_goals.py
- backend/app/data/aptitude_questions.json
- backend/app/services/agents/agent_service.py
- backend/app/services/agents/executor.py
- backend/app/services/agents/placement_tools.py
- backend/app/services/agents/prompts.py
- backend/app/services/agents/registry.py
- backend/app/services/agents/tool_schemas.py
- backend/tests/test_native_agent.py
- frontend/src/components/AgentResponse.jsx
- docs/PLACEMENT_AGENT.md
- docs/PLACEMENT_AGENT_REPORT.md

## E. Files modified

- README.md
- backend/.env.example
- backend/app/core/config.py
- backend/app/models/__init__.py
- backend/app/routers/assistant.py
- backend/app/services/agents/__init__.py
- backend/tests/test_interview_assistant.py
- backend/tests/test_shared_notes_tools.py
- frontend/src/pages/AssistantPage.jsx

The previous backend/app/services/agents/tools.py was removed and replaced by the new registry and executor.

## F. Dependencies

No new dependencies. The existing HTTPX client calls Groq's compatible API.

## G. Environment

Added example settings AGENT_ENABLED, AGENT_MAX_ITERATIONS, AGENT_TOOL_TIMEOUT_SECONDS, AGENT_MAX_TOOLS_PER_REQUEST and AGENT_MAX_RESULT_ITEMS. No variables removed. The real .env, database URL, Groq key and port configuration were left unchanged. Configure GROQ_API_KEY and a supported GROQ_MODEL on the backend. Judge0 is optional.

## H. Database

Existing conversation, document, submission, activity, interview and roadmap models are reused. A new user_goals table is added by revision 20261210_0006. No database migration was applied to the configured PostgreSQL instance and no existing data was deleted.

## I. Windows PowerShell

From the project root, in the backend terminal:

    docker start placementai-db-new
    cd backend
    .\.venv\Scripts\Activate.ps1
    python -m pip install -r requirements.txt
    python -m alembic upgrade head
    python -m uvicorn app.main:app --reload --port 8000

Start the Docker container only if it is your existing PostgreSQL container. Preserve your existing host port 5433 configuration if that is how your database is set up.

In a separate terminal from the project root:

    cd frontend
    npm install
    npm run dev

Backend tests from backend with the virtual environment activated:

    python -m unittest discover -s tests

## J. How to test

Open http://localhost:8000/docs or http://localhost:5173. Register or log in through the JSON auth endpoints. Use the returned access token as a Bearer token. Create a conversation with POST /api/v1/assistant/conversations and a JSON title. Send a message with POST /api/v1/assistant/conversations/{id}/messages.

    {"message":"Give me an easy array question","document_ids":[],"confirm_actions":false}

Try “Explain polymorphism in Java” for a conceptual answer, “Find Java internships in India” for job search, “Give me a probability question” for aptitude, or “Show my progress” for personal data. Inspect message.tool_activity and message.tools to see actual results. In React, the assistant displays the same metadata. Enable the save-actions checkbox for a requested persistent action.

## K. Validation

34 backend tests passed using mocks and SQLite. Python compilation and FastAPI import passed. The frontend production build passed with a bundle-size warning. No frontend test or lint script is configured. Live Groq, job feeds, Judge0 and the configured PostgreSQL migration were not verified. Full browser interaction testing was not performed.

## L. Implementation boundaries

The existing authenticated user context is used by the application services. Tool schemas and registered handlers control the available actions. The executor validates arguments and sets a timeout; the loop limits calls and rounds. Public coding examples are returned without hidden tests. This report does not establish a production security audit. Existing synchronous database calls cannot be interrupted by an async timeout.

## M. Remaining work

Apply the additive migration before using goals and progress that reads goals. Configure Groq and optionally run Judge0. Verify live provider results and the actual PostgreSQL connection. Company guidance remains general, interview difficulty is not customized, and resume analysis needs a document uploaded to the assistant. Production deployments need shared rate limiting, database timeouts and operational monitoring. The frontend bundle can be split if load time warrants it.

## N. Interview explanation

I extended a FastAPI and React placement assistant with Groq native function calling. A typed registry maps model requests to existing application services, and a bounded loop returns real results to the model. The app persists visible conversations and shows tool activity and structured cards. I tested the flow with mocked providers and SQLite, and the frontend production build passed.
