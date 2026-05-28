from app.models.user import User
from app.models.document import Document, DocumentVersion
from app.models.processing_job import ProcessingJob
from app.models.document_content import DocumentContent
from app.models.structured_extraction import DocumentClassification, StructuredExtraction
from app.models.document_chunk import DocumentChunk
from app.models.chat_session import ChatSession        # add
from app.models.chat_message import ChatMessage        # add
from app.models.chat_session import ChatSession
from app.models.chat_message import ChatMessage, ChatRole
from app.models.audit_log import AuditLog   # add this line