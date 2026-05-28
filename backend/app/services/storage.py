"""
Storage service — local filesystem for now, MinIO-ready structure.
To swap to MinIO later: only this file changes. Nothing else.
"""
import os
import shutil
import hashlib
from pathlib import Path
from fastapi import UploadFile

# Local storage root — change this to MinIO later
STORAGE_ROOT = Path("storage/documents")
STORAGE_ROOT.mkdir(parents=True, exist_ok=True)


def compute_file_hash(content: bytes) -> str:
    """SHA-256 hash of file content — used for deduplication."""
    return hashlib.sha256(content).hexdigest()


async def save_file(
    file: UploadFile,
    user_id: str,
    document_id: str,
    version: int = 1,
) -> dict:
    """
    Save uploaded file to local storage.
    Returns file metadata dict.
    """
    content = await file.read()
    file_hash = compute_file_hash(content)
    file_size = len(content)

    # Build storage path: storage/documents/{user_id}/{document_id}/v{version}_{filename}
    user_dir = STORAGE_ROOT / user_id / document_id
    user_dir.mkdir(parents=True, exist_ok=True)

    safe_filename = f"v{version}_{file.filename}"
    file_path = user_dir / safe_filename

    with open(file_path, "wb") as f:
        f.write(content)

    return {
        "file_name": file.filename,
        "file_path": str(file_path),
        "file_size": file_size,
        "mime_type": file.content_type,
        "file_hash": file_hash,
    }


async def read_file(file_path: str) -> bytes:
    """Read file content from storage."""
    with open(file_path, "rb") as f:
        return f.read()


async def delete_file(file_path: str) -> bool:
    """Delete file from storage."""
    try:
        os.remove(file_path)
        return True
    except FileNotFoundError:
        return False


async def check_duplicate(user_id: str, file_hash: str, db) -> bool:
    from sqlalchemy import select
    from app.models.document import DocumentVersion, Document

    result = await db.execute(
        select(DocumentVersion)
        .join(Document, Document.id == DocumentVersion.document_id)
        .where(
            Document.user_id == user_id,
            DocumentVersion.file_hash == file_hash,
            DocumentVersion.is_deleted == False,
            Document.is_deleted == False,  # ← this line added
        )
    )
    return result.scalar_one_or_none() is not None