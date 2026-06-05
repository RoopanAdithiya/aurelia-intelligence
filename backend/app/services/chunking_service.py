"""
Splits extracted document text into overlapping chunks
and persists them to the document_chunks table.
"""
import hashlib
import re
import uuid
from typing import Optional

from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import delete

from app.models.document_chunk import DocumentChunk


# ── Chunking config ────────────────────────────────────────────────────────────
CHUNK_SIZE    = 3000   # characters per chunk
CHUNK_OVERLAP = 300    # overlap between consecutive chunks


def _split_text(text: str, chunk_size: int = CHUNK_SIZE, overlap: int = CHUNK_OVERLAP) -> list[str]:
    """
    Simple character splitter with clean break detection.
    """
    chunks = []
    start = 0
    text_len = len(text)

    while start < text_len:
        end = min(start + chunk_size, text_len)

        # Only look for separators if we haven't hit the end of the text
        if end < text_len:
            for separator in ["\n\n", "\n", ". ", " "]:
                idx = text.rfind(separator, start, end)
                if idx > start:
                    end = idx + len(separator)
                    break

        chunk = text[start:end].strip()
        if chunk:
            chunks.append(chunk)

        # ── THE FIX ──────────────────────────────────────────────────────────
        # If this chunk successfully reached the end of the text, WE ARE DONE!
        if end >= text_len:
            break
        # ─────────────────────────────────────────────────────────────────────

        next_start = end - overlap
        if next_start <= start:
            next_start = start + 1
        start = next_start

    return chunks


def _checksum(text: str) -> str:
    return hashlib.sha256(text.encode()).hexdigest()


def _parse_pages_from_text(text: str) -> list[dict]:
    """
    Parse [Page N] markers embedded by extractor.py.
    Returns list of {page: int, text: str} with exact page numbers.
    """
    pattern = re.compile(r'\[Page (\d+)\]')
    parts = pattern.split(text)
    pages = []
    i = 1
    while i < len(parts) - 1:
        try:
            page_num = int(parts[i])
            page_text = parts[i + 1].strip()
            if page_text:
                pages.append({"page": page_num, "text": page_text})
        except (ValueError, IndexError):
            pass
        i += 2
    return pages


async def chunk_and_store(
    db: AsyncSession,
    document_version_id: str,
    extracted_text: str,
    page_count: Optional[int] = None,
) -> list[DocumentChunk]:
    """
    Chunks the extracted text and saves all chunks to DB.
    Clears existing chunks for this version first (safe for re-runs).
    Returns the list of saved DocumentChunk objects.
    """

    await db.execute(
        delete(DocumentChunk).where(
            DocumentChunk.document_version_id == uuid.UUID(document_version_id)
        )
    )

    raw_chunks = _split_text(extracted_text)

    if not raw_chunks:
        print(f"⚠️  No chunks produced for version {document_version_id}")
        return []

    chunk_objects = []

    # ── Try page-aware chunking via [Page N] markers ──────────────────────────
    pages = _parse_pages_from_text(extracted_text)

    if pages:
        # Exact page numbers — chunk per page
        idx = 0
        for page_data in pages:
            page_num = page_data["page"]
            for chunk_text in _split_text(page_data["text"]):
                chunk = DocumentChunk(
                    document_version_id = uuid.UUID(document_version_id),
                    chunk_index         = idx,
                    content             = chunk_text,
                    content_checksum    = _checksum(chunk_text),
                    page_number         = page_num,
                    embedding_status    = "pending",
                )
                db.add(chunk)
                chunk_objects.append(chunk)
                idx += 1
    else:
        # ── Fallback: estimate pages (TXT / DOCX / no markers) ───────────────
        total_chunks = len(raw_chunks)
        for idx, chunk_text in enumerate(raw_chunks):
            estimated_page = None
            if page_count and page_count > 0:
                estimated_page = int((idx / total_chunks) * page_count) + 1

            chunk = DocumentChunk(
                document_version_id = uuid.UUID(document_version_id),
                chunk_index         = idx,
                content             = chunk_text,
                content_checksum    = _checksum(chunk_text),
                page_number         = estimated_page,
                embedding_status    = "pending",
            )
            db.add(chunk)
            chunk_objects.append(chunk)

    await db.flush()

    print(f"✅ Chunked into len({chunk_objects}) chunks (version {document_version_id})")
    return chunk_objects