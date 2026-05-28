"""
Export endpoints.
GET /export/{document_id}/csv   — download extractions as CSV
GET /export/{document_id}/xlsx  — download extractions as XLSX
GET /export/{document_id}/json  — raw JSON (useful for frontend tables)
"""
import uuid

from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.responses import StreamingResponse, JSONResponse
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
# Add to imports
from app.services.audit import log_action

from app.core.dependencies import get_db, get_current_user
from app.models.user import User
from app.models.document import Document
from app.services.export import get_extractions_for_document, to_csv_bytes, to_xlsx_bytes

router = APIRouter()


async def _verify_document_ownership(
    document_id: str,
    user: User,
    db: AsyncSession,
) -> Document:
    result = await db.execute(
        select(Document).where(
            Document.id         == uuid.UUID(document_id),
            Document.user_id    == user.id,
            Document.is_deleted == False,
        )
    )
    doc = result.scalar_one_or_none()
    if not doc:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Document not found.",
        )
    return doc


@router.get("/{document_id}/csv")
async def export_csv(
    document_id:  str,
    current_user: User         = Depends(get_current_user),
    db:           AsyncSession = Depends(get_db),
):
    doc = await _verify_document_ownership(document_id, current_user, db)

    rows = await get_extractions_for_document(document_id, db)
    csv_bytes = to_csv_bytes(rows)

    filename = f"{doc.title.replace(' ', '_')}_extractions.csv"

    await log_action(
        db          = db,
        user_id     = str(current_user.id),
        action      = "export_csv",
        entity_type = "document",
        entity_id   = document_id,
        metadata    = {"rows": len(rows)},
    )

    return StreamingResponse(
        iter([csv_bytes]),
        media_type="text/csv",
        headers={"Content-Disposition": f"attachment; filename={filename}"},
    )


@router.get("/{document_id}/xlsx")
async def export_xlsx(
    document_id:  str,
    current_user: User         = Depends(get_current_user),
    db:           AsyncSession = Depends(get_db),
):
    doc = await _verify_document_ownership(document_id, current_user, db)

    rows = await get_extractions_for_document(document_id, db)
    xlsx_bytes = to_xlsx_bytes(rows)

    filename = f"{doc.title.replace(' ', '_')}_extractions.xlsx"

    await log_action(
        db          = db,
        user_id     = str(current_user.id),
        action      = "export_xlsx",
        entity_type = "document",
        entity_id   = document_id,
        metadata    = {"rows": len(rows)},
    )

    return StreamingResponse(
        iter([xlsx_bytes]),
        media_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        headers={"Content-Disposition": f"attachment; filename={filename}"},
    )


@router.get("/{document_id}/json")
async def export_json(
    document_id:  str,
    current_user: User         = Depends(get_current_user),
    db:           AsyncSession = Depends(get_db),
):
    await _verify_document_ownership(document_id, current_user, db)
    rows = await get_extractions_for_document(document_id, db)

    await log_action(
        db          = db,
        user_id     = str(current_user.id),
        action      = "export_json",
        entity_type = "document",
        entity_id   = document_id,
        metadata    = {"rows": len(rows)},
    )

    return JSONResponse(content={
        "document_id": document_id,
        "total_rows":  len(rows),
        "data":        rows,
    })