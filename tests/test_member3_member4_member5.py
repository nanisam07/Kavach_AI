"""Tests for KAVACH-AI Agents 3 (Verification), 4 (Threat), and 5 (Cognitive)."""

from __future__ import annotations

import inspect
import json
import sys
from pathlib import Path
from typing import Any, Dict, Tuple

ROOT_DIR = Path(__file__).resolve().parent.parent
if str(ROOT_DIR) not in sys.path:
    sys.path.insert(0, str(ROOT_DIR))

from agents import (
    analyze_message,
    assess_threat,
    build_kill_chain,
    find_similar_scams,
    generate_quiz,
    validate_answer,
    verify_message,
)
from agents.member3_verification import VALID_VERIFICATION_STATUSES
from agents.member4_threat import VALID_THREAT_LEVELS


def _run_pipeline(text: str) -> Tuple[Dict[str, Any], Dict[str, Any], Dict[str, Any], Dict[str, Any], Dict[str, Any], Dict[str, Any]]:
    psych = analyze_message(text)
    intel = find_similar_scams(text)
    kc = build_kill_chain(text)
    ver = verify_message(text)
    threat = assess_threat(psych, intel, kc, ver)
    quiz = generate_quiz(text, threat, psych, intel, ver)
    return psych, intel, kc, ver, threat, quiz


def _assert_verification_contract(ver: Dict[str, Any], original_text: str) -> None:
    json.dumps(ver)
    assert set(["indicators", "findings", "overall_status", "summary", "limitations"]).issubset(ver.keys())
    assert ver["overall_status"] in VALID_VERIFICATION_STATUSES
    indicators = ver["indicators"]
    assert set(["urls", "domains", "phone_numbers", "email_addresses"]).issubset(indicators.keys())
    for url in indicators["urls"]:
        assert url in original_text, f"Fabricated URL '{url}' not in input"
    for phone in indicators["phone_numbers"]:
        assert phone in original_text, f"Fabricated phone '{phone}' not in input"
    for email in indicators["email_addresses"]:
        assert email in original_text, f"Fabricated email '{email}' not in input"
    assert isinstance(ver["limitations"], list) and len(ver["limitations"]) >= 1
    assert any("reputation" in lim.lower() or "unavailable" in lim.lower() for lim in ver["limitations"])


def _assert_threat_contract(threat: Dict[str, Any]) -> None:
    json.dumps(threat)
    assert set(
        [
            "risk_level",
            "summary",
            "supporting_evidence",
            "confidence",
            "uncertainties",
            "recommended_actions",
        ]
    ).issubset(threat.keys())
    assert threat["risk_level"] in VALID_THREAT_LEVELS
    assert isinstance(threat["supporting_evidence"], list)
    assert isinstance(threat["uncertainties"], list)
    assert isinstance(threat["recommended_actions"], list) and len(threat["recommended_actions"]) >= 1
    assert 0.0 <= float(threat["confidence"]) <= 1.0


def _assert_quiz_contract(quiz: Dict[str, Any]) -> None:
    json.dumps(quiz)
    assert set(["question", "options", "correct_answer", "explanation", "learning_point"]).issubset(quiz.keys())
    assert isinstance(quiz["question"], str) and len(quiz["question"]) > 0
    assert isinstance(quiz["options"], list) and 3 <= len(quiz["options"]) <= 4
    assert quiz["correct_answer"] in ("A", "B", "C", "D")
    assert isinstance(quiz["explanation"], str) and len(quiz["explanation"]) > 0
    assert isinstance(quiz["learning_point"], str) and len(quiz["learning_point"]) > 0


def test_public_signatures() -> None:
    assert list(inspect.signature(verify_message).parameters.keys()) == ["text"]
    assert list(inspect.signature(assess_threat).parameters.keys()) == [
        "psychology",
        "intelligence",
        "kill_chain",
        "verification",
    ]
    assert list(inspect.signature(generate_quiz).parameters.keys()) == [
        "message",
        "threat_assessment",
        "psychology",
        "intelligence",
        "verification",
    ]
    assert list(inspect.signature(validate_answer).parameters.keys()) == [
        "quiz",
        "selected_answer",
    ]


