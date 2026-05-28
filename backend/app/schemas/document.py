from pydantic import BaseModel
from typing import Optional
from datetime import datetime


class DocumentUploadResponse(BaseModel):
    id: str
    title: str
    document_type: Optional[str]
    status: str
    version_id: str
    file_name: str
    file_size: int
    created_at: str
    message: str = "Document uploaded successfully. Processing started."

    model_config = {"from_attributes": True}


class DocumentListItem(BaseModel):
    id: str
    title: str
    document_type: Optional[str]
    status: str
    created_at: str
    file_name: Optional[str] = None
    file_size: Optional[int] = None

    model_config = {"from_attributes": True}


class DocumentDetailResponse(BaseModel):
    id: str
    title: str
    document_type: Optional[str]
    status: str
    created_at: str
    updated_at: str
    versions: list[dict] = []

    model_config = {"from_attributes": True}