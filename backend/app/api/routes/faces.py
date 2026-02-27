"""
GeoTrace Intelligence - Face Cluster Route

Detects faces across all images in a session and clusters them
into person-groups to identify recurring individuals.
"""

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession

from app.dependencies import get_db
from app.services.image_service import ImageService
from app.core.vision.face_detector import FaceDetector, FaceClusterer
from app.utils.logger import logger

router = APIRouter()

# Shared detector / clusterer instances (lazy-loaded once)
_detector = None
_clusterer = None


def _get_detector() -> FaceDetector:
    global _detector
    if _detector is None:
        _detector = FaceDetector()
    return _detector


def _get_clusterer() -> FaceClusterer:
    global _clusterer
    if _clusterer is None:
        _clusterer = FaceClusterer()
    return _clusterer


@router.get("/{session_id}")
async def get_face_clusters(
    session_id: str,
    db: AsyncSession = Depends(get_db),
):
    """
    Detect and cluster faces across all images in a session.

    Returns:
    {
        "session_id": "...",
        "total_faces": 5,
        "total_clusters": 2,
        "clusters": [
            {
                "cluster_id": 0,
                "label": "Person A",
                "face_count": 3,
                "image_count": 2,
                "appearances": [
                    {"image_id": ..., "filename": ..., "thumbnail": ..., "bbox": ...}
                ]
            }
        ]
    }
    """
    try:
        image_service = ImageService(db)
        images = await image_service.get_session_images(session_id)

        if not images:
            raise HTTPException(status_code=404, detail=f"No images found for session {session_id}")

        detector = _get_detector()
        clusterer = _get_clusterer()

        # Detect faces in every image
        all_faces = []
        for img_record in images:
            faces = detector.detect_faces(img_record.filepath)
            for fi, face in enumerate(faces):
                all_faces.append({
                    "image_id": img_record.id,
                    "filename": img_record.filename,
                    "face_index": fi,
                    "thumbnail": face["thumbnail"],
                    "descriptor": face["descriptor"],
                    "bbox": face["bbox"],
                })

        # Cluster faces
        clusters = clusterer.cluster(all_faces)

        logger.info(
            f"👥 Face clustering for session {session_id}: "
            f"{len(all_faces)} faces → {len(clusters)} clusters"
        )

        return {
            "session_id": session_id,
            "total_faces": len(all_faces),
            "total_clusters": len(clusters),
            "clusters": clusters,
        }

    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Face clustering failed for session {session_id}: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/image/{image_id}")
async def get_faces_for_image(
    image_id: str,
    db: AsyncSession = Depends(get_db),
):
    """
    Detect faces in a single image.

    Returns:
    {
        "image_id": "...",
        "total_faces": 2,
        "faces": [
            {"bbox": {...}, "thumbnail": "base64..."}
        ]
    }
    """
    try:
        image_service = ImageService(db)
        record = await image_service.get_image_record(image_id)

        detector = _get_detector()
        faces = detector.detect_faces(record.filepath)

        # Strip descriptors from response (frontend doesn't need them)
        clean_faces = [
            {"bbox": f["bbox"], "thumbnail": f["thumbnail"]}
            for f in faces
        ]

        return {
            "image_id": image_id,
            "total_faces": len(clean_faces),
            "faces": clean_faces,
        }

    except FileNotFoundError:
        raise HTTPException(status_code=404, detail=f"Image {image_id} not found")
    except Exception as e:
        logger.error(f"Face detection failed for {image_id}: {e}")
        raise HTTPException(status_code=500, detail=str(e))
