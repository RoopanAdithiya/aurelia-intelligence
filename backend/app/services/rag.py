"""
RAG pipeline — retrieves relevant chunks and generates
citation-aware answers using Gemini.
"""
from google import genai
from google.genai.errors import ServerError

from app.core.config import settings
from app.services.embeddings import embed_query
from app.db.vector_store import similarity_search

_client = genai.Client(api_key=settings.GEMINI_API_KEY)


SYSTEM_PROMPT = """You are a document assistant.
Answer ONLY using the provided context chunks.
If the answer is not present in the context, respond with exactly:
"I could not find this in the document."
Be concise and precise."""


def _build_prompt(context_chunks: list[dict], question: str) -> str:
    context_parts = []
    for chunk in context_chunks:
        meta  = chunk["metadata"]
        label = f"[Chunk {meta.get('chunk_index', '?')} | Page {meta.get('page_number', '?')}]"
        context_parts.append(f"{label}\n{chunk['content']}")

    context_text = "\n\n---\n\n".join(context_parts)

    return f"""{SYSTEM_PROMPT}

Context:
{context_text}

Question: {question}

Answer:"""


def ask_document(
    question:    str,
    document_id: str | None = None,
    n_chunks:    int = 5,
) -> dict:
    """
    Full RAG flow:
    1. Embed the question
    2. Retrieve top-n chunks from ChromaDB
    3. Build grounded prompt
    4. Call Gemini
    5. Return answer + citations

    Returns:
        {
            "answer": str,
            "citations": [{"chunk_index": int, "page_number": int, "document_version_id": str}]
        }
    """
    # 1. Embed query
    query_vector = embed_query(question)

    # 2. Retrieve — optionally filter by document
    filter_meta = {"document_id": document_id} if document_id else None
    chunks      = similarity_search(query_vector, n_results=n_chunks, filter_metadata=filter_meta)

    if not chunks:
        return {
            "answer":    "I could not find this in the document.",
            "citations": [],
        }

    # 3. Build prompt
    prompt = _build_prompt(chunks, question)

    # 4. Call Gemini
    try:
        response = _client.models.generate_content(
            model    = settings.GEMINI_MODEL,
            contents = prompt,
        )
        answer = response.text.strip()
    except ServerError:
        return {
            "answer":    "The AI service is temporarily unavailable. Please try again in a moment.",
            "citations": [],
        }

    # 5. Build citations from chunk metadata
    citations = []
    for chunk in chunks:
        meta = chunk["metadata"]
        citations.append({
            "chunk_index":         meta.get("chunk_index"),
            "page_number":         meta.get("page_number"),
            "document_version_id": meta.get("document_version_id"),
        })

    return {
        "answer":    answer,
        "citations": citations,
    }