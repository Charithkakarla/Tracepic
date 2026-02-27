"""
GeoTrace Intelligence - Analysis Route

Triggers the geospatial intelligence analysis pipeline.
"""

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.ext.asyncio import AsyncSession

from app.dependencies import get_db
from app.services.analysis_service import AnalysisService
from app.utils.logger import logger

router = APIRouter()


@router.post("/{image_id}")
async def analyze_image(
    image_id: str,
    explain: bool = Query(False, description="Enable explainability mode"),
    db: AsyncSession = Depends(get_db),
):
    """
    Run full geospatial intelligence analysis on an uploaded image.
    
    Pipeline:
    1. Extract EXIF metadata
    2. Check for GPS coordinates
    3. If GPS exists → reverse geocode
    4. If GPS missing → run fallback inference (landmark, OCR, scene)
    5. Fuse signals → confidence score
    6. Return structured intelligence result
    """
    try:
        analysis_service = AnalysisService(db)
        result = await analysis_service.run_analysis(image_id, explain=explain)
        logger.info(f"🔍 Analysis complete for {image_id}, confidence={result.get('confidence', {}).get('overall', 0)}")
        return result
    except FileNotFoundError:
        raise HTTPException(status_code=404, detail=f"Image {image_id} not found")
    except Exception as e:
        logger.error(f"Analysis failed for {image_id}: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/{image_id}/status")
async def get_analysis_status(
    image_id: str,
    db: AsyncSession = Depends(get_db),
):
    """Check analysis status for an image."""
    analysis_service = AnalysisService(db)
    status = await analysis_service.get_status(image_id)
    return status
