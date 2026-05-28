from sqlalchemy import Column, String, Boolean, Integer, Text
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.sql import func
from sqlalchemy import DateTime
from app.db.database import Base
import uuid


class DocumentChunk(Base):
    __tablename__ = "document_chunks"

    id                  = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    document_version_id = Column(UUID(as_uuid=True), nullable=False)

    chunk_index         = Column(Integer, nullable=False)
    content             = Column(Text, nullable=False)
    content_checksum    = Column(String(64), nullable=True)
    page_number         = Column(Integer, nullable=True)
    section_title       = Column(String(255), nullable=True)

    # Embedding tracking
    embedding_status    = Column(String(20), default="pending")  # pending/embedded/failed
    embedding_id        = Column(String, nullable=True)          # ChromaDB doc ID

    created_at          = Column(DateTime(timezone=True), server_default=func.now())

    def __repr__(self):
        return f"<DocumentChunk index={self.chunk_index} version={self.document_version_id}>"