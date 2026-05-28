"""
Document classifier — uses Gemini to determine document type.
Returns: invoice | contract | purchase_order | report | other
"""
import google.generativeai as genai
import json
import re
from app.core.config import settings

genai.configure(api_key=settings.GEMINI_API_KEY)

SUPPORTED_TYPES = ["invoice", "contract", "purchase_order", "financial_report", "other"]

CLASSIFICATION_PROMPT = """
You are a document classification expert.

Analyze the following document text and classify it into ONE of these types:
- invoice: A bill for goods or services with amounts, vendor, due date
- contract: A legal agreement between parties with terms and obligations
- purchase_order: An order to purchase goods/services with quantities
- financial_report: Financial statements, balance sheets, income statements
- other: Any document that doesn't fit the above categories

Respond ONLY with a valid JSON object in this exact format:
{{
  "predicted_type": "<type>",
  "confidence_score": <float between 0.0 and 1.0>,
  "reasoning": "<one sentence explanation>"
}}

Document text (first 3000 characters):
{text}
"""


def classify_document(text: str) -> dict:
    """
    Classify document type using Gemini.
    Returns classification result dict.
    """
    model = genai.GenerativeModel(settings.GEMINI_MODEL)

    # Use first 3000 chars — enough for classification, saves tokens
    truncated_text = text[:3000]
    prompt = CLASSIFICATION_PROMPT.format(text=truncated_text)

    try:
        response = model.generate_content(prompt)
        raw = response.text.strip()

        # Strip markdown code fences if Gemini wraps in ```json
        raw = re.sub(r"```json|```", "", raw).strip()

        result = json.loads(raw)

        # Validate type is one we support
        if result.get("predicted_type") not in SUPPORTED_TYPES:
            result["predicted_type"] = "other"

        result["model_used"] = settings.GEMINI_MODEL
        return result

    except (json.JSONDecodeError, Exception) as e:
        # Graceful fallback — don't crash the pipeline
        return {
            "predicted_type": "other",
            "confidence_score": 0.0,
            "reasoning": f"Classification failed: {str(e)}",
            "model_used": settings.GEMINI_MODEL,
        }