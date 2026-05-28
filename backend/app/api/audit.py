"""
Audit log endpoints.
GET /audit/logs — paginated, filterable audit trail
"""
import uuid
from datetime import datetime

from fastapi import APIRouter, Depends, Query
from pydantic import BaseModel
from sqlalchemy import select, func
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.dependencies import get_db, get_current_user
from app.models.user import User
from app.models.audit_log import AuditLog

router = APIRouter()


# ── Response schema ────────────────────────────────────────────────────────────

class AuditLogOut(BaseModel):
    id:          str
    action:      str
    entity_type: str
    entity_id:   str
    metadata:    dict | None
    created_at:  datetime


class AuditLogPage(BaseModel):
    total:    int
    page:     int
    per_page: int
    data:     list[AuditLogOut]


# ── Endpoint ───────────────────────────────────────────────────────────────────

@router.get("/logs", response_model=AuditLogPage)
async def list_audit_logs(
    # Filters
    entity_type: str | None  = Query(None, description="e.g. document, chat_session"),
    action:      str | None  = Query(None, description="e.g. upload, delete, export"),
    entity_id:   str | None  = Query(None, description="UUID of the specific entity"),
    # Pagination
    page:        int         = Query(1, ge=1),
    per_page:    int         = Query(20, ge=1, le=100),
    current_user: User       = Depends(get_current_user),
    db:          AsyncSession = Depends(get_db),
):
    """
    Returns paginated audit logs for the current user.
    Filterable by entity_type, action, and entity_id.
    Sorted newest first.
    """
    base_query = select(AuditLog).where(AuditLog.user_id == current_user.id)

    if entity_type:
        base_query = base_query.where(AuditLog.entity_type == entity_type)
    if action:
        base_query = base_query.where(AuditLog.action == action)
    if entity_id:
        base_query = base_query.where(AuditLog.entity_id == uuid.UUID(entity_id))

    # Total count
    count_result = await db.execute(
        select(func.count()).select_from(base_query.subquery())
    )
    total = count_result.scalar()

    # Paginated results
    result = await db.execute(
        base_query
        .order_by(AuditLog.created_at.desc())
        .offset((page - 1) * per_page)
        .limit(per_page)
    )
    logs = result.scalars().all()

    return AuditLogPage(
        total    = total,
        page     = page,
        per_page = per_page,
        data     = [
            AuditLogOut(
                id          = str(log.id),
                action      = log.action,
                entity_type = log.entity_type,
                entity_id   = str(log.entity_id),
                metadata    = log.log_metadata,
                created_at  = log.created_at,
            )
            for log in logs
        ],
    )