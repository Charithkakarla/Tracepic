"""
Groq API Client — async wrapper for Groq chat completions.

All API calls go through this module so the key is never exposed to the frontend.
"""

import httpx
from app.config import settings
from app.utils.logger import logger

GROQ_API_URL = "https://api.groq.com/openai/v1/chat/completions"
GROQ_MODEL = "llama-3.3-70b-versatile"


async def call_grok(system_prompt: str, user_message: str) -> str:
    """
    Send a chat-completion request to the Groq API.

    Args:
        system_prompt: The system instruction (includes RAG context).
        user_message:  The end-user's question.

    Returns:
        The assistant's reply as a plain string.
    """
    api_key = settings.GROK_API_KEY
    if not api_key:
        logger.warning("GROK_API_KEY not set — returning fallback response")
        return (
            "I'm currently unable to connect to the AI service. "
            "Please ensure the GROK_API_KEY environment variable is configured."
        )

    headers = {
        "Authorization": f"Bearer {api_key}",
        "Content-Type": "application/json",
    }

    payload = {
        "model": GROQ_MODEL,
        "messages": [
            {"role": "system", "content": system_prompt},
            {"role": "user", "content": user_message},
        ],
        "temperature": 0.4,
        "max_tokens": 1024,
    }

    try:
        async with httpx.AsyncClient(timeout=60.0) as client:
            resp = await client.post(GROQ_API_URL, json=payload, headers=headers)
            resp.raise_for_status()
            data = resp.json()
            return data["choices"][0]["message"]["content"]
    except httpx.HTTPStatusError as e:
        logger.error(f"Groq API HTTP error {e.response.status_code}: {e.response.text}")
        return f"AI service returned an error (HTTP {e.response.status_code}). Please try again."
    except Exception as e:
        logger.error(f"Groq API call failed: {e}")
        return "Sorry, I encountered an error while processing your request. Please try again."
