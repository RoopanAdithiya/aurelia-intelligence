"""
ChromaDB persistence layer.
Handles collection init, upsert, query, and deletion.
"""
import chromadb
from chromadb.config import Settings as ChromaSettings

from app.core.config import settings as app_settings

# ── Client (lazy singleton) ────────────────────────────────────────────────────
_client = None


def get_chroma_client() -> chromadb.HttpClient:
    global _client
    if _client is None:
        _client = chromadb.HttpClient(
            host     = app_settings.CHROMA_HOST,
            port     = app_settings.CHROMA_PORT,
            settings = ChromaSettings(anonymized_telemetry=False),
        )
    return _client


def get_collection():
    """Returns (or creates) the main document_chunks collection."""
    client = get_chroma_client()
    return client.get_or_create_collection(
        name     = app_settings.CHROMA_COLLECTION,
        metadata = {"hnsw:space": "cosine"},  # cosine similarity
    )


# ── Write ──────────────────────────────────────────────────────────────────────

def upsert_chunks(
    chunk_ids:    list[str],
    embeddings:   list[list[float]],
    documents:    list[str],
    metadatas:    list[dict],
) -> None:
    """
    Upserts a batch of chunk embeddings into ChromaDB.
    chunk_ids    : str(chunk.id) for each chunk
    embeddings   : parallel list of embedding vectors
    documents    : parallel list of chunk text
    metadatas    : parallel list of metadata dicts
    """
    collection = get_collection()
    collection.upsert(
        ids        = chunk_ids,
        embeddings = embeddings,
        documents  = documents,
        metadatas  = metadatas,
    )


def delete_document_chunks(document_version_id: str) -> None:
    """Removes all vectors belonging to a document version."""
    collection = get_collection()
    collection.delete(
        where={"document_version_id": document_version_id}
    )


# ── Query ──────────────────────────────────────────────────────────────────────

def similarity_search(
    query_embedding: list[float],
    n_results:       int = 5,
    filter_metadata: dict | None = None,
) -> list[dict]:
    """
    Returns top-n chunks most similar to the query embedding.
    Each result dict has: id, content, metadata, distance.
    """
    collection = get_collection()

    kwargs = {
        "query_embeddings": [query_embedding],
        "n_results":        n_results,
        "include":          ["documents", "metadatas", "distances"],
    }
    if filter_metadata:
        kwargs["where"] = filter_metadata

    results = collection.query(**kwargs)

    output = []
    ids        = results["ids"][0]
    docs       = results["documents"][0]
    metas      = results["metadatas"][0]
    distances  = results["distances"][0]

    for i in range(len(ids)):
        output.append({
            "id":       ids[i],
            "content":  docs[i],
            "metadata": metas[i],
            "distance": distances[i],
        })

    return output