"""FastAPI backend endpoint tests for KAVACH-AI."""

from __future__ import annotations

import asyncio
import io
import sys
from pathlib import Path

import httpx
from PIL import Image, ImageDraw, ImageFont

ROOT_DIR = Path(__file__).resolve().parent.parent
if str(ROOT_DIR) not in sys.path:
    sys.path.insert(0, str(ROOT_DIR))

from backend.main import app


async def _run_api_checks() -> None:
    transport = httpx.ASGITransport(app=app)
    async with httpx.AsyncClient(transport=transport, base_url="http://test") as client:
        # 1. Health endpoint
        resp = await client.get("/api/health")
        assert resp.status_code == 200
        data = resp.json()
        assert data["status"] == "healthy"
        assert data["agents_available"] is True
        assert data["persistent_history"] is False
        assert len(data["agents"]) == 5

        # 2. Empty input rejected cleanly
        empty_resp = await client.post("/api/analyze", json={"message": "   "})
        assert empty_resp.status_code == 400

        # 3. Suspicious message
        scam_resp = await client.post(
            "/api/analyze",
            json={"message": "Your bank account will be blocked today. Verify your KYC immediately."},
        )
        assert scam_resp.status_code == 200
        scam_data = scam_resp.json()
        assert scam_data["threat_assessment"]["risk_level"] == "HIGH RISK"
        assert scam_data["psychology"]["risk_level"] == "HIGH"
        assert scam_data["agent_status"]["threat_assessment"]["status"] == "SUCCESS"

        # 4. Genuine message
        gen_resp = await client.post(
            "/api/analyze",
            json={"message": "Your bank transaction of Rs. 500 was successful."},
        )
        assert gen_resp.status_code == 200
        gen_data = gen_resp.json()
        assert gen_data["threat_assessment"]["risk_level"] == "LOW RISK"

        # 5. Quiz validation via API
        quiz = scam_data["cognitive_protection"]
        val_resp = await client.post(
            "/api/quiz/validate",
            json={"quiz": quiz, "selected_answer": quiz["correct_answer"]},
        )
        assert val_resp.status_code == 200
        assert val_resp.json()["is_correct"] is True
        assert val_resp.json()["score"] == 1

        # 6. OCR endpoint
        img = Image.new("RGB", (900, 180), "white")
        draw = ImageDraw.Draw(img)
        try:
            font = ImageFont.truetype("arial.ttf", 36)
        except Exception:
            font = ImageFont.load_default()
        draw.text((30, 60), "Your bank account will be blocked today.", fill="black", font=font)

        buf = io.BytesIO()
        img.save(buf, format="PNG")
        buf.seek(0)

        ocr_resp = await client.post(
            "/api/ocr",
            files={"file": ("screenshot.png", buf.getvalue(), "image/png")},
        )
        assert ocr_resp.status_code == 200
        ocr_data = ocr_resp.json()
        assert ocr_data["has_text"] is True
        assert "bank account" in ocr_data["extracted_text"].lower()

        # 7. Unsupported file type check
        bad_resp = await client.post(
            "/api/ocr",
            files={"file": ("notes.txt", b"hello", "text/plain")},
        )
        assert bad_resp.status_code == 415

        # 8. Real-time SSE streaming endpoint (/api/analyze/stream)
        import json as _json

        stream_events = []
        async with client.stream(
            "POST",
            "/api/analyze/stream",
            json={"message": "Your bank account will be blocked today. Verify your KYC immediately."},
        ) as stream_resp:
            assert stream_resp.status_code == 200
            async for line in stream_resp.aiter_lines():
                if line.startswith("data: "):
                    stream_events.append(_json.loads(line[6:]))

        steps_seen = [ev.get("step") for ev in stream_events]
        assert "input_validation" in steps_seen
        assert "psychology" in steps_seen
        assert "intelligence" in steps_seen
        assert "kill_chain" in steps_seen
        assert "verification" in steps_seen
        assert "threat_assessment" in steps_seen
        assert "cognitive_protection" in steps_seen
        assert stream_events[-1]["event"] == "pipeline_completed"
        assert stream_events[-1]["result"]["threat_assessment"]["risk_level"] == "HIGH RISK"


if __name__ == "__main__":
    asyncio.run(_run_api_checks())
    print("ALL FASTAPI BACKEND TESTS PASSED SUCCESSFULLY.")
