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
    Build a professionally-formatted PDF using reportlab.

    Sections:
      1. Title + meta
      2. Session overview stats
      3. Executive summary
      4. Per-image structured intelligence
      5. Movement analysis
      6. Confidence assessment
      7. Locations & recommendations
    """
    try:
        return _build_pdf_reportlab(report)
    except ImportError:
        logger.warning("reportlab not installed – falling back to minimal PDF")
        return _build_pdf_fallback(report)


def _build_pdf_reportlab(report: dict) -> bytes:
    """Generate a rich PDF with reportlab."""
    import io as _io
    from reportlab.lib.pagesizes import A4
    from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
    from reportlab.lib.units import mm
    from reportlab.lib.colors import HexColor
    from reportlab.platypus import (
        SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle, HRFlowable,
    )

    buf = _io.BytesIO()
    doc = SimpleDocTemplate(
        buf, pagesize=A4,
        leftMargin=20 * mm, rightMargin=20 * mm,
        topMargin=20 * mm, bottomMargin=20 * mm,
    )

    styles = getSampleStyleSheet()
    styles.add(ParagraphStyle(
        "SectionHead", parent=styles["Heading2"],
        fontSize=13, textColor=HexColor("#3b82f6"),
        spaceAfter=6, spaceBefore=14,
    ))
    styles.add(ParagraphStyle(
        "SubHead", parent=styles["Heading3"],
        fontSize=10, textColor=HexColor("#60a5fa"),
        spaceAfter=4, spaceBefore=8,
    ))
    styles.add(ParagraphStyle(
        "Body", parent=styles["Normal"],
        fontSize=9, leading=13, textColor=HexColor("#e5e7eb"),
    ))
    styles.add(ParagraphStyle(
        "SmallGray", parent=styles["Normal"],
        fontSize=8, textColor=HexColor("#9ca3af"),
    ))

    story = []

    # ── Title ────────────────────────────────────────────
    story.append(Paragraph("GEOTRACE INTELLIGENCE REPORT", styles["Title"]))
    story.append(Spacer(1, 4))
    story.append(Paragraph(
        f"Report ID: {report.get('report_id', 'N/A')} &nbsp;|&nbsp; "
        f"Session: {report.get('session_id', 'N/A')} &nbsp;|&nbsp; "
        f"Generated: {report.get('generated_at', 'N/A')}",
        styles["SmallGray"],
    ))
    story.append(HRFlowable(width="100%", thickness=0.5, color=HexColor("#374151")))
    story.append(Spacer(1, 8))

    # ── Session overview stats ───────────────────────────
    analyses = report.get("image_analyses", [])
    total = len(analyses)
    gps = sum(1 for a in analyses if a.get("has_gps"))
    ai = sum(1 for a in analyses if not a.get("has_gps") and a.get("method") != "failed")
    unknown = total - gps - ai
    avg_conf = round(sum(a.get("confidence_score", 0) for a in analyses) / max(total, 1) * 100, 1)
    mov = report.get("movement_analysis", {})
    paths = mov.get("segments_count", 0) if mov.get("detected") else 0

    story.append(Paragraph("SESSION OVERVIEW", styles["SectionHead"]))
    stat_data = [
        ["Total Images", "GPS Found", "AI Inferred", "Not Determinable", "Avg Confidence", "Paths"],
        [str(total), str(gps), str(ai), str(unknown), f"{avg_conf}%", str(paths)],
    ]
    stat_table = Table(stat_data, colWidths=[80, 70, 70, 95, 85, 50])
    stat_table.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (-1, 0), HexColor("#1f2937")),
        ("TEXTCOLOR", (0, 0), (-1, 0), HexColor("#9ca3af")),
        ("TEXTCOLOR", (0, 1), (-1, 1), HexColor("#ffffff")),
        ("FONTSIZE", (0, 0), (-1, -1), 9),
        ("ALIGN", (0, 0), (-1, -1), "CENTER"),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 6),
        ("TOPPADDING", (0, 0), (-1, -1), 6),
        ("GRID", (0, 0), (-1, -1), 0.3, HexColor("#374151")),
    ]))
    story.append(stat_table)
    story.append(Spacer(1, 10))

    # ── Executive summary ────────────────────────────────
    story.append(Paragraph("EXECUTIVE SUMMARY", styles["SectionHead"]))
    story.append(Paragraph(report.get("executive_summary", "N/A"), styles["Body"]))
    story.append(Spacer(1, 6))

    # ── Per-image structured intelligence ────────────────
    story.append(Paragraph("STRUCTURED INTELLIGENCE REPORT", styles["SectionHead"]))
    for img in analyses:
        story.append(Paragraph(
            f"<b>#{img.get('order', '?')} — {img.get('filename', 'unknown')}</b>",
            styles["SubHead"],
        ))

        # Location
        loc_addr = img.get("location_address", "Not determinable")
        story.append(Paragraph(f"<b>Location:</b> {loc_addr}", styles["Body"]))
        if not img.get("has_gps"):
            reasons = ["GPS metadata missing"]
            if not img.get("landmark_detected"):
                reasons.append("No recognizable landmarks")
            if "ocr" not in (img.get("signals_used") or []):
                reasons.append("No readable text or symbols")
            story.append(Paragraph(
                "<b>Reason:</b> " + "; ".join(reasons), styles["SmallGray"],
            ))

        # Time
        story.append(Paragraph(
            f"<b>Captured on:</b> {img.get('datetime', 'Unknown')} &nbsp;|&nbsp; "
            f"<b>Source:</b> {'EXIF metadata' if img.get('has_gps') else 'AI inference'}",
            styles["Body"],
        ))

        # Confidence
        conf_pct = f"{img.get('confidence_score', 0) * 100:.1f}%"
        conf_lvl = (img.get("confidence_level") or "none").upper()
        story.append(Paragraph(
            f"<b>Confidence:</b> {conf_pct} ({conf_lvl}) &nbsp;|&nbsp; "
            f"<b>Method:</b> {img.get('method', 'N/A')} &nbsp;|&nbsp; "
            f"<b>Signals:</b> {', '.join(img.get('signals_used') or ['None'])}",
            styles["Body"],
        ))

        # Context
        story.append(Paragraph(f"<b>Camera:</b> {img.get('camera', 'Unknown')}", styles["Body"]))
        if img.get("gps_latitude"):
            story.append(Paragraph(
                f"<b>Coordinates:</b> {img['gps_latitude']:.5f}, {img['gps_longitude']:.5f}",
                styles["Body"],
            ))
        if img.get("landmark_detected"):
            story.append(Paragraph(
                f"<b>Landmark:</b> {img['landmark_detected']}", styles["Body"],
            ))
        story.append(Spacer(1, 6))

    # ── Movement analysis ────────────────────────────────
    story.append(Paragraph("MOVEMENT ANALYSIS", styles["SectionHead"]))
    story.append(Paragraph(mov.get("summary", "N/A"), styles["Body"]))
    if mov.get("detected"):
        story.append(Paragraph(
            f"Distance: {mov.get('total_distance_km', 0):.1f} km &nbsp;|&nbsp; "
            f"Time span: {mov.get('time_span_hours', 'N/A')} hrs &nbsp;|&nbsp; "
            f"Travel modes: {', '.join(mov.get('travel_modes', ['N/A']))}",
            styles["Body"],
        ))
    story.append(Spacer(1, 6))

    # ── Confidence assessment ────────────────────────────
    conf = report.get("confidence_assessment", {})
    story.append(Paragraph("CONFIDENCE ASSESSMENT", styles["SectionHead"]))
    story.append(Paragraph(
        f"Average: {conf.get('average', 0):.0%} &nbsp;|&nbsp; "
        f"Range: {conf.get('min', 0):.0%} – {conf.get('max', 0):.0%} &nbsp;|&nbsp; "
        f"Level: {(conf.get('level') or 'N/A').upper()}",
        styles["Body"],
    ))
    story.append(Spacer(1, 6))

    # ── Locations ────────────────────────────────────────
    locs = report.get("locations_identified", [])
    if locs:
        story.append(Paragraph("LOCATIONS IDENTIFIED", styles["SectionHead"]))
        for loc in locs:
            story.append(Paragraph(f"• {loc.get('address', 'Unknown')}", styles["Body"]))
        story.append(Spacer(1, 6))

    # ── Recommendations ──────────────────────────────────
    recs = report.get("recommendations", [])
    if recs:
        story.append(Paragraph("RECOMMENDATIONS", styles["SectionHead"]))
        for r in recs:
            story.append(Paragraph(f"• {r}", styles["Body"]))

    story.append(Spacer(1, 20))
    story.append(HRFlowable(width="100%", thickness=0.3, color=HexColor("#374151")))
    story.append(Paragraph("— End of Report —", styles["SmallGray"]))

    doc.build(story)
    return buf.getvalue()


def _build_pdf_fallback(report: dict) -> bytes:
    """Generate a minimal valid PDF file from plain text (no external deps)."""
    lines = []
    lines.append("GEOTRACE INTELLIGENCE REPORT")
    lines.append(f"Report ID: {report.get('report_id', 'N/A')}")
    lines.append(f"Session: {report.get('session_id', 'N/A')}")
    lines.append(f"Generated: {report.get('generated_at', 'N/A')}")
    lines.append("")
    lines.append("EXECUTIVE SUMMARY")
    lines.append(report.get("executive_summary", "N/A"))
    lines.append("")
    for img in report.get("image_analyses", []):
        lines.append(f"#{img.get('order','?')} {img.get('filename','unknown')}")
        lines.append(f"  Location: {img.get('location_address','Unknown')}")
        lines.append(f"  Confidence: {img.get('confidence_score',0):.0%}")
        lines.append("")
    mov = report.get("movement_analysis", {})
    lines.append("MOVEMENT: " + mov.get("summary", "N/A"))
    lines.append("")
    lines.append("--- End of Report ---")
    text = "\n".join(lines)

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
