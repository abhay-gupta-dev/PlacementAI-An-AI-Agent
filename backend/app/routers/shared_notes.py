from io import BytesIO
from urllib.parse import quote

from fastapi import APIRouter, Depends, File, Form, HTTPException, Query, Response, UploadFile
from pypdf import PdfReader
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.database.connection import get_db
from app.models.shared_note import SharedNote
from app.models.user import User
from app.routers.auth import get_current_user

router = APIRouter(prefix="/shared-notes", tags=["community notes"])
MAX_PDF_BYTES = 20 * 1024 * 1024


@router.get("")
def list_notes(subject: str = Query(default="", max_length=100), q: str = Query(default="", max_length=100),
               page: int = Query(default=1, ge=1), user: User = Depends(get_current_user),
               db: Session = Depends(get_db)):
    filters = []
    if subject.strip():
        filters.append(func.lower(SharedNote.subject) == subject.strip().lower())
    if q.strip():
        term = "%" + q.strip() + "%"
        filters.append(SharedNote.title.ilike(term) | SharedNote.description.ilike(term) | SharedNote.subject.ilike(term))
    total = db.scalar(select(func.count()).select_from(SharedNote).where(*filters)) or 0
    rows = db.execute(select(SharedNote.id, SharedNote.title, SharedNote.subject, SharedNote.description,
        SharedNote.filename, SharedNote.created_at, SharedNote.user_id, User.name.label("author"))
        .join(User, User.id == SharedNote.user_id).where(*filters)
        .order_by(SharedNote.created_at.desc(), SharedNote.id.desc()).offset((page - 1) * 20).limit(20)).all()
    return {"items": [{**dict(row._mapping), "can_delete": row.user_id == user.id} for row in rows],
            "page": page, "total": total, "has_more": page * 20 < total}


@router.post("", status_code=201)
async def upload_note(title: str = Form(..., min_length=2, max_length=160),
                      subject: str = Form(..., min_length=2, max_length=100),
                      description: str = Form(default="", max_length=2000), file: UploadFile = File(...),
                      user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    content = await file.read(MAX_PDF_BYTES + 1)
    if len(content) > MAX_PDF_BYTES:
        raise HTTPException(status_code=413, detail="PDFs must be 20 MB or smaller.")
    try:
        pages = len(PdfReader(BytesIO(content)).pages)
        if not pages:
            raise ValueError("Empty PDF")
    except Exception as exc:
        raise HTTPException(status_code=422, detail="Please upload a readable PDF.") from exc
    filename = (file.filename or "notes.pdf").replace("\\", "/").split("/")[-1][:255]
    row = SharedNote(user_id=user.id, title=title.strip(), subject=subject.strip(), description=description.strip(),
                     filename=filename, content=content)
    db.add(row)
    db.commit()
    db.refresh(row)
    return {"id": row.id, "title": row.title, "subject": row.subject, "pages": pages}


@router.get("/{note_id}/pdf")
def get_pdf(note_id: int, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    row = db.get(SharedNote, note_id)
    if not row:
        raise HTTPException(status_code=404, detail="Shared note not found.")
    return Response(row.content, media_type="application/pdf",
                    headers={"Content-Disposition": "inline; filename*=UTF-8''" + quote(row.filename)})


@router.delete("/{note_id}", status_code=204)
def delete_note(note_id: int, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    row = db.get(SharedNote, note_id)
    if not row or row.user_id != user.id:
        raise HTTPException(status_code=404, detail="Your shared note was not found.")
    db.delete(row)
    db.commit()
    return Response(status_code=204)
