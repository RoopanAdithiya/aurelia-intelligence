from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
import uuid

from app.db.database import get_db
from app.models.user import User
from app.models.document import Document, DocumentVersion
from app.models.document_content import DocumentContent
from app.models.structured_extraction import DocumentClassification, StructuredExtraction
from app.models.processing_job import ProcessingJob
from app.core.dependencies import get_current_user
from app.core.exceptions import NotFoundException, UnauthorizedException

router = APIRouter()


# ── Document Detail ───────────────────────────────────────────────────────────
@router.get(
    "/{document_id}",
    summary="Get document detail",
)
async def get_document(
    document_id: str,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    document = await db.get(Document, uuid.UUID(document_id))

    if not document or document.is_deleted:
        raise NotFoundException("Document not found")
    if document.user_id != current_user.id:
        raise UnauthorizedException("You don't have access to this document")

    # Get current version
    ver_result = await db.execute(
        select(DocumentVersion).where(
            DocumentVersion.document_id == document.id,
            DocumentVersion.is_current == True,
            DocumentVersion.is_deleted == False,
        )
    )
    version = ver_result.scalar_one_or_none()

    return {
        "id": str(document.id),
        "title": document.title,
        "document_type": document.document_type,
        "status": document.status.value,
        "created_at": str(document.created_at),
        "updated_at": str(document.updated_at),
        "version": {
            "id": str(version.id),
            "version_number": version.version_number,
            "file_name": version.file_name,
            "file_size": version.file_size,
            "mime_type": version.mime_type,
        } if version else None,
    }


# ── Extraction Result ─────────────────────────────────────────────────────────
@router.get(
    "/{document_id}/extraction",
    summary="Get AI extracted data for a document",
)
async def get_extraction(
    document_id: str,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    # Verify ownership
    document = await db.get(Document, uuid.UUID(document_id))
    if not document or document.is_deleted:
        raise NotFoundException("Document not found")
    if document.user_id != current_user.id:
        raise UnauthorizedException("You don't have access to this document")

    # Get current version
    ver_result = await db.execute(
        select(DocumentVersion).where(
            DocumentVersion.document_id == document.id,
            DocumentVersion.is_current == True,
        )
    )
    version = ver_result.scalar_one_or_none()
    if not version:
        raise NotFoundException("Document version not found")

    # Get classification
    cls_result = await db.execute(
        select(DocumentClassification).where(
            DocumentClassification.document_version_id == version.id
        )
    )
    classification = cls_result.scalar_one_or_none()

    # Get structured extraction
    ext_result = await db.execute(
        select(StructuredExtraction).where(
            StructuredExtraction.document_version_id == version.id
        )
    )
    extraction = ext_result.scalar_one_or_none()

    # Get raw content summary
    content_result = await db.execute(
        select(DocumentContent).where(
            DocumentContent.document_version_id == version.id
        )
    )
    content = content_result.scalar_one_or_none()

    return {
        "document_id": document_id,
        "title": document.title,
        "status": document.status.value,
        "classification": {
            "predicted_type": classification.predicted_type,
            "confidence_score": classification.confidence_score,
            "model_used": classification.model_used,
        } if classification else None,
        "extraction": {
            "schema_type": extraction.schema_type,
            "extracted_data": extraction.extracted_data,
            "extraction_confidence": extraction.extraction_confidence,
            "model_used": extraction.model_used,
        } if extraction else None,
        "content_summary": {
            "page_count": content.page_count,
            "extraction_method": content.extraction_method,
            "text_length": len(content.extracted_text) if content else 0,
            "is_scanned": content.is_scanned_document if content else False,
        } if content else None,
    }


# ── Processing Status ─────────────────────────────────────────────────────────
@router.get(
    "/{document_id}/status",
    summary="Get processing job status for a document",
)
async def get_processing_status(
    document_id: str,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    document = await db.get(Document, uuid.UUID(document_id))
    if not document or document.is_deleted:
        raise NotFoundException("Document not found")
    if document.user_id != current_user.id:
        raise UnauthorizedException("You don't have access to this document")

    # Get current version
    ver_result = await db.execute(
        select(DocumentVersion).where(
            DocumentVersion.document_id == document.id,
            DocumentVersion.is_current == True,
        )
    )
    version = ver_result.scalar_one_or_none()

    if not version:
        return {"status": "unknown", "jobs": []}

    # Get all jobs for this version
    jobs_result = await db.execute(
        select(ProcessingJob)
        .where(ProcessingJob.document_version_id == version.id)
        .order_by(ProcessingJob.created_at.desc())
    )
    jobs = jobs_result.scalars().all()

    return {
        "document_id": document_id,
        "document_status": document.status.value,
        "jobs": [
            {
                "id": str(job.id),
                "status": job.status.value,
                "step": job.step.value if job.step else None,
                "error": job.error_message,
                "duration_ms": job.processing_duration_ms,
                "started_at": str(job.started_at) if job.started_at else None,
                "completed_at": str(job.completed_at) if job.completed_at else None,
            }
            for job in jobs
        ],
    }