"""Regression and end-to-end OCR tests for SBI & benign bank transaction recognition."""

from __future__ import annotations

import asyncio
import io
import os
import sys

import httpx
from PIL import Image, ImageDraw, ImageFont

sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))

from backend.main import app
from modules.integration import run_full_analysis

ROUTINE_TX_EXPLANATION = (
    "This message appears to be a routine bank transaction notification. "
    "No significant scam indicators were detected."
)


def _assert_all_agents_succeeded(result: dict) -> None:
    for step in (
        "input_validation",
        "psychology",
        "intelligence",
        "kill_chain",
        "verification",
        "threat_assessment",
        "cognitive_protection",
    ):
        assert result["agent_status"][step]["status"] == "SUCCESS", (
            f"Agent step '{step}' failed: {result['agent_status']}"
        )


def test_sbi_and_bank_scenarios() -> None:
    """Verify all 6 required scenarios through the full 5-agent pipeline."""
    # 1. SBI successful transaction notification -> LOW RISK
    sbi_success = (
        "State Bank of India\n"
        "Transaction Successful\n"
        "INR 1,250.00 paid to Amazon India\n"
        "12-May-2026 14:32:10\n"
        "Available Balance: INR 24,500.00\n"
        "Ref No: 412345678901"
    )
    res1 = run_full_analysis(sbi_success)
    _assert_all_agents_succeeded(res1)
    threat1 = res1["threat_assessment"]
    assert threat1["risk_level"] == "LOW RISK"
    assert threat1["summary"] == ROUTINE_TX_EXPLANATION
    assert threat1["is_routine_transaction"] is True
    assert threat1["transaction_details"]["bank_name"] == "State Bank of India (SBI)"
    assert threat1["transaction_details"]["transaction_amount"] == "INR 1,250.00"
    assert threat1["transaction_details"]["merchant_name"] == "Amazon India"
    assert "12-May-2026" in threat1["transaction_details"]["transaction_date"]
    # Must not expose balance or account/ref numbers inside transaction_details
    assert set(threat1["transaction_details"].keys()).issubset(
        {"bank_name", "transaction_amount", "merchant_name", "transaction_date"}
    )
    assert res1["cognitive_protection"].get("question")
    print("[PASS] 1. SBI successful transaction notification -> LOW RISK")

    # 2. SBI account suspension with suspicious link -> HIGH RISK
    sbi_susp = (
        "Dear SBI User, your State Bank of India account will be suspended today! "
        "Click http://sbi-verify-alert.xyz/login immediately to keep your account active."
    )
    res2 = run_full_analysis(sbi_susp)
    _assert_all_agents_succeeded(res2)
    assert res2["threat_assessment"]["risk_level"] == "HIGH RISK"
    assert res2["threat_assessment"]["is_routine_transaction"] is False
    print("[PASS] 2. SBI account suspension with suspicious link -> HIGH RISK")

    # 3. SBI KYC update requiring OTP -> HIGH RISK
    sbi_kyc_otp = (
        "State Bank of India: Your SBI KYC verification has expired. "
        "Update your KYC immediately and share OTP 8472 to avoid account block."
    )
    res3 = run_full_analysis(sbi_kyc_otp)
    _assert_all_agents_succeeded(res3)
    assert res3["threat_assessment"]["risk_level"] == "HIGH RISK"
    assert res3["threat_assessment"]["is_routine_transaction"] is False
    print("[PASS] 3. SBI KYC update requiring OTP -> HIGH RISK")

    # 4. Normal bank balance notification -> LOW RISK
    balance_msg = (
        "Dear SBI Customer, your A/c XX4821 available balance is INR 45,230.00 "
        "as on 12-May-2026. Thank you for banking with State Bank of India."
    )
    res4 = run_full_analysis(balance_msg)
    _assert_all_agents_succeeded(res4)
    assert res4["threat_assessment"]["risk_level"] == "LOW RISK"
    assert res4["threat_assessment"]["is_routine_transaction"] is True
    assert "No significant scam indicators were detected." in res4["threat_assessment"]["summary"]
    print("[PASS] 4. Normal bank balance notification -> LOW RISK")

    # 5. Ambiguous SBI message -> INSUFFICIENT EVIDENCE
    for ambiguous in (
        "Important alert from State Bank of India",
        "SBI notification: check your account status",
        "State Bank of India update regarding your account",
    ):
        res5 = run_full_analysis(ambiguous)
        _assert_all_agents_succeeded(res5)
        assert res5["threat_assessment"]["risk_level"] == "INSUFFICIENT EVIDENCE", (
            f"Expected INSUFFICIENT EVIDENCE for {ambiguous!r}, got {res5['threat_assessment']}"
        )
        assert res5["threat_assessment"]["is_routine_transaction"] is False
    print("[PASS] 5. Ambiguous SBI message -> INSUFFICIENT EVIDENCE")

    # 6. Normal non-SBI transaction notification -> LOW RISK
    hdfc_success = (
        "HDFC Bank: INR 1,499.00 debited from A/c XX4821 on 12-May-2026 14:32:10 IST "
        "towards AMAZON INDIA. Avl Bal: INR 48,250.75."
    )
    res6 = run_full_analysis(hdfc_success)
    _assert_all_agents_succeeded(res6)
    threat6 = res6["threat_assessment"]
    assert threat6["risk_level"] == "LOW RISK"
    assert threat6["summary"] == ROUTINE_TX_EXPLANATION
    assert threat6["is_routine_transaction"] is True
    assert threat6["transaction_details"]["bank_name"] == "HDFC Bank"
    assert threat6["transaction_details"]["transaction_amount"] == "INR 1,499.00"
    assert threat6["transaction_details"]["merchant_name"] == "AMAZON INDIA"
    print("[PASS] 6. Normal non-SBI transaction notification -> LOW RISK")


