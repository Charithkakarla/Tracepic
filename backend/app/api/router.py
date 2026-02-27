"""
GeoTrace Intelligence - API Router

Central router that aggregates all route modules.
"""

from fastapi import APIRouter

from app.api.routes import upload, analysis, movement, report, faces, chat, thumbnail

api_router = APIRouter()

# --- Register route modules ---
api_router.include_router(upload.router, prefix="/upload", tags=["Upload"])
api_router.include_router(analysis.router, prefix="/analyze", tags=["Analysis"])
api_router.include_router(movement.router, prefix="/movement", tags=["Movement"])
api_router.include_router(report.router, prefix="/report", tags=["Report"])
api_router.include_router(faces.router, prefix="/faces", tags=["Faces"])
api_router.include_router(chat.router, prefix="/chat", tags=["Chat"])
api_router.include_router(thumbnail.router, prefix="/thumbnail", tags=["Thumbnail"])
