"""In-memory screenshot OCR extraction for KAVACH-AI.

Processes uploaded image bytes entirely in memory without storing screenshots
on disk or exposing uploaded files publicly.
"""

from __future__ import annotations

import io
from typing import Any, Dict, List, Optional

import numpy as np
from PIL import Image, ImageOps, UnidentifiedImageError

try:
    from rapidocr_onnxruntime import RapidOCR
except Exception:  # pragma: no cover - optional runtime guard
    RapidOCR = None  # type: ignore[assignment]

ALLOWED_CONTENT_TYPES = {
    "image/png",
    "image/jpeg",
    "image/jpg",
    "image/webp",
    "image/bmp",
    "image/tiff",
}

MAX_UPLOAD_BYTES = 10 * 1024 * 1024  # 10 MB

_OCR_ENGINE: Optional[Any] = None


def is_ocr_available() -> bool:
    """Return True if RapidOCR is importable."""
    return RapidOCR is not None


def _get_ocr_engine() -> Any:
    global _OCR_ENGINE
    if RapidOCR is None:
        raise RuntimeError("Local OCR engine (rapidocr-onnxruntime) is not installed.")
    if _OCR_ENGINE is None:
        _OCR_ENGINE = RapidOCR()
    return _OCR_ENGINE


def extract_text_from_image_bytes(image_bytes: bytes, filename: str = "upload") -> Dict[str, Any]:
    """Extract readable text from image bytes completely in memory."""
    if not image_bytes:
        raise ValueError("Uploaded file is empty.")
    if len(image_bytes) > MAX_UPLOAD_BYTES:
        raise ValueError("Uploaded image exceeds the 10 MB maximum file size.")

    try:
        with Image.open(io.BytesIO(image_bytes)) as raw_img:
            normalized = ImageOps.exif_transpose(raw_img).convert("RGB")
            img_array = np.array(normalized)
    except (UnidentifiedImageError, OSError) as exc:
        raise ValueError("Uploaded file is not a valid supported image.") from exc

    engine = _get_ocr_engine()
    ocr_result, _ = engine(img_array)

    lines: List[str] = []
    confidences: List[float] = []
    if ocr_result:
        for item in ocr_result:
            if isinstance(item, (list, tuple)) and len(item) >= 3:
                text_line = str(item[1]).strip()
                if text_line:
                    lines.append(text_line)
                    try:
                        confidences.append(float(item[2]))
                    except (TypeError, ValueError):
                        pass

    extracted_text = "\n".join(lines).strip()
    avg_confidence = round(sum(confidences) / len(confidences), 4) if confidences else 0.0

    return {
        "extracted_text": extracted_text,
        "line_count": len(lines),
        "confidence": avg_confidence,
        "has_text": bool(extracted_text),
        "filename": filename,
        "warning": (
            None
            if extracted_text
            else "No readable text was detected in this screenshot. You may type or edit text manually."
        ),
    }
