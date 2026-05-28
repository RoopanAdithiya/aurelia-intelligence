from sqlalchemy import Column, String, Boolean, DateTime, Integer, BigInteger, Enum, ForeignKey
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.sql import func
from sqlalchemy.orm import relationship
from app.db.database import Base
import uuid
import enum


class DocumentStatus(str, enum.Enum):
    UPLOADED    = "uploaded"
    PROCESSING  = "processing"
    PROCESSED   = "processed"
    FAILED      = "failed"
    ARCHIVED    = "archived"


class Document(Base):
    __tablename__ = "documents"

    id          = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    user_id     = Column(UUID(as_uuid=True), ForeignKey("users.id"), nullable=False)
    title       = Column(String(500), nullable=False)

    # User-declared type (e.g. "invoice") — AI predicted type is in classifications table
    document_type = Column(String(100), nullable=True)

    status      = Column(Enum(DocumentStatus), default=DocumentStatus.UPLOADED)

    # Timestamps
    created_at  = Column(DateTime(timezone=True), server_default=func.now())
    updated_at  = Column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now())

    # Soft delete
    is_deleted  = Column(Boolean, default=False)
    deleted_at  = Column(DateTime(timezone=True), nullable=True)

    # Relationships
    user        = relationship("User", back_populates="documents")
    versions    = relationship("DocumentVersion", back_populates="document", order_by="DocumentVersion.version_number")

    def soft_delete(self):
        from datetime import datetime
        self.is_deleted = True
        self.deleted_at = datetime.utcnow()

    @property
    def current_version(self):
        """Returns the latest active version."""
        active = [v for v in self.versions if not v.is_deleted]
        return active[-1] if active else None

    def __repr__(self):
        return f"<Document {self.title}>"


class DocumentVersion(Base):
    __tablename__ = "document_versions"

    id              = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    document_id     = Column(UUID(as_uuid=True), ForeignKey("documents.id"), nullable=False)
    version_number  = Column(Integer, nullable=False, default=1)
    is_current      = Column(Boolean, default=True)

    # File metadata
    file_name       = Column(String(500), nullable=False)
    file_path       = Column(String, nullable=False)       # path in MinIO / local
    file_size       = Column(BigInteger, nullable=False)   # bytes
    mime_type       = Column(String(100), nullable=False)
    file_hash       = Column(String(64), nullable=False)   # SHA-256

    # Timestamps
    created_at      = Column(DateTime(timezone=True), server_default=func.now())
    updated_at      = Column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now())

    # Soft delete
    is_deleted      = Column(Boolean, default=False)
    deleted_at      = Column(DateTime(timezone=True), nullable=True)

    # Relationships
    document        = relationship("Document", back_populates="versions")

    def soft_delete(self):
        from datetime import datetime
        self.is_deleted = True
        self.deleted_at = datetime.utcnow()

    def __repr__(self):
        return f"<DocumentVersion {self.document_id} v{self.version_number}>"