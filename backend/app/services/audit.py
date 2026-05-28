"""
Audit logging helper.
Call log_action() anywhere you want to record a user action.
"""
from sqlalchemy.ext.asyncio import AsyncSession
from app.models.audit_log import AuditLog
import uuid


async def log_action(
    db:          AsyncSession,
    user_id:     str,
    action:      str,
    entity_type: str,
    entity_id:   str,
    metadata:    dict | None = None,
) -> None:
    """
    Writes one audit log entry. Call before db.commit() so it
    lands in the same transaction as the action itself.
    """
    entry = AuditLog(
        user_id      = uuid.UUID(user_id),
        action       = action,
        entity_type  = entity_type,
        entity_id    = uuid.UUID(entity_id),
        log_metadata = metadata,
    )
    db.add(entry)