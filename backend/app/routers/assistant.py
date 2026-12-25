import httpx
from fastapi import APIRouter, Depends, File, HTTPException, Response, UploadFile
from pydantic import BaseModel, Field
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.config import settings
from app.database.connection import get_db
from app.models.user import User
from app.models.workspace_media import AssistantConversation, AssistantDocument
from app.routers.auth import get_current_user
from app.services.agents.agent_service import run_agent
from app.services.agents.registry import tool_catalog
from app.services.assistant_documents import chunk_document, extract_document, retrieve

router = APIRouter(prefix="/assistant", tags=["assistant"])


class ConversationCreate(BaseModel):
    title: str = Field(default="New conversation", min_length=1, max_length=160)


class ChatRequest(BaseModel):
    message: str = Field(min_length=1, max_length=8000)
    document_ids: list[int] | None = Field(default=None, max_length=30)
    enabled_tools: list[str] | None = Field(default=None, max_length=20)
    confirm_actions: bool = False


@router.get("/tools")
def list_tools(user: User = Depends(get_current_user)):
    return tool_catalog()


def conversation_for(db: Session, user_id: int, conversation_id: int):
    row = db.scalar(select(AssistantConversation).where(
        AssistantConversation.id == conversation_id, AssistantConversation.user_id == user_id))
    if not row:
        raise HTTPException(status_code=404, detail="Conversation not found.")
    return row


