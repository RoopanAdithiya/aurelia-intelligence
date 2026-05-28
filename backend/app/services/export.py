"""
Export service — flattens StructuredExtraction JSONB into
CSV / XLSX and returns bytes for streaming.
"""
import io
import pandas as pd

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.document import Document, DocumentVersion
from app.models.structured_extraction import StructuredExtraction


async def get_extractions_for_document(
    document_id: str,
    db: AsyncSession,
) -> list[dict]:
    """
    Fetches all StructuredExtraction rows for the latest version
    of a document. Returns a list of flat dicts ready for DataFrame.
    """
    # Get current document version
    result = await db.execute(
        select(DocumentVersion)
        .where(
            DocumentVersion.document_id == document_id,
            DocumentVersion.is_current  == True,
        )
    )
    version = result.scalar_one_or_none()
    if not version:
        return []

    # Get all extractions for that version (one row per schema_type)
    result = await db.execute(
        select(StructuredExtraction)
        .where(
            StructuredExtraction.document_version_id == version.id
        )
        .order_by(StructuredExtraction.created_at.asc())
    )
    extractions = result.scalars().all()

    rows = []
    for ext in extractions:
        # Flatten: schema_type + all extracted_data fields in one row
        row = {
            "extraction_id":        str(ext.id),
            "schema_type":          ext.schema_type,
            "extraction_confidence": ext.extraction_confidence,
            "model_used":           ext.model_used,
            "extracted_at":         ext.created_at.isoformat() if ext.created_at else None,
        }

        # Flatten JSONB — handles nested dicts one level deep
        for key, value in ext.extracted_data.items():
            if isinstance(value, dict):
                for sub_key, sub_val in value.items():
                    row[f"{key}.{sub_key}"] = sub_val
            elif isinstance(value, list):
                row[key] = ", ".join(str(v) for v in value)
            else:
                row[key] = value

        rows.append(row)

    return rows


def to_csv_bytes(rows: list[dict]) -> bytes:
    if not rows:
        return b"No extracted data found."
    df = pd.DataFrame(rows)
    buf = io.StringIO()
    df.to_csv(buf, index=False)
    return buf.getvalue().encode("utf-8")


def to_xlsx_bytes(rows: list[dict]) -> bytes:
    if not rows:
        # Return empty xlsx with a message
        buf = io.BytesIO()
        pd.DataFrame([{"message": "No extracted data found."}]).to_excel(
            buf, index=False, sheet_name="Extractions"
        )
        return buf.getvalue()

    df = pd.DataFrame(rows)
    buf = io.BytesIO()

    with pd.ExcelWriter(buf, engine="openpyxl") as writer:
        df.to_excel(writer, index=False, sheet_name="Extractions")

        # Auto-width columns
        ws = writer.sheets["Extractions"]
        for col in ws.columns:
            max_len = max(
                len(str(cell.value)) if cell.value else 0
                for cell in col
            )
            ws.column_dimensions[col[0].column_letter].width = min(max_len + 4, 60)

    return buf.getvalue()