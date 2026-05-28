"""
RAG chat endpoints.
POST /chat/{document_id}          — ask a question, get a grounded answer with citations
GET  /chat/{document_id}/sessions — list all chat sessions for this document
GET  /chat/sessions/{session_id}  — fetch full message history for a session
"""
import uuid
import asyncio
from datetime import datetime

from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel, Field
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.dependencies import get_db, get_current_user
from app.models.user import User
from app.models.document import Document
from app.models.chat_session import ChatSession
from app.models.chat_message import ChatMessage, ChatRole
from app.services.rag import ask_document

router = APIRouter()


# ── Schemas ────────────────────────────────────────────────────────────────────

class ChatRequest(BaseModel):
    question:   str        = Field(..., min_length=1, max_length=2000)
    session_id: str | None = Field(
        None,
        description="Pass an existing session_id to continue a conversation. "
                    "Omit to start a new session."
    )
    n_chunks:   int = Field(5, ge=1, le=20)


class Citation(BaseModel):
    chunk_index:         int | None
    page_number:         int | None
    document_version_id: str | None


class ChatResponse(BaseModel):
    session_id: str
    message_id: str
    question:   str
    answer:     str
    citations:  list[Citation]


class MessageOut(BaseModel):
    id:         str
    role:       str
    message:    str
    citations:  list | None
    created_at: datetime


class SessionOut(BaseModel):
    id:         str
    title:      str | None
    created_at: datetime


# ── Helpers ────────────────────────────────────────────────────────────────────

async def _get_document_or_404(
    document_id: str,
    user:        User,
    db:          AsyncSession,
) -> Document:
    result = await db.execute(
        select(Document).where(
            Document.id         == uuid.UUID(document_id),
            Document.user_id    == user.id,
            Document.is_deleted == False,
        )
    )
    doc = result.scalar_one_or_none()
    if not doc:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Document not found.",
        )
    return doc


async def _get_or_create_session(
    session_id:  str | None,
    document_id: str,
    user:        User,
    db:          AsyncSession,
    question:    str="",
) -> ChatSession:
    if session_id:
        result = await db.execute(
            select(ChatSession).where(
                ChatSession.id          == uuid.UUID(session_id),
                ChatSession.user_id     == user.id,
                ChatSession.document_id == uuid.UUID(document_id),
                ChatSession.is_deleted  == False,
            )
        )
        session = result.scalar_one_or_none()
        if not session:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Chat session not found.",
            )
        return session

    session = ChatSession(
        user_id     = user.id,
        document_id = uuid.UUID(document_id),
        title= question[:60] if len(question) > 60 else question,

    )
    db.add(session)
    await db.flush()
    return session


# ── POST /chat/{document_id} ───────────────────────────────────────────────────

@router.post("/{document_id}", response_model=ChatResponse)
async def chat_with_document(
    document_id:  str,
    body:         ChatRequest,
    current_user: User         = Depends(get_current_user),
    db:           AsyncSession = Depends(get_db),
):
    # 1. Ownership check
    await _get_document_or_404(document_id, current_user, db)

    # 2. Session
    session = await _get_or_create_session(
        body.session_id, document_id, current_user, db, body.question
    )

    # 3. Persist user message
    user_msg = ChatMessage(
        session_id = session.id,
        role       = ChatRole.USER,
        message    = body.question,
        citations  = None,
    )
    db.add(user_msg)
    await db.flush()

    # 4. RAG — run sync function in thread pool so event loop isn't blocked
    rag_result = await asyncio.to_thread(
        ask_document,
        question    = body.question,
        document_id = document_id,
        n_chunks    = body.n_chunks,
    )

    answer    = rag_result["answer"]
    citations = rag_result["citations"]

    # 5. Persist assistant message
    assistant_msg = ChatMessage(
        session_id = session.id,
        role       = ChatRole.ASSISTANT,
        message    = answer,
        citations  = citations,
    )
    db.add(assistant_msg)
    await db.commit()
    await db.refresh(assistant_msg)

    return ChatResponse(
        session_id = str(session.id),
        message_id = str(assistant_msg.id),
        question   = body.question,
        answer     = answer,
        citations  = [Citation(**c) for c in citations],
    )


# ── GET /chat/{document_id}/sessions ──────────────────────────────────────────

@router.get("/{document_id}/sessions", response_model=list[SessionOut])
async def list_sessions(
    document_id:  str,
    current_user: User         = Depends(get_current_user),
    db:           AsyncSession = Depends(get_db),
):
    await _get_document_or_404(document_id, current_user, db)

    result = await db.execute(
        select(ChatSession)
        .where(
            ChatSession.document_id == uuid.UUID(document_id),
            ChatSession.user_id     == current_user.id,
            ChatSession.is_deleted  == False,
        )
        .order_by(ChatSession.created_at.desc())
    )
    sessions = result.scalars().all()

    return [
        SessionOut(
            id         = str(s.id),
            title      = s.title,
            created_at = s.created_at,
        )
        for s in sessions
    ]


# ── GET /chat/sessions/{session_id} ───────────────────────────────────────────

@router.get("/sessions/{session_id}", response_model=list[MessageOut])
async def get_session_messages(
    session_id:   str,
    current_user: User         = Depends(get_current_user),
    db:           AsyncSession = Depends(get_db),
):
    result = await db.execute(
        select(ChatSession).where(
            ChatSession.id         == uuid.UUID(session_id),
            ChatSession.user_id    == current_user.id,
            ChatSession.is_deleted == False,
        )
    )
    session = result.scalar_one_or_none()
    if not session:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Session not found.",
        )

    msgs_result = await db.execute(
        select(ChatMessage)
        .where(
            ChatMessage.session_id == session.id,
            ChatMessage.is_deleted == False,
        )
        .order_by(ChatMessage.created_at.asc())
    )
    messages = msgs_result.scalars().all()

    return [
        MessageOut(
            id         = str(m.id),
            role       = m.role.value,
            message    = m.message,
            citations  = m.citations,
            created_at = m.created_at,
        )
        for m in messages
    ]