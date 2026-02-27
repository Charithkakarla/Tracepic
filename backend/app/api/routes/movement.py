"""
GeoTrace Intelligence - Movement Route

Handles movement reconstruction from multi-image sessions.
"""

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession

from app.dependencies import get_db
from app.services.movement_service import MovementService
from app.utils.logger import logger

router = APIRouter()


@router.get("/{session_id}")
async def get_movement_timeline(
    session_id: str,
    db: AsyncSession = Depends(get_db),
):
    """
    Reconstruct movement timeline for a batch session.
    
    - Sorts images by timestamp
    - Calculates distances between points
    - Estimates travel speed and mode
    - Returns ordered waypoints with metadata
    """
    try:
        movement_service = MovementService(db)
        timeline = await movement_service.reconstruct_timeline(session_id)
        logger.info(f"🗺️ Movement timeline built for session {session_id}")
        return timeline
    except Exception as e:
        logger.error(f"Movement reconstruction failed: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/{session_id}/path")
async def get_movement_path(
    session_id: str,
    db: AsyncSession = Depends(get_db),
):
    """
    Get GeoJSON-compatible movement path for map visualization.
    """
    try:
        movement_service = MovementService(db)
        path = await movement_service.get_geojson_path(session_id)
        return path
    except Exception as e:
        logger.error(f"Path generation failed: {e}")
        raise HTTPException(status_code=500, detail=str(e))
