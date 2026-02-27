"""
GeoTrace Intelligence - Report Route

Generates full intelligence reports with PDF/JSON export.
"""

import io
import json
from datetime import datetime

from fastapi import APIRouter, Depends, HTTPException
from fastapi.responses import StreamingResponse
from sqlalchemy.ext.asyncio import AsyncSession

from app.dependencies import get_db
from app.services.analysis_service import AnalysisService
from app.services.movement_service import MovementService
from app.core.reporting.summary_generator import SummaryGenerator
from app.utils.logger import logger

router = APIRouter()


async def _generate_report_data(session_id: str, db: AsyncSession) -> dict:
    """
    Internal helper to build the full report data for a session.
    Runs analysis for each image and collects movement data.
    """
    analysis_service = AnalysisService(db)
    movement_service = MovementService(db)
    summary_gen = SummaryGenerator()

    # Get all images for this session
    images = await analysis_service.image_service.get_session_images(session_id)
    if not images:
        raise HTTPException(status_code=404, detail="No images found for this session")

    # Run or retrieve analysis for each image
    analyses = []
    for img in images:
        try:
            result = await analysis_service.run_analysis(img.id)
            analyses.append(result)
        except Exception as e:
            logger.warning(f"Analysis failed for {img.id}: {e}")
            analyses.append({
                "image_id": img.id,
                "filename": img.filename,
                "metadata": {},
                "location": None,
                "inference_method": "failed",
                "signals": {},
                "confidence": {"overall": 0, "level": "none"},
                "error": str(e),
            })

    # Get movement timeline
    timeline = None
    try:
        timeline = await movement_service.reconstruct_timeline(session_id)
    except Exception as e:
        logger.warning(f"Movement reconstruction failed: {e}")

    # Generate full report
    report = summary_gen.generate_full_report(session_id, analyses, timeline)

    # Attach raw timeline for frontend map/timeline rendering
    if timeline and not timeline.get("error"):
        report["timeline"] = timeline

    return report


@router.get("/{session_id}")
async def get_intelligence_report(
    session_id: str,
    db: AsyncSession = Depends(get_db),
):
    """
    Generate a full intelligence report for a session.

    Returns structured JSON with:
    - Executive summary
    - Per-image analyses
    - Movement analysis
    - Evidence matrix
    - Confidence assessment
    - Locations list
    - Recommendations
    """
    try:
        report = await _generate_report_data(session_id, db)
        return report
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Report generation failed: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/{session_id}/export/json")
async def export_report_json(
    session_id: str,
    db: AsyncSession = Depends(get_db),
):
    """Export the intelligence report as a downloadable JSON file."""
    try:
        report = await _generate_report_data(session_id, db)
        content = json.dumps(report, indent=2, default=str)
        return StreamingResponse(
            io.BytesIO(content.encode("utf-8")),
            media_type="application/json",
            headers={
                "Content-Disposition": f'attachment; filename="geotrace-report-{session_id[:8]}.json"'
            },
        )
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"JSON export failed: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/{session_id}/export/pdf")
async def export_report_pdf(
    session_id: str,
    db: AsyncSession = Depends(get_db),
):
    """
    Export the intelligence report as a PDF file.
    Uses a simple text-based PDF generation (no heavy dependencies).
    """
    try:
        report = await _generate_report_data(session_id, db)
        pdf_bytes = _build_pdf(report)
        return StreamingResponse(
            io.BytesIO(pdf_bytes),
            media_type="application/pdf",
            headers={
                "Content-Disposition": f'attachment; filename="geotrace-report-{session_id[:8]}.pdf"'
            },
        )
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"PDF export failed: {e}")
        raise HTTPException(status_code=500, detail=str(e))


