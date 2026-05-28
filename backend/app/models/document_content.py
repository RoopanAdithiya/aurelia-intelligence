from sqlalchemy import Column, String, Boolean, DateTime, Integer, Text, Float
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.sql import func
from sqlalchemy.orm import relationship
from app.db.database import Base
import uuid


class DocumentContent(Base):
    __tablename__ = "document_contents"

    id                   = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    document_version_id  = Column(UUID(as_uuid=True), nullable=False)

    extracted_text       = Column(Text, nullable=False)
    page_count           = Column(Integer, nullable=True)
    extraction_method    = Column(String(100), nullable=True)  # "pdfplumber", "ocr"

    # OCR metadata
    is_scanned_document  = Column(Boolean, default=False)
    ocr_provider         = Column(String(100), nullable=True)
    ocr_confidence       = Column(Float, nullable=True)
    language_detected    = Column(String(50), nullable=True)

    created_at           = Column(DateTime(timezone=True), server_default=func.now())

    def __repr__(self):
        return f"<DocumentContent version={self.document_version_id}>"