def test_ten_scenarios() -> None:
    # 1. Fake bank KYC message (no URL or OTP in text)
    msg1 = "Your bank account will be blocked today. Verify your KYC immediately."
    _, _, kc1, ver1, threat1, quiz1 = _run_pipeline(msg1)
    _assert_verification_contract(ver1, msg1)
    _assert_threat_contract(threat1)
    _assert_quiz_contract(quiz1)
    assert ver1["overall_status"] == "UNABLE_TO_VERIFY"
    assert threat1["risk_level"] == "HIGH RISK"
    assert any("credential theft" in u.lower() or "kyc" in u.lower() for u in threat1["uncertainties"])
    # Quiz must not fabricate OTPs or URLs that were absent from msg1
    assert "otp" not in quiz1["question"].lower()
    assert "http" not in quiz1["question"].lower()

    # 2. Fake electricity disconnection message
    msg2 = "Your electricity connection will be disconnected tonight. Pay immediately."
    _, _, _, ver2, threat2, quiz2 = _run_pipeline(msg2)
    _assert_verification_contract(ver2, msg2)
    _assert_threat_contract(threat2)
    _assert_quiz_contract(quiz2)
    assert ver2["overall_status"] == "UNABLE_TO_VERIFY"
    assert threat2["risk_level"] == "HIGH RISK"
    assert "electricity" in quiz2["question"].lower()

    # 3. Fake lottery message
    msg3 = "Congratulations! You won a lottery. Pay a processing fee to receive your prize."
    _, _, _, ver3, threat3, quiz3 = _run_pipeline(msg3)
    _assert_verification_contract(ver3, msg3)
    _assert_threat_contract(threat3)
    _assert_quiz_contract(quiz3)
    assert threat3["risk_level"] == "HIGH RISK"
    assert "lottery" in quiz3["question"].lower() or "prize" in quiz3["question"].lower()

    # 4. Genuine bank transaction notification -> LOW RISK
    msg4 = "Your bank transaction of Rs. 500 was successful."
    _, _, _, ver4, threat4, quiz4 = _run_pipeline(msg4)
    _assert_verification_contract(ver4, msg4)
    _assert_threat_contract(threat4)
    _assert_quiz_contract(quiz4)
    assert ver4["indicators"]["phone_numbers"] == []
    assert ver4["overall_status"] == "UNABLE_TO_VERIFY"
    assert threat4["risk_level"] == "LOW RISK"

    # 5. Message containing a suspicious URL
    msg5 = (
        "Alert: Unusual activity detected on your card. Click http://bit.ly/verify-secure-bank "
        "immediately to sign in to your account."
    )
    _, _, _, ver5, threat5, quiz5 = _run_pipeline(msg5)
    _assert_verification_contract(ver5, msg5)
    _assert_threat_contract(threat5)
    _assert_quiz_contract(quiz5)
    assert "http://bit.ly/verify-secure-bank" in ver5["indicators"]["urls"]
    assert "bit.ly" in ver5["indicators"]["domains"]
    assert ver5["overall_status"] == "VERIFIED_SUSPICIOUS"
    assert threat5["risk_level"] == "HIGH RISK"
    assert "http://bit.ly/verify-secure-bank" in quiz5["question"]

    # 6. Message without technical indicators (and unfamiliar domain test: not treated as fraud proof)
    msg6 = "Please review your monthly statement when convenient."
    _, _, _, ver6, threat6, _ = _run_pipeline(msg6)
    _assert_verification_contract(ver6, msg6)
    _assert_threat_contract(threat6)
    assert ver6["overall_status"] == "UNABLE_TO_VERIFY"
    assert ver6["indicators"] == {
        "urls": [],
        "domains": [],
        "phone_numbers": [],
        "email_addresses": [],
    }
    assert threat6["risk_level"] == "LOW RISK"

    # Unfamiliar HTTPS domain without strong red flags -> NO_SUSPICIOUS_EVIDENCE_FOUND, not proof of fraud
    ver_unfamiliar = verify_message("Check our portal at https://acmeshop-orders.com for updates.")
    assert ver_unfamiliar["overall_status"] == "NO_SUSPICIOUS_EVIDENCE_FOUND"
    assert "acmeshop-orders.com" in ver_unfamiliar["indicators"]["domains"]

    # 7. Ambiguous customer support message
    msg7 = (
        "Hello, this is customer support regarding your recent inquiry. "
        "Please reply with details to confirm your address or call +91-9876543210."
    )
    _, _, _, ver7, threat7, quiz7 = _run_pipeline(msg7)
    _assert_verification_contract(ver7, msg7)
    _assert_threat_contract(threat7)
    _assert_quiz_contract(quiz7)
    assert "+91-9876543210" in ver7["indicators"]["phone_numbers"]
    assert ver7["overall_status"] == "NO_SUSPICIOUS_EVIDENCE_FOUND"
    assert threat7["risk_level"] == "MEDIUM RISK"

    # 8. Empty / invalid inputs
    for bad in ("", "   ", None):
        ver_empty = verify_message(bad)  # type: ignore[arg-type]
        _assert_verification_contract(ver_empty, "")
        assert ver_empty["overall_status"] == "UNABLE_TO_VERIFY"
        assert "error" in ver_empty

    quiz_empty = generate_quiz("", None, None, None, None)
    _assert_quiz_contract(quiz_empty)

    # 9. Missing evidence & similarity-only conflict
    threat_missing = assess_threat(None, None, None, None)
    _assert_threat_contract(threat_missing)
    assert threat_missing["risk_level"] == "INSUFFICIENT EVIDENCE"
    assert len(threat_missing["uncertainties"]) >= 1

    # Similarity alone without manipulation, kill-chain, or technical evidence must not yield HIGH RISK
    sim_only_intel = {
        "similarity_threshold": 0.25,
        "has_meaningful_match": True,
        "matches": [
            {
                "id": "SCAM-001",
                "title": "Bank KYC Expiry & Account Block Scam",
                "category": "Bank KYC Scam",
                "similarity_score": 0.55,
            }
        ],
    }
    clean_psych = {"risk_level": "LOW", "manipulation_spans": [], "verification_steps": []}
    clean_kc = {
        "stages": [
            {"stage": "Hook", "status": "NOT_DETECTED", "evidence": [], "explanation": ""},
            {"stage": "Trust Building", "status": "NOT_DETECTED", "evidence": [], "explanation": ""},
            {"stage": "Credential Theft", "status": "NOT_DETECTED", "evidence": [], "explanation": ""},
            {"stage": "Financial Exploitation", "status": "NOT_DETECTED", "evidence": [], "explanation": ""},
        ]
    }
    clean_ver = verify_message("Neutral message")
    threat_conflict = assess_threat(clean_psych, sim_only_intel, clean_kc, clean_ver)
    _assert_threat_contract(threat_conflict)
    assert threat_conflict["risk_level"] == "INSUFFICIENT EVIDENCE"
    assert any("conflicting evidence" in u.lower() for u in threat_conflict["uncertainties"])

    # 10. Quiz answer validation (deterministic)
    correct_letter = quiz1["correct_answer"]
    wrong_letter = "A" if correct_letter != "A" else "B"

    res_ok = validate_answer(quiz1, correct_letter)
    json.dumps(res_ok)
    assert res_ok["is_correct"] is True
    assert res_ok["score"] == 1
    assert res_ok["percentage"] == 100.0

    res_lower = validate_answer(quiz1, correct_letter.lower() + ".")
    assert res_lower["is_correct"] is True
    assert res_lower["score"] == 1

    full_correct_opt = next(o for o in quiz1["options"] if o.startswith(f"{correct_letter}."))
    res_full = validate_answer(quiz1, full_correct_opt)
    assert res_full["is_correct"] is True

    res_wrong = validate_answer(quiz1, wrong_letter)
    assert res_wrong["is_correct"] is False
    assert res_wrong["score"] == 0
    assert res_wrong["percentage"] == 0.0

    res_invalid_choice = validate_answer(quiz1, "Z")
    assert res_invalid_choice["is_correct"] is False
    assert res_invalid_choice["score"] == 0
    assert "error" in res_invalid_choice

    res_invalid_quiz = validate_answer(None, "C")
    assert res_invalid_quiz["is_correct"] is False
    assert "error" in res_invalid_quiz


