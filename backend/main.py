from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from app.core.config import settings
from app.db.database import engine, Base

# ── Models ────────────────────────────────────────────────────────────────────
import app.models  # noqa: F401

# ── Routers ───────────────────────────────────────────────────────────────────
from app.api import auth, documents, extraction, search, chat, export, audit


@asynccontextmanager
async def lifespan(app: FastAPI):
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)
    print(f"✅ {settings.APP_NAME} v{settings.APP_VERSION} started")
    yield
    await engine.dispose()
    print("🛑 Database connections closed")


app = FastAPI(
    title=settings.APP_NAME,
    version=settings.APP_VERSION,
    docs_url="/docs",
    redoc_url="/redoc",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

API_PREFIX = "/api/v1"

app.include_router(auth.router,       prefix=f"{API_PREFIX}/auth",       tags=["Auth"])
app.include_router(documents.router,  prefix=f"{API_PREFIX}/documents",  tags=["Documents"])
app.include_router(extraction.router, prefix=f"{API_PREFIX}/documents",  tags=["Extraction"])  # same prefix, different routes
app.include_router(search.router,     prefix=f"{API_PREFIX}/search",     tags=["Search"])
app.include_router(chat.router,       prefix=f"{API_PREFIX}/chat",       tags=["Chat"])
app.include_router(export.router,     prefix=f"{API_PREFIX}/export",     tags=["Export"])
app.include_router(audit.router,      prefix=f"{API_PREFIX}/audit",      tags=["Audit"])


@app.get("/health", tags=["Health"])
async def health():
    return JSONResponse({"status": "ok", "version": settings.APP_VERSION})


@app.get("/", tags=["Root"])
async def root():
    return {
        "app": settings.APP_NAME,
        "version": settings.APP_VERSION,
        "docs": "/docs",
    }