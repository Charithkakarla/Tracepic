"""
GeoTrace Intelligence - Upload Route

Handles single and batch image uploads.
Stores files to disk and creates DB records.
"""

import uuid
import os
from datetime import datetime
from typing import List

from fastapi import APIRouter, UploadFile, File, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession

from app.config import settings
from app.dependencies import get_db
from app.services.image_service import ImageService
from app.utils.logger import logger

router = APIRouter()


@router.post("/single")
async def upload_single_image(
    file: UploadFile = File(...),
    db: AsyncSession = Depends(get_db),
):
    """
    Upload a single file for analysis.
    
    Accepts ANY file type — Apache Tika handles metadata extraction
    for images, PDFs, documents, audio, video, and more.
    """
    try:
        # Generate a session_id for single uploads too (for reports)
        session_id = str(uuid.uuid4())
        image_service = ImageService(db)
        result = await image_service.save_uploaded_image(file, session_id=session_id)
        logger.info(f"📸 Image uploaded: {result['image_id']}")
        return result
    except Exception as e:
        logger.error(f"Upload failed: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/batch")
async def upload_batch_images(
    files: List[UploadFile] = File(...),
    db: AsyncSession = Depends(get_db),
):
    """
    Upload multiple files for movement reconstruction.
    
    Accepts ANY file type — Apache Tika handles all formats.
    Creates a session_id to group files.
    Returns list of file IDs.
    """
    if len(files) > 50:
        raise HTTPException(status_code=400, detail="Maximum 50 files per batch")

    session_id = str(uuid.uuid4())
    results = []

    image_service = ImageService(db)

    for file in files:
        try:
            result = await image_service.save_uploaded_image(file, session_id=session_id)
            results.append(result)
        except Exception as e:
            logger.error(f"Failed to upload {file.filename}: {e}")
            results.append({"filename": file.filename, "error": str(e)})

    logger.info(f"📦 Batch upload: {len(results)} images, session={session_id}")

    return {
        "session_id": session_id,
        "total_uploaded": len([r for r in results if "error" not in r]),
        "images": results,
    }
