# AURELIA

> Retrieval-Oriented Document Intelligence Platform

AURELIA is a full-stack AI-powered document intelligence system built for semantic retrieval, structured extraction, citation-aware conversational RAG, and operational transparency.

The platform transforms unstructured business documents into searchable, explainable, retrieval-ready intelligence workflows.

Instead of treating AI as a black-box chatbot, AURELIA focuses on:

* grounded retrieval
* explainable AI outputs
* semantic transparency
* evidence-first interaction
* operational lineage
* citation-aware reasoning

---

# Core Features

## Document Processing Pipeline

Upload documents and process them through an asynchronous AI ingestion pipeline:

Upload
→ Extraction
→ OCR
→ Classification
→ Structured AI Extraction
→ Chunking
→ Embedding Generation
→ Semantic Indexing

Supported document workflows include:

* invoices
* contracts
* resumes
* purchase orders
* general business documents

---

# Semantic Retrieval Workspace

Cross-document retrieval system with:

* semantic vector search
* keyword search
* grouped retrieval results
* evidence inspection
* retrieval score visibility
* contextual AI handoff

The retrieval system is designed around inspectable evidence rather than opaque AI output.

---

# Conversational RAG

Grounded conversational AI over uploaded documents.

Features include:

* citation-aware responses
* semantic chunk retrieval
* persistent chat sessions
* contextual retrieval
* evidence-linked citations
* retrieval transparency

All responses are grounded using retrieved document context.

---

# Structured Extraction

AI-generated structured outputs from unstructured documents.

Examples:

```json
{
  "invoice_number": "INV-209",
  "vendor": "XYZ Ltd",
  "amount": 12000
}
```

Structured outputs are:

* schema-oriented
* explainable
* exportable
* retrieval-ready

---

# Citation System

Every retrieval response includes source references:

* page references
* chunk references
* retrieval provenance
* evidence lineage

Citations integrate directly into the intelligence workspace for explainability and verification.

---

# Export System

Export structured intelligence into:

* JSON
* CSV
* XLSX

Supports downstream operational workflows and analytics pipelines.

---

# Audit & Operational Visibility

Enterprise-style operational tracking system:

* upload history
* processing lineage
* AI pipeline events
* export tracking
* retrieval history
* audit logs

Designed for operational transparency rather than dashboard vanity metrics.

---

# System Architecture

```text
Frontend (React)
        ↓
FastAPI Backend
        ↓
Async Processing Pipeline
        ↓
AI Extraction Layer
        ↓
PostgreSQL + ChromaDB
        ↓
Semantic Retrieval + RAG
```

---

# Tech Stack

## Frontend

* React 18
* Vite
* Tailwind CSS v4
* TanStack Query v5
* Zustand
* Framer Motion
* React Router v6

---

## Backend

* FastAPI
* PostgreSQL
* SQLAlchemy
* Alembic
* JWT Authentication
* BackgroundTasks

---

## AI & Retrieval

* Gemini API
* ChromaDB
* LangChain
* Semantic Embeddings
* Citation-aware RAG

---

## Document Processing

* pdfplumber
* OCR pipeline
* AI classification
* structured extraction
* semantic chunking

---

# Frontend Architecture

```text
src/
├── pages/
├── components/
│   ├── chat/
│   ├── search/
│   ├── documents/
│   └── layout/
├── hooks/
├── store/
└── lib/
```

The frontend evolved into a retrieval-oriented intelligence workspace centered around:

* semantic retrieval
* grounded evidence
* explainable AI interaction
* operational transparency

---

# Backend Capabilities

Current backend features:

* authentication
* uploads
* async processing
* AI extraction
* semantic embeddings
* vector retrieval
* semantic search
* grounded RAG chat
* export systems
* audit logging
* citation-aware responses
* chat persistence

---

# API Surface

## Auth

```http
POST /auth/register
POST /auth/login
```

## Documents

```http
GET    /documents
POST   /documents/upload
DELETE /documents/:id
GET    /documents/:id
```

## Search

```http
POST /search/semantic
POST /search/keyword
```

## Chat

```http
POST /chat/:document_id
GET  /chat/:document_id/sessions
GET  /chat/sessions/:session_id
```

## Export

```http
GET /export/:document_id/json
GET /export/:document_id/csv
GET /export/:document_id/xlsx
```

## Audit

```http
GET /audit/logs
```

---

# Design Philosophy

AURELIA intentionally avoids:

* “AI magic” UI gimmicks
* opaque chatbot-only workflows
* dashboard card overload
* hidden retrieval systems

Instead, the platform emphasizes:

* inspectable evidence
* retrieval transparency
* grounded AI outputs
* operational lineage
* semantic explainability

---

# Current Status

AURELIA has evolved from:

```text
AI document parser
```

into:

```text
retrieval-oriented document intelligence platform
```

with production-style architecture for:

* semantic retrieval
* conversational RAG
* explainable AI
* structured extraction
* operational visibility

---

# Future Improvements

Planned upgrades include:

* MinIO object storage
* exact page-aware citation mapping
* background worker queues
* analytics layer
* advanced retrieval metadata
* hybrid reranking
* multi-document conversational context

---

# Local Development

## Backend

```bash
cd backend

pip install -r requirements.txt

uvicorn app.main:app --reload
```

---

## Frontend

```bash
cd frontend

npm install

npm run dev
```

---

# Environment Variables

Example backend `.env`:

```env
DATABASE_URL=
JWT_SECRET_KEY=
GEMINI_API_KEY=
CHROMA_DB_PATH=
```

---

# Final Note

AURELIA was built as a retrieval-oriented intelligence system rather than a generic AI wrapper.

Because the world already contains enough:

> “I connected ChatGPT to a button and called it innovation.”

This project focuses on building inspectable, grounded, operational AI systems that behave more like real software infrastructure than demo-ware.