def _build_pdf(report: dict) -> bytes:
    """
    Build a minimal PDF from the report data.
    Uses raw PDF spec to avoid requiring external libraries like reportlab.
    """
    lines = []
    lines.append("GEOTRACE INTELLIGENCE REPORT")
    lines.append(f"Report ID: {report.get('report_id', 'N/A')}")
    lines.append(f"Session: {report.get('session_id', 'N/A')}")
    lines.append(f"Generated: {report.get('generated_at', 'N/A')}")
    lines.append("")
    lines.append("=" * 60)
    lines.append("EXECUTIVE SUMMARY")
    lines.append("=" * 60)
    lines.append(report.get("executive_summary", "N/A"))
    lines.append("")

    lines.append(f"Images Analyzed: {report.get('images_analyzed', 0)}")
    lines.append(f"Images with GPS: {report.get('images_with_gps', 0)}")
    lines.append(f"Images with Landmarks: {report.get('images_with_landmarks', 0)}")
    lines.append("")

    lines.append("=" * 60)
    lines.append("IMAGE ANALYSES")
    lines.append("=" * 60)
    for img in report.get("image_analyses", []):
        lines.append(f"\n  #{img.get('order', '?')} - {img.get('filename', 'unknown')}")
        lines.append(f"    Method: {img.get('method', 'N/A')}")
        lines.append(f"    Location: {img.get('location_address', 'Unknown')}")
        lines.append(f"    GPS: {img.get('gps_latitude', 'N/A')}, {img.get('gps_longitude', 'N/A')}")
        lines.append(f"    Camera: {img.get('camera', 'Unknown')}")
        lines.append(f"    Date: {img.get('datetime', 'Unknown')}")
        lines.append(f"    Confidence: {img.get('confidence_score', 0):.0%} ({img.get('confidence_level', 'N/A')})")
        if img.get('landmark_detected'):
            lines.append(f"    Landmark: {img['landmark_detected']}")
    lines.append("")

    mov = report.get("movement_analysis", {})
    lines.append("=" * 60)
    lines.append("MOVEMENT ANALYSIS")
    lines.append("=" * 60)
    lines.append(mov.get("summary", "N/A"))
    if mov.get("detected"):
        lines.append(f"  Total Distance: {mov.get('total_distance_km', 0):.1f} km")
        if mov.get("time_span_hours"):
            lines.append(f"  Time Span: {mov['time_span_hours']:.1f} hours")
        if mov.get("travel_modes"):
            lines.append(f"  Travel Modes: {', '.join(mov['travel_modes'])}")
    lines.append("")

    conf = report.get("confidence_assessment", {})
    lines.append("=" * 60)
    lines.append("CONFIDENCE ASSESSMENT")
    lines.append("=" * 60)
    lines.append(f"  Average: {conf.get('average', 0):.0%}")
    lines.append(f"  Range: {conf.get('min', 0):.0%} - {conf.get('max', 0):.0%}")
    lines.append(f"  Level: {conf.get('level', 'N/A').upper()}")
    lines.append("")

    locs = report.get("locations_identified", [])
    if locs:
        lines.append("=" * 60)
        lines.append("LOCATIONS IDENTIFIED")
        lines.append("=" * 60)
        for loc in locs:
            lines.append(f"  - {loc.get('address', 'Unknown')}")
        lines.append("")

    recs = report.get("recommendations", [])
    if recs:
        lines.append("=" * 60)
        lines.append("RECOMMENDATIONS")
        lines.append("=" * 60)
        for r in recs:
            lines.append(f"  * {r}")
    lines.append("")
    lines.append("--- End of Report ---")

    text = "\n".join(lines)

    # Build a minimal valid PDF with the text content
    return _text_to_pdf(text)


def _text_to_pdf(text: str) -> bytes:
    """Generate a minimal valid PDF file from plain text."""
    # Split text into lines, handle page breaks every ~50 lines
    all_lines = text.split("\n")
    page_size = 50
    pages_text = []
    for i in range(0, len(all_lines), page_size):
        chunk = all_lines[i:i + page_size]
        pages_text.append(chunk)

    objects = []
    obj_offsets = []

    # We'll build objects and track their byte offsets in the final output
    # Object 1: Catalog
    objects.append("1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj")
    # Object 2: Pages (will reference page objects)
    page_obj_ids = list(range(3, 3 + len(pages_text) * 2, 2))  # 3, 5, 7, ...
    kids_str = " ".join(f"{pid} 0 R" for pid in page_obj_ids)
    objects.append(
        f"2 0 obj\n<< /Type /Pages /Kids [{kids_str}] /Count {len(pages_text)} >>\nendobj"
    )

    # Font object at a fixed id
    font_obj_id = 3 + len(pages_text) * 2
    objects_after_pages = []

    # Build page objects + content streams
    for idx, page_lines in enumerate(pages_text):
        page_id = 3 + idx * 2
        content_id = page_id + 1
        # Escape special PDF characters in text
        stream_lines = []
        y = 750
        for line in page_lines:
            safe = line.replace("\\", "\\\\").replace("(", "\\(").replace(")", "\\)")
            stream_lines.append(f"BT /F1 10 Tf 50 {y} Td ({safe}) Tj ET")
            y -= 14
        stream_content = "\n".join(stream_lines)
        # Page object
        objects.append(
            f"{page_id} 0 obj\n"
            f"<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] "
            f"/Contents {content_id} 0 R "
            f"/Resources << /Font << /F1 {font_obj_id} 0 R >> >> >>\n"
            f"endobj"
        )
        # Content stream
        objects.append(
            f"{content_id} 0 obj\n"
            f"<< /Length {len(stream_content)} >>\n"
            f"stream\n{stream_content}\nendstream\n"
            f"endobj"
        )

    # Font object
    objects.append(
        f"{font_obj_id} 0 obj\n"
        f"<< /Type /Font /Subtype /Type1 /BaseFont /Courier >>\n"
        f"endobj"
    )

    # Assemble the PDF
    body = "%PDF-1.4\n"
    offsets = []
    for obj_str in objects:
        offsets.append(len(body))
        body += obj_str + "\n"

    # Cross-reference table
    xref_offset = len(body)
    total_objects = len(objects) + 1  # +1 for object 0
    xref = f"xref\n0 {total_objects}\n"
    xref += "0000000000 65535 f \n"
    for off in offsets:
        xref += f"{off:010d} 00000 n \n"

    # Trailer
    trailer = (
        f"trailer\n<< /Size {total_objects} /Root 1 0 R >>\n"
        f"startxref\n{xref_offset}\n%%EOF"
    )

    pdf_content = body + xref + trailer
    return pdf_content.encode("latin-1")
