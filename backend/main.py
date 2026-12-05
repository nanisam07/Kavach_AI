"""FastAPI backend exposing the KAVACH-AI five-agent pipeline."""

from __future__ import annotations

import asyncio
import json
import os
from datetime import datetime, timezone
from typing import Any, AsyncGenerator, Dict

from fastapi import FastAPI, File, HTTPException, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import StreamingResponse
from pydantic import BaseModel

from backend.ocr import (
    ALLOWED_CONTENT_TYPES,
    MAX_UPLOAD_BYTES,
    extract_text_from_image_bytes,
    is_ocr_available,
)
from modules.integration import run_full_analysis, stream_full_analysis, validate_answer

APP_VERSION = "1.0.0"


class AnalyzeRequest(BaseModel):
    message: str


class QuizValidateRequest(BaseModel):
    quiz: Dict[str, Any]
    selected_answer: str


def _get_cors_origins() -> list[str]:
    raw = os.getenv(
        "CORS_ORIGINS",
        "http://localhost:5173,http://127.0.0.1:5173,http://localhost:4173,http://127.0.0.1:4173",
    )
    return [origin.strip() for origin in raw.split(",") if origin.strip()]


app = FastAPI(
    title="KAVACH-AI Threat Intelligence API",
    version=APP_VERSION,
    description="Five-agent cyber threat investigation, technical verification, and cognitive protection API.",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=_get_cors_origins(),
    allow_credentials=True,
    allow_methods=["GET", "POST", "OPTIONS"],
    allow_headers=["*"],
)


@app.get("/api/health")
def health_check() -> Dict[str, Any]:
    """Report real backend, agent pipeline, and OCR readiness."""
    return {
        "status": "healthy",
        "service": "KAVACH-AI Backend",
        "version": APP_VERSION,
        "timestamp": datetime.now(timezone.utc).isoformat(),
        "agents_available": True,
        "ocr_available": is_ocr_available(),
        "persistent_history": False,
        "streaming_supported": True,
        "agents": [
            {"id": "agent-01", "name": "Psychological Intelligence", "status": "ready"},
            {"id": "agent-02", "name": "Scam Intelligence", "status": "ready"},
            {"id": "agent-03", "name": "Evidence Verification", "status": "ready"},
            {"id": "agent-04", "name": "Threat Assessment", "status": "ready"},
            {"id": "agent-05", "name": "Cognitive Protection", "status": "ready"},
        ],
    }


@app.post("/api/analyze")
def analyze_endpoint(payload: AnalyzeRequest) -> Dict[str, Any]:
    """Run the complete five-agent KAVACH-AI investigation pipeline."""
    message = payload.message if isinstance(payload.message, str) else ""
    if not message.strip():
        raise HTTPException(
            status_code=400,
            detail="Please provide a non-empty message to investigate.",
        )

    return run_full_analysis(message)


@app.post("/api/analyze/stream")
async def analyze_stream_endpoint(payload: AnalyzeRequest) -> StreamingResponse:
    """Stream real-time five-agent execution lifecycle events over Server-Sent Events (SSE)."""
    message = payload.message if isinstance(payload.message, str) else ""
    if not message.strip():
        raise HTTPException(
            status_code=400,
            detail="Please provide a non-empty message to investigate.",
        )

    loop = asyncio.get_running_loop()
    queue: asyncio.Queue[Dict[str, Any] | None] = asyncio.Queue()

    def _emit_to_queue(event_payload: Dict[str, Any]) -> None:
        loop.call_soon_threadsafe(queue.put_nowait, event_payload)

    async def _run_pipeline() -> None:
        try:
            await asyncio.to_thread(stream_full_analysis, message, _emit_to_queue)
        finally:
            loop.call_soon_threadsafe(queue.put_nowait, None)

    async def _event_stream() -> AsyncGenerator[str, None]:
        worker = asyncio.create_task(_run_pipeline())
        try:
            while True:
                item = await queue.get()
                if item is None:
                    break
                yield f"data: {json.dumps(item)}\n\n"
        finally:
            if not worker.done():
                worker.cancel()

    return StreamingResponse(
        _event_stream(),
        media_type="text/event-stream",
        headers={
            "Cache-Control": "no-cache",
            "Connection": "keep-alive",
            "X-Accel-Buffering": "no",
        },
    )


@app.post("/api/ocr")
async def ocr_endpoint(file: UploadFile = File(...)) -> Dict[str, Any]:
    """Extract text from an uploaded screenshot strictly in memory."""
    content_type = (file.content_type or "").lower()
    if content_type and content_type not in ALLOWED_CONTENT_TYPES:
        raise HTTPException(
            status_code=415,
            detail="Unsupported image format. Accepted types: PNG, JPG, JPEG, WEBP, BMP, TIFF.",
        )

    raw_bytes = await file.read(MAX_UPLOAD_BYTES + 1)
    if len(raw_bytes) > MAX_UPLOAD_BYTES:
        raise HTTPException(
            status_code=413,
            detail="Uploaded screenshot exceeds the 10 MB limit.",
        )

    try:
        return extract_text_from_image_bytes(raw_bytes, filename=file.filename or "screenshot")
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
    except RuntimeError as exc:
        raise HTTPException(status_code=503, detail=str(exc)) from exc


@app.post("/api/quiz/validate")
def quiz_validate_endpoint(payload: QuizValidateRequest) -> Dict[str, Any]:
    """Deterministically validate a user's Cognitive Protection quiz answer."""
    if not isinstance(payload.quiz, dict) or not payload.quiz.get("correct_answer"):
        raise HTTPException(
            status_code=400,
            detail="A valid quiz payload with 'correct_answer' is required.",
        )
    return validate_answer(payload.quiz, payload.selected_answer)
