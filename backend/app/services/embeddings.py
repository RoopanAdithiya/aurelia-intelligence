"""
Generates vector embeddings using Gemini gemini-embedding-001.
"""
import requests
from app.core.config import settings

EMBEDDING_MODEL = "gemini-embedding-001"
API_URL = f"https://generativelanguage.googleapis.com/v1/models/{EMBEDDING_MODEL}:embedContent"


def _embed(text: str, task_type: str) -> list[float]:
    response = requests.post(
        url=API_URL,
        params={"key": settings.GEMINI_API_KEY},
        json={
            "model": f"models/{EMBEDDING_MODEL}",
            "content": {"parts": [{"text": text[:2048]}]},
            "taskType": task_type,
        }
    )
    response.raise_for_status()
    return response.json()["embedding"]["values"]


def embed_text(text: str) -> list[float]:
    return _embed(text, "RETRIEVAL_DOCUMENT")


def embed_query(query: str) -> list[float]:
    return _embed(query, "RETRIEVAL_QUERY")