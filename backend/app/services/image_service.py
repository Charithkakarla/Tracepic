"""
GeoTrace Intelligence - Image Service

Business logic for image upload, storage, and retrieval.
"""

import uuid
import os
from datetime import datetime

from fastapi import UploadFile
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select

try:
    import pillow_heif
    pillow_heif.register_heif_opener()
    HEIF_SUPPORT = True
except ImportError:
    HEIF_SUPPORT = False

try:
    from PIL import Image as PILImage
    PIL_AVAILABLE = True
except ImportError:
    PIL_AVAILABLE = False

from app.config import settings
from app.models.image_schema import ImageRecord
from app.utils.logger import logger


class ImageService:
    """Handles image upload, storage, and database operations."""

    def __init__(self, db: AsyncSession):
        self.db = db

    async def save_uploaded_image(
        self, file: UploadFile, session_id: str = None
    ) -> dict:
        """
        Save an uploaded image to disk and create a database record.
        
        Returns dict with image_id and file info.
        """
        image_id = str(uuid.uuid4())
        
        # Create unique filename to avoid collisions
        ext = os.path.splitext(file.filename)[1] or ""
        stored_filename = f"{image_id}{ext}"
        filepath = os.path.join(settings.UPLOAD_DIR, stored_filename)

        # Write file to disk
        content = await file.read()
        file_size = len(content) / (1024 * 1024)  # Size in MB

        # Check file size limit
        if file_size > settings.MAX_FILE_SIZE_MB:
            raise ValueError(f"File too large: {file_size:.1f}MB (max {settings.MAX_FILE_SIZE_MB}MB)")

        with open(filepath, "wb") as f:
            f.write(content)

        # Auto-convert HEIC/HEIF to JPG for browser compatibility
        if ext.lower() in ('.heic', '.heif') and HEIF_SUPPORT and PIL_AVAILABLE:
            try:
                jpg_path = os.path.join(settings.UPLOAD_DIR, f"{image_id}.jpg")
                img = PILImage.open(filepath)
                img = img.convert('RGB')
                img.save(jpg_path, 'JPEG', quality=85)
                logger.info(f"Auto-converted {ext} to JPG: {image_id}")
            except Exception as conv_err:
                logger.warning(f"HEIC conversion failed for {image_id}: {conv_err}")

        # Create database record
        record = ImageRecord(
            id=image_id,
            session_id=session_id,
            filename=file.filename,
            filepath=filepath,
            content_type=file.content_type,
            file_size=round(file_size, 2),
            analysis_status="pending",
            created_at=datetime.utcnow(),
        )
        self.db.add(record)
        await self.db.commit()

        logger.info(f"Image saved: {image_id} ({file.filename}, {file_size:.2f}MB)")

        return {
            "image_id": image_id,
            "filename": file.filename,
            "filepath": filepath,
            "content_type": file.content_type,
            "file_size": round(file_size, 2),
            "session_id": session_id,
            "uploaded_at": datetime.utcnow().isoformat(),
        }

    async def get_image_record(self, image_id: str) -> ImageRecord:
        """Retrieve an image record by ID."""
        result = await self.db.execute(
            select(ImageRecord).where(ImageRecord.id == image_id)
        )
        record = result.scalar_one_or_none()
        if not record:
            raise FileNotFoundError(f"Image {image_id} not found")
        return record

    async def get_session_images(self, session_id: str) -> list:
        """Retrieve all images for a session, ordered by creation time."""
        result = await self.db.execute(
            select(ImageRecord)
            .where(ImageRecord.session_id == session_id)
            .order_by(ImageRecord.created_at)
        )
        return result.scalars().all()
