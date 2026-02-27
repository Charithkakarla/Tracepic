"""
Chat API Route — handles user queries with RAG-augmented AI responses.
"""

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field
from sqlalchemy.ext.asyncio import AsyncSession

from app.dependencies import get_db
from app.core.chat.grok_client import call_grok
from app.core.chat.rag_service import build_rag_prompt
from app.utils.logger import logger

router = APIRouter()


class ChatRequest(BaseModel):
    query: str = Field(..., min_length=1, max_length=2000, description="User question")
    session_id: str = Field(default="", description="Session ID for RAG context")


class ChatResponse(BaseModel):
    answer: str
    has_context: bool = False


@router.post("", response_model=ChatResponse)
async def chat(req: ChatRequest, db: AsyncSession = Depends(get_db)):
    """
    POST /api/chat

    Accepts a user query, retrieves session data for RAG context,
    sends structured prompt to Groq, and returns the AI response.
    """
    try:
        # Build system prompt — always try to load session context
        if req.session_id:
            system_prompt, has_context = await build_rag_prompt(req.session_id, db)
        else:
            system_prompt = (
                "You are Tracepic AI Assistant, a knowledgeable and helpful AI. "
                "You have expertise in geospatial intelligence, OSINT, image forensics, "
                "EXIF metadata, and general knowledge. "
                "Answer ANY question the user asks — general knowledge, coding, science, "
                "history, geospatial analysis, or anything else. "
                "Be concise, accurate, and helpful. "
                "No image session is currently loaded, but you can still help with everything."
            )
            has_context = False

        # Call Groq API
        answer = await call_grok(system_prompt, req.query)

        return ChatResponse(answer=answer, has_context=has_context)

    except Exception as e:
        logger.error(f"Chat endpoint error: {e}")
        raise HTTPException(status_code=500, detail="Failed to process chat request")
