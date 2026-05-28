"""
Structured extraction service.
Uses Gemini to extract specific fields based on document type.
Each document type has its own Pydantic schema and prompt.
"""
import google.generativeai as genai
import json
import re
from typing import Optional
from pydantic import BaseModel
from app.core.config import settings

genai.configure(api_key=settings.GEMINI_API_KEY)


# ── Pydantic Schemas per Document Type ───────────────────────────────────────

class LineItem(BaseModel):
    description: Optional[str] = None
    quantity: Optional[float] = None
    unit_price: Optional[float] = None
    total: Optional[float] = None


class InvoiceExtraction(BaseModel):
    invoice_number: Optional[str] = None
    vendor_name: Optional[str] = None
    vendor_address: Optional[str] = None
    client_name: Optional[str] = None
    invoice_date: Optional[str] = None
    due_date: Optional[str] = None
    line_items: Optional[list[LineItem]] = []
    subtotal: Optional[float] = None
    tax: Optional[float] = None
    total_amount: Optional[float] = None
    currency: Optional[str] = None
    payment_terms: Optional[str] = None


class ContractExtraction(BaseModel):
    parties: Optional[list[str]] = []
    effective_date: Optional[str] = None
    expiry_date: Optional[str] = None
    contract_value: Optional[float] = None
    governing_law: Optional[str] = None
    key_obligations: Optional[list[str]] = []
    payment_terms: Optional[str] = None
    termination_clause: Optional[str] = None


class PurchaseOrderExtraction(BaseModel):
    po_number: Optional[str] = None
    buyer_name: Optional[str] = None
    vendor_name: Optional[str] = None
    order_date: Optional[str] = None
    delivery_date: Optional[str] = None
    line_items: Optional[list[LineItem]] = []
    total_amount: Optional[float] = None
    currency: Optional[str] = None
    shipping_address: Optional[str] = None


class FinancialReportExtraction(BaseModel):
    company_name: Optional[str] = None
    report_period: Optional[str] = None
    total_revenue: Optional[float] = None
    total_expenses: Optional[float] = None
    net_profit: Optional[float] = None
    currency: Optional[str] = None
    key_metrics: Optional[dict] = {}


# ── Schema Registry ───────────────────────────────────────────────────────────

SCHEMA_REGISTRY = {
    "invoice": InvoiceExtraction,
    "contract": ContractExtraction,
    "purchase_order": PurchaseOrderExtraction,
    "financial_report": FinancialReportExtraction,
}

EXTRACTION_PROMPT = """
You are an expert document data extractor.

Extract structured information from the following {doc_type} document.

Return ONLY a valid JSON object matching this schema:
{schema}

Rules:
- Use null for any field you cannot find
- Dates should be in YYYY-MM-DD format if possible
- Amounts should be numbers (not strings)
- Be precise — only extract what is explicitly in the document

Document text:
{text}
"""


def extract_structured_data(text: str, doc_type: str) -> dict:
    """
    Extract structured fields from document text using Gemini.
    Returns extracted data dict + confidence score.
    """
    schema_class = SCHEMA_REGISTRY.get(doc_type)

    # If no schema for this type, return empty
    if not schema_class:
        return {
            "extracted_data": {},
            "schema_type": doc_type,
            "extraction_confidence": 0.0,
            "model_used": settings.GEMINI_MODEL,
        }

    # Build schema description for the prompt
    schema_json = json.dumps(schema_class.model_json_schema(), indent=2)

    model = genai.GenerativeModel(settings.GEMINI_MODEL)
    prompt = EXTRACTION_PROMPT.format(
        doc_type=doc_type,
        schema=schema_json,
        text=text[:6000],   # use more text for extraction than classification
    )

    try:
        response = model.generate_content(prompt)
        raw = response.text.strip()
        raw = re.sub(r"```json|```", "", raw).strip()

        extracted = json.loads(raw)

        # Validate against Pydantic schema
        validated = schema_class(**extracted)
        clean_data = validated.model_dump(exclude_none=True)

        return {
            "extracted_data": clean_data,
            "schema_type": doc_type,
            "extraction_confidence": 0.85,   # static for now, improve later
            "model_used": settings.GEMINI_MODEL,
        }

    except(json.JSONDecodeError, Exception) as e:
        print(f"❌ AI extraction failed for {doc_type}: {str(e)}")  # ← add this
    return {
        "extracted_data": {},
        "schema_type": doc_type,
        "extraction_confidence": 0.0,
        "model_used": settings.GEMINI_MODEL,
        "error": str(e),
    }