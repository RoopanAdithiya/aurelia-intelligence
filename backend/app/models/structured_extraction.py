from sqlalchemy import Column, String, Boolean, DateTime, Float
from sqlalchemy.dialects.postgresql import UUID, JSONB
from sqlalchemy.sql import func
from app.db.database import Base
import uuid


class DocumentClassification(Base):
    __tablename__ = "document_classifications"

    id                   = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    document_version_id  = Column(UUID(as_uuid=True), nullable=False)

    predicted_type       = Column(String(100), nullable=False)  # invoice, contract, po
    confidence_score     = Column(Float, nullable=True)
    model_used           = Column(String(100), nullable=True)

    created_at           = Column(DateTime(timezone=True), server_default=func.now())

    def __repr__(self):
        return f"<Classification {self.predicted_type} ({self.confidence_score})>"


class StructuredExtraction(Base):
    __tablename__ = "structured_extractions"

    id                   = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    document_version_id  = Column(UUID(as_uuid=True), nullable=False)

    schema_type          = Column(String(100), nullable=False)  # invoice, contract, po
    extracted_data       = Column(JSONB, nullable=False)         # the actual fields
    source_references    = Column(JSONB, nullable=True)          # page numbers per field
    model_used           = Column(String(100), nullable=True)
    extraction_confidence = Column(Float, nullable=True)

    created_at           = Column(DateTime(timezone=True), server_default=func.now())

    def __repr__(self):
        return f"<StructuredExtraction {self.schema_type}>"