@router.post("/documents", status_code=201)
async def upload_document(file: UploadFile = File(...), user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    count = len(db.scalars(select(AssistantDocument.id).where(AssistantDocument.user_id == user.id)).all())
    if count >= 30:
        raise HTTPException(status_code=409, detail="The document library limit is 30. Delete a document to add another.")
    name = (file.filename or "document").replace("\\", "/").split("/")[-1][:255]
    content = await file.read(10 * 1024 * 1024 + 1)
    if len(content) > 10 * 1024 * 1024:
        raise HTTPException(status_code=413, detail="Documents must be 10 MB or smaller.")
    try:
        text = extract_document(name, content)
        chunks = chunk_document(text)
    except Exception as exc:
        raise HTTPException(status_code=422, detail="Could not read the document. Use a text-based PDF, DOCX, TXT, MD, CSV or JSON file.") from exc
    if not chunks:
        raise HTTPException(status_code=422, detail="No text was extracted. Scanned PDFs need OCR first.")
    row = AssistantDocument(user_id=user.id, name=name, chunks=chunks)
    db.add(row)
    db.commit()
    db.refresh(row)
    return {"id": row.id, "name": row.name, "chunks": len(chunks), "created_at": row.created_at}


@router.get("/documents")
def list_documents(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    rows = db.scalars(select(AssistantDocument).where(AssistantDocument.user_id == user.id)
        .order_by(AssistantDocument.created_at.desc())).all()
    return [{"id": row.id, "name": row.name, "chunks": len(row.chunks), "created_at": row.created_at} for row in rows]


@router.delete("/documents/{document_id}", status_code=204)
def delete_document(document_id: int, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    row = db.scalar(select(AssistantDocument).where(AssistantDocument.id == document_id, AssistantDocument.user_id == user.id))
    if not row:
        raise HTTPException(status_code=404, detail="Document not found.")
    db.delete(row)
    db.commit()
    return Response(status_code=204)


@router.post("/conversations", status_code=201)
def create_conversation(payload: ConversationCreate, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    row = AssistantConversation(user_id=user.id, title=payload.title, messages=[])
    db.add(row)
    db.commit()
    db.refresh(row)
    return {"id": row.id, "title": row.title, "messages": [], "created_at": row.created_at}


@router.get("/conversations")
def list_conversations(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    rows = db.execute(select(AssistantConversation.id, AssistantConversation.title, AssistantConversation.created_at)
        .where(AssistantConversation.user_id == user.id).order_by(AssistantConversation.created_at.desc()).limit(100)).all()
    return [{"id": row.id, "title": row.title, "created_at": row.created_at} for row in rows]


@router.get("/conversations/{conversation_id}")
def get_conversation(conversation_id: int, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    row = conversation_for(db, user.id, conversation_id)
    return {"id": row.id, "title": row.title, "messages": row.messages, "created_at": row.created_at}


@router.delete("/conversations/{conversation_id}", status_code=204)
def delete_conversation(conversation_id: int, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    db.delete(conversation_for(db, user.id, conversation_id))
    db.commit()
    return Response(status_code=204)


@router.post("/conversations/{conversation_id}/messages")
async def send_message(conversation_id: int, payload: ChatRequest, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    row = conversation_for(db, user.id, conversation_id)
    message = payload.message.strip()
    if not message:
        raise HTTPException(status_code=422, detail="Enter a question.")
    messages = list(row.messages or [])
    if len(messages) >= 100:
        raise HTTPException(status_code=409, detail="Start a new conversation to continue.")
    query = select(AssistantDocument).where(AssistantDocument.user_id == user.id)
    if payload.document_ids is not None:
        query = query.where(AssistantDocument.id.in_(payload.document_ids))
    documents = db.scalars(query).all()
    resume_candidates = [doc.id for doc in documents if "resume" in doc.name.lower() or "cv" in doc.name.lower()]
    if not resume_candidates and documents and any(word in message.lower() for word in ("resume", "cv")):
        resume_candidates = [documents[0].id]
    if not resume_candidates:
        for item in reversed(messages):
            if item.get("role") == "user" and any(word in item.get("content", "").lower() for word in ("resume", "cv")):
                resume_candidates = item.get("document_ids", [])
                if resume_candidates:
                    break
    if not resume_candidates:
        latest_resume = db.scalar(select(AssistantDocument.id).where(
            AssistantDocument.user_id == user.id,
            AssistantDocument.name.ilike("%resume%") | AssistantDocument.name.ilike("%cv%")
        ).order_by(AssistantDocument.created_at.desc()).limit(1))
        if latest_resume:
            resume_candidates = [latest_resume]
    previous = [m["content"] for m in messages if m.get("role") == "user"][-1:]
    passages = retrieve(" ".join([*previous, message]), documents)
    sources = [{"number": i + 1, "document_id": p["document_id"], "name": p["name"], "chunk": p["chunk"]}
               for i, p in enumerate(passages)]
    result = await run_agent(message, messages, passages, payload.enabled_tools,
                             {"user": user, "db": db, "resume_document_id": resume_candidates[0] if resume_candidates else None},
                             confirmed=payload.confirm_actions)
    reply = {"role": "assistant", "content": result["answer"], "sources": sources,
             "tools": result["structured"], "tool_activity": result["activity"]}
    messages.extend([{"role": "user", "content": message, "attachments": [doc.name for doc in documents],
                      "document_ids": [doc.id for doc in documents]}, reply])
    row.messages = messages
    if len(messages) == 2:
        row.title = message[:160]
    db.commit()
    return {"message": reply, "title": row.title}


@router.post("/transcribe")
async def transcribe(file: UploadFile = File(...), user: User = Depends(get_current_user)):
    content = await file.read(25 * 1024 * 1024 + 1)
    if not content or len(content) > 25 * 1024 * 1024:
        raise HTTPException(status_code=413, detail="Audio must be between 1 byte and 25 MB.")
    if not settings.groq_api_key:
        raise HTTPException(status_code=503, detail="Groq is not configured.")
    try:
        async with httpx.AsyncClient(timeout=60) as client:
            response = await client.post(
                f"{settings.groq_base_url.rstrip('/')}/audio/transcriptions",
                headers={"Authorization": f"Bearer {settings.groq_api_key}"},
                data={"model": "whisper-large-v3-turbo", "response_format": "json"},
                files={"file": (file.filename or "recording.webm", content, file.content_type or "application/octet-stream")},
            )
            response.raise_for_status()
            text = response.json()["text"]
    except (httpx.HTTPError, ValueError, KeyError) as exc:
        raise HTTPException(status_code=502, detail="Audio transcription failed. Try again.") from exc
    return {"text": text}
