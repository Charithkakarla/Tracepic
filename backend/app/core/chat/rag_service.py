"""
RAG Service — retrieves session context and builds structured prompts for the AI.

Reads stored analysis results directly from the database (no re-analysis)
so the AI assistant can answer questions grounded in real session data.
"""

from __future__ import annotations

from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select

from app.models.image_schema import ImageRecord
from app.services.movement_service import MovementService
from app.utils.logger import logger


SYSTEM_TEMPLATE = """You are **Tracepic AI Assistant**, a knowledgeable and helpful AI.
You have expertise in geospatial intelligence, OSINT, image forensics, EXIF metadata, and general knowledge.

You can answer ANY question the user asks — general knowledge, coding, science, history, etc.
However, you also have access to the user's current image analysis session data below.
When the user asks about their session, images, locations, or analysis results, use this data.

SESSION DATA RULES:
- When referencing session data, be factual — use only the numbers and details shown below.
- When mentioning confidence, include the percentage AND the level (High / Medium / Low).
- Format coordinates as latitude, longitude with 5 decimal places.
- Use bullet points for lists.
- Never fabricate session data that isn't in the context.

For NON-session questions (general knowledge, coding help, explanations, etc.), answer freely and helpfully.

--- SESSION CONTEXT ---
{context}
--- END CONTEXT ---
"""


async def build_rag_prompt(session_id: str, db: AsyncSession) -> tuple[str, bool]:
    """
    Retrieve stored analysis data from the database and build the system prompt.

    This reads directly from the images table — no re-analysis is performed,
    so the response is fast.

    Args:
        session_id: The batch session identifier.
        db: Async database session.

    Returns:
        (system_prompt, has_data)
    """
    try:
        # ── Fetch all images for this session from the DB
        result = await db.execute(
            select(ImageRecord)
            .where(ImageRecord.session_id == session_id)
            .order_by(ImageRecord.created_at)
        )
        images = result.scalars().all()

        if not images:
            logger.info(f"RAG: No images found for session {session_id}")
            return _fallback_prompt(), False

        # ── Build movement timeline (reads DB only, no heavy compute)
        movement_info = None
        try:
            movement_service = MovementService(db)
            timeline = await movement_service.reconstruct_timeline(session_id)
            if timeline and not timeline.get("error"):
                movement_info = timeline
        except Exception as e:
            logger.warning(f"RAG: Movement reconstruction failed: {e}")

        # ── Build context from stored DB records
        context = _format_db_context(session_id, images, movement_info)
        system_prompt = SYSTEM_TEMPLATE.format(context=context)
        return system_prompt, True

    except Exception as e:
        logger.error(f"RAG context retrieval failed for session {session_id}: {e}")
        return _fallback_prompt(), False


def _confidence_level(score: float) -> str:
    """Convert a 0-1 confidence score to a label."""
    if score >= 0.75:
        return "High"
    elif score >= 0.45:
        return "Medium"
    elif score > 0:
        return "Low"
    return "None"


def _format_db_context(
    session_id: str,
    images: list,
    movement: dict | None,
) -> str:
    """Build a human-readable context block from database records."""
    parts: list[str] = []

    # ── Session overview
    total = len(images)
    gps_count = sum(1 for img in images if img.gps_latitude is not None)
    analyzed = sum(1 for img in images if img.analysis_status == "completed")

    parts.append(f"SESSION: {session_id}")
    parts.append(
        f"Total images: {total}  |  Analyzed: {analyzed}  |  "
        f"GPS images: {gps_count}  |  AI-inferred: {analyzed - gps_count}"
    )
    parts.append("")

    # ── Per-image details
    parts.append("IMAGE ANALYSES:")
    conf_scores = []
    for i, img in enumerate(images):
        score = img.confidence_score or 0.0
        conf_scores.append(score)
        pct = f"{score * 100:.1f}%"
        level = _confidence_level(score)
        has_gps = img.gps_latitude is not None

        line = (
            f"  #{i + 1} {img.filename} — "
            f"Status: {img.analysis_status or 'pending'} | "
            f"Method: {'GPS direct' if has_gps else 'AI inference'} | "
            f"Location: {img.location_name or 'Unknown'} | "
            f"Confidence: {pct} ({level})"
        )

        camera = f"{img.camera_make or ''} {img.camera_model or ''}".strip()
        if camera:
            line += f" | Camera: {camera}"

        if img.datetime_original:
            line += f" | Date: {img.datetime_original.strftime('%Y-%m-%d %H:%M:%S')}"

        if has_gps:
            line += f" | GPS: {img.gps_latitude:.5f}, {img.gps_longitude:.5f}"

        parts.append(line)
    parts.append("")

    # ── Confidence assessment
    if conf_scores:
        avg = sum(conf_scores) / len(conf_scores) if conf_scores else 0
        mn = min(conf_scores) if conf_scores else 0
        mx = max(conf_scores) if conf_scores else 0
        parts.append(
            f"CONFIDENCE: Average {avg * 100:.1f}% ({_confidence_level(avg)}) | "
            f"Min {mn * 100:.1f}% | Max {mx * 100:.1f}%"
        )
        parts.append("")

    # ── Movement analysis
    if movement and isinstance(movement, dict):
        waypoints = movement.get("waypoints", [])
        segments = movement.get("segments", [])
        total_dist = movement.get("total_distance_km", 0)
        time_span = movement.get("time_span_hours")
        suspicious = movement.get("suspicious_jumps", [])

        if waypoints:
            parts.append("MOVEMENT ANALYSIS:")
            parts.append(f"  Waypoints: {len(waypoints)}")
            if total_dist:
                parts.append(f"  Total distance: {total_dist:.1f} km")
            if time_span:
                parts.append(f"  Time span: {time_span:.1f} hours")
            if segments:
                modes = set()
                for seg in segments:
                    m = getattr(seg, "travel_mode", None) or (seg.get("travel_mode") if isinstance(seg, dict) else None)
                    if m:
                        modes.add(m)
                if modes:
                    parts.append(f"  Travel modes: {', '.join(modes)}")
            if suspicious:
                parts.append(f"  SUSPICIOUS JUMPS: {len(suspicious)} detected")
                for sj in suspicious:
                    reason = getattr(sj, "reason", None) or (sj.get("reason") if isinstance(sj, dict) else "N/A")
                    dist = getattr(sj, "distance_km", None) or (sj.get("distance_km") if isinstance(sj, dict) else 0)
                    parts.append(f"    - {reason} ({dist:.1f} km)")
            parts.append("")

    # ── Locations summary
    locs = []
    for img in images:
        if img.location_name and img.location_name not in locs:
            locs.append(img.location_name)
    if locs:
        parts.append("LOCATIONS IDENTIFIED:")
        for loc in locs:
            parts.append(f"  - {loc}")
        parts.append("")

    return "\n".join(parts)


def _fallback_prompt() -> str:
    """Return a helpful system prompt when no session data is available."""
    return (
        "You are Tracepic AI Assistant, a knowledgeable and helpful AI. "
        "You have expertise in geospatial intelligence, OSINT, image forensics, "
        "EXIF metadata, and general knowledge. "
        "Answer ANY question the user asks — general knowledge, coding, science, "
        "history, geospatial analysis, or anything else. "
        "Be concise, accurate, and helpful. "
        "No image session is currently loaded, so if the user asks about their "
        "specific session or images, let them know they need to upload and analyze "
        "images first, but still try to help with their underlying question."
    )