def print_sample_outputs() -> None:
    samples = [
        (
            "SUSPICIOUS URL MESSAGE",
            "Alert: Unusual activity detected on your card. Click http://bit.ly/verify-secure-bank immediately to sign in to your account.",
        ),
        (
            "FAKE BANK KYC MESSAGE",
            "Your bank account will be blocked today. Verify your KYC immediately.",
        ),
        (
            "GENUINE MESSAGE",
            "Your bank transaction of Rs. 500 was successful.",
        ),
    ]
    for label, msg in samples:
        _, _, _, ver, threat, quiz = _run_pipeline(msg)
        val = validate_answer(quiz, quiz["correct_answer"])
        print(f"\n=== {label}: {msg} ===")
        print("Agent 3 (verify_message):")
        print(json.dumps(ver, indent=2))
        print("Agent 4 (assess_threat):")
        print(json.dumps(threat, indent=2))
        print("Agent 5 (generate_quiz):")
        print(json.dumps(quiz, indent=2))
        print("Agent 5 (validate_answer):")
        print(json.dumps(val, indent=2))


def run_all_tests() -> None:
    test_public_signatures()
    test_ten_scenarios()
    print("ALL MEMBER 3, 4, 5 TESTS PASSED SUCCESSFULLY.")
    print_sample_outputs()


if __name__ == "__main__":
    run_all_tests()
