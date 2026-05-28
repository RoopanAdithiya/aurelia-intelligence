"""
Text extraction service.
Handles PDF, DOCX, TXT files.
Returns clean text + metadata.
"""
import pdfplumber
import io
from pathlib import Path


def extract_from_pdf(file_path: str) -> dict:
    """
    Extract text from PDF using pdfplumber.
    Returns extracted text, page count, and per-page text.
    """
    pages_text = []

    with pdfplumber.open(file_path) as pdf:
        page_count = len(pdf.pages)

        for i, page in enumerate(pdf.pages):
            text = page.extract_text()
            if text:
                pages_text.append({
                    "page": i + 1,
                    "text": text.strip()
                })

    full_text = "\n\n".join(
        f"[Page {p['page']}]\n{p['text']}"
        for p in pages_text
    )

    return {
        "extracted_text": full_text,
        "page_count": page_count,
        "extraction_method": "pdfplumber",
        "is_scanned_document": False,
        "pages": pages_text,
    }


def extract_from_txt(file_path: str) -> dict:
    """Extract text from plain text file."""
    with open(file_path, "r", encoding="utf-8", errors="ignore") as f:
        text = f.read()

    return {
        "extracted_text": text,
        "page_count": 1,
        "extraction_method": "plaintext",
        "is_scanned_document": False,
        "pages": [{"page": 1, "text": text}],
    }


def extract_from_docx(file_path: str) -> dict:
    """Extract text from DOCX file."""
    from docx import Document
    doc = Document(file_path)
    paragraphs = [p.text for p in doc.paragraphs if p.text.strip()]
    full_text = "\n".join(paragraphs)

    return {
        "extracted_text": full_text,
        "page_count": None,   # DOCX doesn't expose page count easily
        "extraction_method": "python-docx",
        "is_scanned_document": False,
        "pages": [{"page": 1, "text": full_text}],
    }


def extract_text(file_path: str, mime_type: str) -> dict:
    """
    Route to correct extractor based on mime type.
    Main entry point for extraction service.
    """
    if mime_type == "application/pdf":
        return extract_from_pdf(file_path)

    elif mime_type == "text/plain":
        return extract_from_txt(file_path)

    elif mime_type == "application/vnd.openxmlformats-officedocument.wordprocessingml.document":
        return extract_from_docx(file_path)

    else:
        raise ValueError(f"Unsupported mime type for extraction: {mime_type}")