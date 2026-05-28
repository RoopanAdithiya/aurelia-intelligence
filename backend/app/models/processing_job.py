from sqlalchemy import Column, String, DateTime, Integer, Enum, ForeignKey, Text
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.sql import func
from sqlalchemy.orm import relationship
from app.db.database import Base
import uuid
import enum


class ProcessingStatus(str, enum.Enum):
    PENDING     = "pending"
    PROCESSING  = "processing"
    COMPLETED   = "completed"
    FAILED      = "failed"


class ProcessingStep(str, enum.Enum):
    UPLOAD          = "upload"
    EXTRACTION      = "extraction"
    OCR             = "ocr"
    CLASSIFICATION  = "classification"
    EMBEDDING       = "embedding"
    AI_EXTRACTION   = "ai_extraction"


class ProcessingJob(Base):
    __tablename__ = "processing_jobs"

    id                      = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    document_version_id     = Column(UUID(as_uuid=True), ForeignKey("document_versions.id"), nullable=False)

    status                  = Column(Enum(ProcessingStatus), default=ProcessingStatus.PENDING)
    step                    = Column(Enum(ProcessingStep), nullable=True)
    error_message           = Column(Text, nullable=True)

    started_at              = Column(DateTime(timezone=True), nullable=True)
    completed_at            = Column(DateTime(timezone=True), nullable=True)
    processing_duration_ms  = Column(Integer, nullable=True)

    created_at              = Column(DateTime(timezone=True), server_default=func.now())
    updated_at              = Column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now())

    # Relationship
    document_version        = relationship("DocumentVersion")

    def mark_started(self, step: ProcessingStep):
        from datetime import datetime
        self.status     = ProcessingStatus.PROCESSING
        self.step       = step
        self.started_at = datetime.utcnow()

    def mark_completed(self):
        from datetime import datetime
        self.status         = ProcessingStatus.COMPLETED
        self.completed_at   = datetime.utcnow()
        if self.started_at:
            delta = (self.completed_at - self.started_at.replace(tzinfo=None))
            self.processing_duration_ms = int(delta.total_seconds() * 1000)

    def mark_failed(self, error: str):
        from datetime import datetime
        self.status         = ProcessingStatus.FAILED
        self.error_message  = error
        self.completed_at   = datetime.utcnow()

    def __repr__(self):
        return f"<ProcessingJob {self.status} - {self.step}>"