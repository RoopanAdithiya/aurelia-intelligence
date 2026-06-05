from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, Form, BackgroundTasks, Depends
from fastapi import status as http_status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from typing import Optional
from uuid import UUID
from sqlalchemy.orm import Session
# Add to imports at the top
from app.services.audit import log_action
from app.db.vector_store import delete_document_chunks



from app.db.database import get_db
from app.models.user import User
from app.models.document import Document, DocumentVersion, DocumentStatus
from app.models.processing_job import ProcessingJob, ProcessingStatus
from app.schemas.document import DocumentUploadResponse, DocumentListItem
from app.core.dependencies import get_current_user
from app.core.exceptions import BadRequestException, FileTooLargeException, UnsupportedFileTypeException
from app.core.config import settings
from app.services import storage
from app.workers.document_pipeline import run_document_pipeline


# ── Detail endpoints ───────────────────────────────────────────────────────────
from app.models.document_content import DocumentContent
from app.models.processing_job import ProcessingJob
from app.models.structured_extraction import StructuredExtraction, DocumentClassification
from app.models.document_chunk import DocumentChunk
from app.core.exceptions import NotFoundException

router = APIRouter()

ALLOWED_TYPES = {
    "application/pdf",
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    "text/plain",
}
MAX_SIZE_BYTES = settings.MAX_UPLOAD_SIZE_MB * 1024 * 1024


