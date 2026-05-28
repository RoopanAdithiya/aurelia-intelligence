"""
Document processing pipeline.
Runs as a FastAPI background task after upload.
"""
import uuid
import traceback
from sqlalchemy.ext.asyncio import AsyncSession

from app.db.database import AsyncSessionLocal
from app.models.document import Document, DocumentVersion, DocumentStatus
from app.models.document_content import DocumentContent
from app.models.structured_extraction import DocumentClassification, StructuredExtraction
from app.models.processing_job import ProcessingJob, ProcessingStatus, ProcessingStep
from app.services.extractor import extract_text
from app.services.classifier import classify_document
from app.services.ai_extractor import extract_structured_data
from app.services.chunking_service import chunk_and_store
from app.services.embeddings import embed_text
from app.db.vector_store import upsert_chunks


# ── Helper: create and start a step job ───────────────────────────────────────

async def _start_step(db, version_id: str, step: ProcessingStep) -> ProcessingJob:
    job = ProcessingJob(
        document_version_id=uuid.UUID(version_id),
        status=ProcessingStatus.PROCESSING,
    )
    job.mark_started(step)
    db.add(job)
    await db.flush()
    return job


async def _complete_step(db, job: ProcessingJob):
    job.mark_completed()
    await db.flush()


async def _fail_step(db, job: ProcessingJob, error: str):
    job.mark_failed(error)
    await db.flush()


# ── Pipeline ──────────────────────────────────────────────────────────────────

async def run_document_pipeline(
    document_id: str,
    version_id: str,
    job_id: str,
    file_path: str,
    mime_type: str,
):
    async with AsyncSessionLocal() as db:
        try:
            # mark the original upload job as completed
            upload_job = await db.get(ProcessingJob, uuid.UUID(job_id))
            document   = await db.get(Document, uuid.UUID(document_id))
            version    = await db.get(DocumentVersion, uuid.UUID(version_id))

            if not upload_job or not document or not version:
                print(f"❌ Pipeline: records not found for {document_id}")
                return

            # mark upload job as the UPLOAD step
            upload_job.mark_started(ProcessingStep.UPLOAD)
            upload_job.mark_completed()
            document.status = DocumentStatus.PROCESSING
            await db.flush()

            # ── Step 1: Text Extraction ───────────────────────────────────────
            print(f"📄 [{document_id}] Step 1: Extracting text...")
            step_job = await _start_step(db, version_id, ProcessingStep.EXTRACTION)

            extraction_result = extract_text(file_path, mime_type)

            content = DocumentContent(
                document_version_id=uuid.UUID(version_id),
                extracted_text=extraction_result["extracted_text"],
                page_count=extraction_result.get("page_count"),
                extraction_method=extraction_result.get("extraction_method"),
                is_scanned_document=extraction_result.get("is_scanned_document", False),
            )
            db.add(content)
            await _complete_step(db, step_job)
            print(f"✅ [{document_id}] Text extracted: {len(extraction_result['extracted_text'])} chars")

            # ── Step 2: Classification ────────────────────────────────────────
            print(f"🔍 [{document_id}] Step 2: Classifying document...")
            step_job = await _start_step(db, version_id, ProcessingStep.CLASSIFICATION)

            classification_result = classify_document(extraction_result["extracted_text"])

            classification = DocumentClassification(
                document_version_id=uuid.UUID(version_id),
                predicted_type=classification_result["predicted_type"],
                confidence_score=classification_result.get("confidence_score"),
                model_used=classification_result.get("model_used"),
            )
            db.add(classification)
            predicted_type = classification_result["predicted_type"]
            await _complete_step(db, step_job)
            print(f"✅ [{document_id}] Classified as: {predicted_type}")

            # ── Step 3: Structured Extraction ─────────────────────────────────
            print(f"🤖 [{document_id}] Step 3: Extracting structured fields...")
            step_job = await _start_step(db, version_id, ProcessingStep.AI_EXTRACTION)

            extraction_data = extract_structured_data(
                text=extraction_result["extracted_text"],
                doc_type=predicted_type,
            )

            structured = StructuredExtraction(
                document_version_id=uuid.UUID(version_id),
                schema_type=extraction_data["schema_type"],
                extracted_data=extraction_data["extracted_data"],
                model_used=extraction_data.get("model_used"),
                extraction_confidence=extraction_data.get("extraction_confidence"),
            )
            db.add(structured)
            await _complete_step(db, step_job)
            print(f"✅ [{document_id}] Structured extraction complete")

            # ── Step 4: Chunking ──────────────────────────────────────────────
            print(f"✂️  [{document_id}] Step 4: Chunking text...")
            step_job = await _start_step(db, version_id, ProcessingStep.EMBEDDING)

            chunks = await chunk_and_store(
                db=db,
                document_version_id=version_id,
                extracted_text=extraction_result["extracted_text"],
                page_count=extraction_result.get("page_count"),
            )
            print(f"✅ [{document_id}] {len(chunks)} chunks stored")

            # ── Step 5: Embedding + Vector Storage ────────────────────────────
            print(f"🔢 [{document_id}] Step 5: Generating embeddings...")

            chunk_ids      = []
            embeddings     = []
            documents_list = []
            metadatas      = []

            for chunk in chunks:
                try:
                    vector = embed_text(chunk.content)
                    chunk_ids.append(str(chunk.id))
                    embeddings.append(vector)
                    documents_list.append(chunk.content)
                    metadatas.append({
                        "document_id":         document_id,
                        "document_version_id": version_id,
                        "chunk_index":         chunk.chunk_index,
                        "page_number":         chunk.page_number or 0,
                        "document_type":       predicted_type,
                    })
                    chunk.embedding_status = "embedded"
                    chunk.embedding_id     = str(chunk.id)
                except Exception as e:
                    print(f"⚠️  Embedding failed for chunk {chunk.chunk_index}: {e}")
                    chunk.embedding_status = "failed"

            if chunk_ids:
                upsert_chunks(chunk_ids, embeddings, documents_list, metadatas)
                print(f"✅ [{document_id}] {len(chunk_ids)} embeddings stored in ChromaDB")

            await _complete_step(db, step_job)

            # ── Finalize ──────────────────────────────────────────────────────
            document.status = DocumentStatus.PROCESSED
            await db.commit()
            print(f"🎉 [{document_id}] Pipeline complete!")

        except Exception as e:
            await db.rollback()
            print(f"❌ [{document_id}] Pipeline failed: {str(e)}")
            traceback.print_exc()

            try:
                async with AsyncSessionLocal() as error_db:
                    doc = await error_db.get(Document, uuid.UUID(document_id))
                    if doc:
                        doc.status = DocumentStatus.FAILED
                    await error_db.commit()
            except Exception as inner_e:
                print(f"❌ Failed to update error status: {inner_e}")