async def _run_ocr_screenshot_e2e() -> None:
    """Render a synthetic SBI transaction screenshot and verify OCR -> /api/analyze -> LOW RISK."""
    img = Image.new("RGB", (920, 420), "white")
    draw = ImageDraw.Draw(img)
    try:
        font = ImageFont.truetype("arial.ttf", 28)
    except Exception:
        font = ImageFont.load_default()

    lines = [
        "State Bank of India",
        "Transaction Successful",
        "INR 1,250.00",
        "Paid to Amazon India",
        "12 May 2026, 02:35 PM",
        "Available Balance: INR 24,500.00",
    ]
    y = 35
    for line in lines:
        draw.text((40, y), line, fill="black", font=font)
        y += 55

    buf = io.BytesIO()
    img.save(buf, format="PNG")
    buf.seek(0)

    transport = httpx.ASGITransport(app=app)
    async with httpx.AsyncClient(transport=transport, base_url="http://test") as client:
        # Neutral filename 'upload_01.png' verifies zero dependence on image filename
        ocr_resp = await client.post(
            "/api/ocr",
            files={"file": ("upload_01.png", buf.getvalue(), "image/png")},
        )
        assert ocr_resp.status_code == 200
        ocr_data = ocr_resp.json()
        assert ocr_data["has_text"] is True

        analyze_resp = await client.post(
            "/api/analyze",
            json={"message": ocr_data["extracted_text"]},
        )
        assert analyze_resp.status_code == 200
        payload = analyze_resp.json()
        assert payload["threat_assessment"]["risk_level"] == "LOW RISK"
        assert payload["threat_assessment"]["is_routine_transaction"] is True
        assert payload["threat_assessment"]["summary"] == ROUTINE_TX_EXPLANATION
        assert payload["threat_assessment"]["transaction_details"]["bank_name"] == "State Bank of India (SBI)"
        print("[PASS] OCR Screenshot E2E (upload_01.png -> OCR -> /api/analyze) -> LOW RISK")


if __name__ == "__main__":
    test_sbi_and_bank_scenarios()
    asyncio.run(_run_ocr_screenshot_e2e())
    print("ALL SBI TRANSACTION RECOGNITION TESTS PASSED SUCCESSFULLY.")
