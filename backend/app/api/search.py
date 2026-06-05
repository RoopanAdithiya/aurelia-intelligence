"""
Semantic search endpoint.
POST /search/semantic  — embed query, hit ChromaDB, return ranked chunks.
No LLM involved. Pure retrieval so you can verify quality independently.
"""
from fastapi import APIRouter, Depends, Query
from pydantic import BaseModel, Field
from sqlalchemy.ext.asyncio import AsyncSession
from app.models.document import Document, DocumentVersion
from sqlalchemy import select

from app.core.dependencies import get_db, get_current_user
from app.models.user import User
from app.services.embeddings import embed_query
from app.db.vector_store import similarity_search
from app.models.document_chunk import DocumentChunk as DocumentChunkModel
from sqlalchemy import or_

router = APIRouter()


# ── Request / Response schemas ─────────────────────────────────────────────────

class SemanticSearchRequest(BaseModel):
    query:       str       = Field(..., min_length=1, max_length=1000)
    document_id: str | None = Field(None, description="Scope search to one document")
    n_results:   int       = Field(5, ge=1, le=20)


class ChunkResult(BaseModel):
    chunk_id:             str
    content:              str
    chunk_index:          int | None
    page_number:          int | None
    document_id:          str | None
    document_title:       str | None
    document_version_id:  str | None
    similarity_score:     float        # 1 - cosine_distance, higher = more relevant


class SemanticSearchResponse(BaseModel):
    query:   str
    results: list[ChunkResult]
    total:   int


# ── Endpoint ───────────────────────────────────────────────────────────────────

@router.post("/semantic", response_model=SemanticSearchResponse)
async def semantic_search(
    body:         SemanticSearchRequest,
    current_user: User = Depends(get_current_user),
    db:           AsyncSession = Depends(get_db),
):
    """
    Embed the query with RETRIEVAL_QUERY task type, search ChromaDB,
    return ranked chunks with similarity scores.

    similarity_score = 1 - cosine_distance
    Score of 1.0 = identical, 0.0 = orthogonal, negative = opposite.
    """
    # 1. Embed the query (RETRIEVAL_QUERY task type — asymmetric retrieval)
    query_vector = embed_query(body.query)

    # 2. Build optional metadata filter
    filter_meta = {"document_id": body.document_id} if body.document_id else None

    # 3. Retrieve from ChromaDB
    raw_results = similarity_search(
        query_embedding  = query_vector,
        n_results        = body.n_results,
        filter_metadata  = filter_meta,
    )

    # Collect unique document_ids from results
    doc_ids = list({r["metadata"].get("document_id") for r in raw_results if r["metadata"].get("document_id")})
    
    # Fetch titles
    title_map = {}
    if doc_ids:
        from uuid import UUID
        docs_result = await db.execute(
            select(Document).where(Document.id.in_([UUID(d) for d in doc_ids]))
        )
        for doc in docs_result.scalars().all():
            title_map[str(doc.id)] = doc.title

    # Shape results
    results = []
    for r in raw_results:
        meta = r["metadata"]
        did = meta.get("document_id")
        results.append(ChunkResult(
            chunk_id             = r["id"],
            content              = r["content"],
            chunk_index          = meta.get("chunk_index"),
            page_number          = meta.get("page_number"),
            document_id          = did,
            document_title       = title_map.get(did),    # ← ADD
            document_version_id  = meta.get("document_version_id"),
            similarity_score     = round(1 - r["distance"], 4),
        ))

    return SemanticSearchResponse(
        query   = body.query,
        results = results,
        total   = len(results),
    )


class KeywordSearchRequest(BaseModel):
    query:       str       = Field(..., min_length=1, max_length=1000)
    document_id: str | None = None
    limit:       int       = Field(20, ge=1, le=50)

@router.post("/keyword")
async def keyword_search(
    body:         KeywordSearchRequest,
    current_user: User        = Depends(get_current_user),
    db:           AsyncSession = Depends(get_db),
):
    from uuid import UUID

    # Get user's documents
    docs_result = await db.execute(
        select(Document).where(
            Document.user_id   == current_user.id,
            Document.is_deleted == False,
        )
    )
    user_docs = {str(doc.id): doc.title for doc in docs_result.scalars().all()}
    if not user_docs:
        return {"query": body.query, "results": [], "total": 0}

    # Get current versions
    ver_result = await db.execute(
        select(DocumentVersion).where(
            DocumentVersion.document_id.in_([UUID(d) for d in user_docs]),
            DocumentVersion.is_current  == True,
            DocumentVersion.is_deleted  == False,
        )
    )
    version_map = {str(v.document_id): str(v.id) for v in ver_result.scalars().all()}

    if body.document_id:
        version_ids = [UUID(version_map[body.document_id])] if body.document_id in version_map else []
    else:
        version_ids = [UUID(v) for v in version_map.values()]

    if not version_ids:
        return {"query": body.query, "results": [], "total": 0}

    # Keyword search on chunk content
    chunks_result = await db.execute(
        select(DocumentChunkModel).where(
            DocumentChunkModel.document_version_id.in_(version_ids),
            DocumentChunkModel.content.ilike(f"%{body.query}%"),
        ).limit(body.limit)
    )
    chunks = chunks_result.scalars().all()

    ver_to_doc = {v: k for k, v in version_map.items()}
    results = []
    for chunk in chunks:
        doc_id = ver_to_doc.get(str(chunk.document_version_id))
        results.append(ChunkResult(
            chunk_id            = str(chunk.id),
            content             = chunk.content,
            chunk_index         = chunk.chunk_index,
            page_number         = chunk.page_number,
            document_id         = doc_id,
            document_title      = user_docs.get(doc_id),
            document_version_id = str(chunk.document_version_id),
            similarity_score    = 1.0,
        ))

    return {"query": body.query, "results": results, "total": len(results)}