# ── Upload ────────────────────────────────────────────────────────────────────
@router.post(
    "/upload",
    response_model=DocumentUploadResponse,
    status_code=http_status.HTTP_201_CREATED,
    summary="Upload a document",
)
async def upload_document(
    background_tasks: BackgroundTasks,
    file: UploadFile = File(...),
    title: Optional[str] = Form(None),
    document_type: Optional[str] = Form(None),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    # 1. Validate file type
    if file.content_type not in ALLOWED_TYPES:
        raise UnsupportedFileTypeException(file.content_type)

    # 2. Read and validate file size
    content = await file.read()
    if len(content) > MAX_SIZE_BYTES:
        raise FileTooLargeException(settings.MAX_UPLOAD_SIZE_MB)

    # 3. Use filename as title if not provided
    doc_title = title or file.filename

    # 4. Create Document record
    document = Document(
        user_id=current_user.id,
        title=doc_title,
        document_type=document_type,
        status=DocumentStatus.UPLOADED,
    )
    db.add(document)
    await db.flush()

    # 5. Check for duplicate file
    file_hash = storage.compute_file_hash(content)
    is_duplicate = await storage.check_duplicate(str(current_user.id), file_hash, db)
    if is_duplicate:
        raise BadRequestException("This exact file has already been uploaded.")

    # 6. Save file to storage
    await file.seek(0)
    file_meta = await storage.save_file(
        file=file,
        user_id=str(current_user.id),
        document_id=str(document.id),
        version=1,
    )

    # 7. Create DocumentVersion record
    version = DocumentVersion(
        document_id=document.id,
        version_number=1,
        is_current=True,
        **file_meta,
    )
    db.add(version)
    await db.flush()

    # 8. Create ProcessingJob record
    job = ProcessingJob(
        document_version_id=version.id,
        status=ProcessingStatus.PENDING,
    )
    db.add(job)
    await db.flush()

    # 9. Trigger real background pipeline
    background_tasks.add_task(
        run_document_pipeline,
        document_id=str(document.id),
        version_id=str(version.id),
        job_id=str(job.id),
        file_path=file_meta["file_path"],
        mime_type=file.content_type,
    )

    # 10. Audit log — document uploaded        ← ADD THIS BLOCK
    await log_action(
        db          = db,
        user_id     = str(current_user.id),
        action      = "upload",
        entity_type = "document",
        entity_id   = str(document.id),
        metadata    = {
            "title":         doc_title,
            "document_type": document_type,
            "file_name":     file_meta["file_name"],
            "file_size":     file_meta["file_size"],
            "mime_type":     file.content_type,
        },
    )  
                      
    return DocumentUploadResponse(
        id=str(document.id),
        title=document.title,
        document_type=document.document_type,
        status=document.status.value,
        version_id=str(version.id),
        file_name=version.file_name,
        file_size=version.file_size,
        created_at=str(document.created_at),
    )


# ── List Documents ─────────────────────────────────────────────────────────────
@router.get(
    "/",
    response_model=list[DocumentListItem],
    summary="List all documents for current user",
)
async def list_documents(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    result = await db.execute(
        select(Document)
        .where(Document.user_id == current_user.id, Document.is_deleted == False)
        .order_by(Document.created_at.desc())
    )
    documents = result.scalars().all()

    items = []
    for doc in documents:
        ver_result = await db.execute(
            select(DocumentVersion).where(
                DocumentVersion.document_id == doc.id,
                DocumentVersion.is_current == True,
                DocumentVersion.is_deleted == False,
            )
        )
        version = ver_result.scalar_one_or_none()
        items.append(DocumentListItem(
            id=str(doc.id),
            title=doc.title,
            document_type=doc.document_type,
            status=doc.status.value,
            created_at=str(doc.created_at),
            file_name=version.file_name if version else None,
            file_size=version.file_size if version else None,
        ))

    return items




@router.get(
    "/{document_id}",
    summary="Get document detail",
)
async def get_document(
    document_id: str,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    result = await db.execute(
        select(Document).where(
            Document.id == document_id,
            Document.user_id == current_user.id,
            Document.is_deleted == False,
        )
    )
    doc = result.scalar_one_or_none()
    if not doc:
        raise NotFoundException("Document not found")

    ver_result = await db.execute(
        select(DocumentVersion).where(
            DocumentVersion.document_id == doc.id,
            DocumentVersion.is_current == True,
            DocumentVersion.is_deleted == False,
        )
    )
    version = ver_result.scalar_one_or_none()

    return {
        "id": str(doc.id),
        "title": doc.title,
        "document_type": doc.document_type,
        "status": doc.status.value,
        "created_at": str(doc.created_at),
        "updated_at": str(doc.updated_at),
        # flat file fields from current version
        "file_name": version.file_name if version else None,
        "file_size": version.file_size if version else None,
        "mime_type": version.mime_type if version else None,
        "file_hash": version.file_hash if version else None,
        "version_number": version.version_number if version else None,
        "version_id": str(version.id) if version else None,
    }


@router.get(
    "/{document_id}/content",
    summary="Get extracted text and OCR metadata",
)
async def get_document_content(
    document_id: str,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    # verify ownership
    doc = await _get_owned_doc(document_id, current_user.id, db)
    version = await _get_current_version(doc.id, db)
    if not version:
        raise NotFoundException("No version found")

    result = await db.execute(
        select(DocumentContent).where(
            DocumentContent.document_version_id == version.id,
        )
    )
    content = result.scalar_one_or_none()
    if not content:
        raise NotFoundException("Content not extracted yet")

    return {
        "extracted_text": content.extracted_text,
        "page_count": content.page_count,
        "extraction_method": content.extraction_method,
        "is_scanned_document": content.is_scanned_document,
        "ocr_provider": content.ocr_provider,
        "ocr_confidence": content.ocr_confidence,
        "language_detected": content.language_detected,
    }


@router.get(
    "/{document_id}/classification",
    summary="Get AI classification",
)
async def get_document_classification(
    document_id: str,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    doc = await _get_owned_doc(document_id, current_user.id, db)
    version = await _get_current_version(doc.id, db)
    if not version:
        raise NotFoundException("No version found")

    result = await db.execute(
        select(DocumentClassification).where(
            DocumentClassification.document_version_id == version.id,
        )
    )
    cls = result.scalar_one_or_none()
    if not cls:
        return None  # not yet classified — frontend handles gracefully

    return {
        "predicted_type": cls.predicted_type,
        "confidence_score": cls.confidence_score,
        "model_used": cls.model_used,
    }


@router.get(
    "/{document_id}/extraction",
    summary="Get structured AI extraction",
)
async def get_document_extraction(
    document_id: str,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    doc = await _get_owned_doc(document_id, current_user.id, db)
    version = await _get_current_version(doc.id, db)
    if not version:
        raise NotFoundException("No version found")

    result = await db.execute(
        select(StructuredExtraction).where(
            StructuredExtraction.document_version_id == version.id,
        )
    )
    extraction = result.scalar_one_or_none()
    if not extraction:
        return None  # not yet extracted — frontend handles gracefully

    return {
        "schema_type": extraction.schema_type,
        "extracted_data": extraction.extracted_data,
        "source_references": extraction.source_references,
        "model_used": extraction.model_used,
        "extraction_confidence": extraction.extraction_confidence,
    }


@router.get(
    "/{document_id}/chunks",
    summary="Get document chunks with embedding status",
)
async def get_document_chunks(
    document_id: str,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    doc = await _get_owned_doc(document_id, current_user.id, db)
    version = await _get_current_version(doc.id, db)
    if not version:
        return []

    result = await db.execute(
        select(DocumentChunk).where(
            DocumentChunk.document_version_id == version.id,
        ).order_by(DocumentChunk.chunk_index)
    )
    chunks = result.scalars().all()

    return [
        {
            "id": str(c.id),
            "chunk_index": c.chunk_index,
            "content": c.content,
            "page_number": c.page_number,
            "section_title": c.section_title,
            "embedding_status": str(c.embedding_status),
            "embedding_id": c.embedding_id,
        }
        for c in chunks
    ]


@router.get(
    "/{document_id}/jobs",
    summary="Get processing pipeline history",
)
async def get_processing_jobs(
    document_id: str,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    doc = await _get_owned_doc(document_id, current_user.id, db)
    version = await _get_current_version(doc.id, db)
    if not version:
        return []

    result = await db.execute(
        select(ProcessingJob).where(
            ProcessingJob.document_version_id == version.id,
        ).order_by(ProcessingJob.created_at)
    )
    jobs = result.scalars().all()

    return [
        {
            "id": str(j.id),
            "step": j.step.value if j.step else None,
            "status": j.status.value,
            "error_message": j.error_message,
            "started_at": str(j.started_at) if j.started_at else None,
            "completed_at": str(j.completed_at) if j.completed_at else None,
            "processing_duration_ms": j.processing_duration_ms,
        }
        for j in jobs
    ]

@router.delete("/{document_id}")
async def delete_document(
    document_id: UUID,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    result = await db.execute(
        select(Document).where(
            Document.id == document_id,
            Document.user_id == current_user.id,
            Document.is_deleted == False,
        )
    )
    document = result.scalar_one_or_none()
    if not document:
        raise HTTPException(status_code=404, detail="Document not found")

    # Get version_id for ChromaDB cleanup
    ver_result = await db.execute(
        select(DocumentVersion).where(
            DocumentVersion.document_id == document_id,
            DocumentVersion.is_current == True,
        )
    )
    version = ver_result.scalar_one_or_none()

    # Soft delete document
    document.is_deleted = True
    document.deleted_at = datetime.now(timezone.utc)

    # Delete vectors from ChromaDB
    if version:
        import asyncio
        await asyncio.to_thread(delete_document_chunks, str(version.id))

    await log_action(
        db          = db,
        user_id     = str(current_user.id),
        action      = "delete",
        entity_type = "document",
        entity_id   = str(document_id),
        metadata    = {"title": document.title},
    )

    return {"message": "Document deleted successfully"}

@router.get("/{document_id}/file", summary="Serve original document file")
async def get_document_file(
    document_id: str,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    from fastapi.responses import FileResponse
    import os
    doc = await _get_owned_doc(document_id, current_user.id, db)
    version = await _get_current_version(doc.id, db)
    if not version:
        raise NotFoundException("No file found")
    if not os.path.exists(version.file_path):
        raise NotFoundException("File not found on disk")
    return FileResponse(
        path=version.file_path,
        media_type=version.mime_type,
        filename=version.file_name,
    )
# ── Private helpers ────────────────────────────────────────────────────────────

async def _get_owned_doc(document_id: str, user_id, db: AsyncSession) -> Document:
    result = await db.execute(
        select(Document).where(
            Document.id == document_id,
            Document.user_id == user_id,
            Document.is_deleted == False,
        )
    )
    doc = result.scalar_one_or_none()
    if not doc:
        raise NotFoundException("Document not found")
    return doc


async def _get_current_version(document_id, db: AsyncSession):
    result = await db.execute(
        select(DocumentVersion).where(
            DocumentVersion.document_id == document_id,
            DocumentVersion.is_current == True,
            DocumentVersion.is_deleted == False,
        )
    )
    return result.scalar_one_or_none()