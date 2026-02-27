"""
GeoTrace Intelligence - Thumbnail Route

Serves image files by image_id, preferring JPG format.
Handles HEIC-to-JPG on-the-fly conversion as fallback.
"""

import os
import glob

from fastapi import APIRouter, HTTPException
from fastapi.responses import FileResponse

from app.config import settings
from app.utils.logger import logger

router = APIRouter()


@router.get("/{image_id}")
async def get_thumbnail(image_id: str):
    """
    Serve an image file by its image_id (UUID).
    
    Lookup order:
    1. {image_id}.jpg  (converted or original)
    2. {image_id}.jpeg
    3. {image_id}.png
    4. Any file matching {image_id}.*
    
    If only a HEIC exists, converts on-the-fly and caches the result.
    """
    upload_dir = settings.UPLOAD_DIR

    # Try common web-friendly formats first
    for ext in ('.jpg', '.jpeg', '.png', '.webp', '.gif', '.bmp'):
        path = os.path.join(upload_dir, f"{image_id}{ext}")
        if os.path.isfile(path):
            media_type = {
                '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg',
                '.png': 'image/png', '.webp': 'image/webp',
                '.gif': 'image/gif', '.bmp': 'image/bmp',
            }.get(ext, 'image/jpeg')
            return FileResponse(path, media_type=media_type)

    # Check for HEIC/HEIF and convert on the fly
    for ext in ('.HEIC', '.heic', '.HEIF', '.heif'):
        heic_path = os.path.join(upload_dir, f"{image_id}{ext}")
        if os.path.isfile(heic_path):
            jpg_path = os.path.join(upload_dir, f"{image_id}.jpg")
            try:
                import pillow_heif
                pillow_heif.register_heif_opener()
                from PIL import Image as PILImage
                img = PILImage.open(heic_path)
                img = img.convert('RGB')
                img.save(jpg_path, 'JPEG', quality=85)
                logger.info(f"On-demand HEIC→JPG conversion: {image_id}")
                return FileResponse(jpg_path, media_type='image/jpeg')
            except Exception as e:
                logger.error(f"HEIC conversion failed for {image_id}: {e}")
                raise HTTPException(status_code=500, detail="Image conversion failed")

    # Fallback: try any file with this UUID prefix
    matches = glob.glob(os.path.join(upload_dir, f"{image_id}.*"))
    if matches:
        return FileResponse(matches[0], media_type='application/octet-stream')

    raise HTTPException(status_code=404, detail=f"Image {image_id} not found")
