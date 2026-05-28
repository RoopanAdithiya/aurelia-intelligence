from sqlalchemy import Column, String, DateTime, ForeignKey
from sqlalchemy.dialects.postgresql import UUID, JSONB
from sqlalchemy.sql import func
from sqlalchemy.orm import relationship
from app.db.database import Base
import uuid


class AuditLog(Base):
    __tablename__ = "audit_logs"

    id          = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    user_id     = Column(UUID(as_uuid=True), ForeignKey("users.id"), nullable=False)

    action      = Column(String(255), nullable=False)   # e.g. "upload", "delete", "export"
    entity_type = Column(String(100), nullable=False)   # e.g. "document", "chat_session"
    entity_id   = Column(UUID(as_uuid=True), nullable=False)

    # Named log_metadata to avoid SQLAlchemy collision with metadata attribute
    log_metadata = Column(JSONB, nullable=True)

    created_at  = Column(DateTime(timezone=True), server_default=func.now())

    user = relationship("User")

    def __repr__(self):
        return f"<AuditLog {self.action} on {self.entity_type}:{self.entity_id}>"