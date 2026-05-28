import uuid
import enum

from sqlalchemy import Column, String, Boolean, DateTime, ForeignKey, Enum
from sqlalchemy.dialects.postgresql import UUID, JSONB
from sqlalchemy.sql import func
from sqlalchemy.orm import relationship

from app.db.database import Base


class ChatRole(str, enum.Enum):
    USER      = "user"
    ASSISTANT = "assistant"
    SYSTEM    = "system"


class ChatMessage(Base):
    __tablename__ = "chat_messages"

    id          = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    session_id  = Column(UUID(as_uuid=True), ForeignKey("chat_sessions.id"), nullable=False)
    role        = Column(Enum(ChatRole), nullable=False)
    message     = Column(String, nullable=False)
    citations   = Column(JSONB, nullable=True)

    created_at  = Column(DateTime(timezone=True), server_default=func.now())
    updated_at  = Column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now())
    is_deleted  = Column(Boolean, default=False)
    deleted_at  = Column(DateTime(timezone=True), nullable=True)

    session     = relationship("ChatSession")

    def soft_delete(self):
        from datetime import datetime
        self.is_deleted = True
        self.deleted_at = datetime.utcnow()

    def __repr__(self):
        return f"<ChatMessage {self.role} session={self.session_id}>"