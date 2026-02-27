"""
GeoTrace Intelligence - Scraper Route

API endpoints for scraping geotagged images from public sources.
Uses Wikimedia Commons — completely FREE, no API key required.
Results can be fed into the analysis pipeline.
"""

import uuid
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.ext.asyncio import AsyncSession

from app.dependencies import get_db
from app.config import settings
from app.core.scraper.wikimedia_scraper import WikimediaScraper
from app.services.image_service import ImageService
from app.utils.logger import logger

router = APIRouter()


@router.get("/search")
async def search_public_images(
    query: str = Query("", description="Search text (location, landmark, etc.)"),
    lat: Optional[float] = Query(None, description="Latitude for geo search"),
    lon: Optional[float] = Query(None, description="Longitude for geo search"),
    radius_km: float = Query(10.0, description="Search radius in km"),
    per_page: int = Query(20, ge=1, le=100, description="Results per page"),
):
    """
    Search for geotagged images on Wikimedia Commons.

    No API key required. Returns metadata only — use /scrape to download + ingest.
    """
    scraper = WikimediaScraper()
    results = await scraper.search_geotagged(
        query=query, lat=lat, lon=lon,
        radius_km=radius_km, per_page=per_page,
    )

    return {
        "source": "wikimedia_commons",
        "query": query,
        "total_results": len(results),
        "results": results,
    }


@router.post("/scrape")
async def scrape_and_ingest(
    query: str = Query("", description="Search text"),
    lat: Optional[float] = Query(None, description="Latitude"),
    lon: Optional[float] = Query(None, description="Longitude"),
    radius_km: float = Query(10.0, description="Radius km"),
    max_results: int = Query(10, ge=1, le=50, description="Max images to download"),
    db: AsyncSession = Depends(get_db),
):
    """
    Scrape geotagged images from Wikimedia Commons, download them,
    and ingest into the analysis pipeline.

    Creates a new session_id grouping all scraped images so they can be
    analyzed as a batch and used for movement reconstruction.
    """
    scraper = WikimediaScraper()
    downloaded = await scraper.search_and_download(
        query=query, lat=lat, lon=lon,
        radius_km=radius_km, max_images=max_results,
    )

    if not downloaded:
        return {
            "source": "wikimedia_commons",
            "query": query,
            "session_id": None,
            "downloaded": 0,
            "geotagged": 0,
            "failures": 0,
            "message": "No images found for this search.",
        }

    # Ingest downloaded images into the database
    session_id = str(uuid.uuid4())
    ingested = []
    failures = 0
    geotagged = 0

    for photo in downloaded:
        try:
            filepath = photo.get("local_filepath")
            if not filepath:
                failures += 1
                continue

            import os
            filename = os.path.basename(filepath)
            file_size = os.path.getsize(filepath) / (1024 * 1024)  # MB

            from app.models.image_schema import ImageRecord
            from datetime import datetime

            has_gps = photo.get("latitude") is not None and photo.get("longitude") is not None
            if has_gps:
                geotagged += 1

            record = ImageRecord(
                id=str(uuid.uuid4()),
                session_id=session_id,
                filename=filename,
                filepath=filepath,
                content_type=photo.get("mime_type", "image/jpeg"),
                file_size=round(file_size, 2),
                gps_latitude=photo.get("latitude"),
                gps_longitude=photo.get("longitude"),
                analysis_status="pending",
                created_at=datetime.utcnow(),
            )
            db.add(record)
            ingested.append({
                "image_id": record.id,
                "filename": filename,
                "latitude": photo.get("latitude"),
                "longitude": photo.get("longitude"),
                "title": photo.get("title"),
                "wiki_url": photo.get("wiki_url"),
            })

        except Exception as e:
            logger.error(f"Failed to ingest scraped image: {e}")
            failures += 1

    await db.commit()

    logger.info(f"🌐 Scraped & ingested {len(ingested)} images, session={session_id}")

    return {
        "source": "wikimedia_commons",
        "query": query,
        "session_id": session_id,
        "downloaded": len(ingested),
        "geotagged": geotagged,
        "failures": failures,
        "images": ingested,
    }
