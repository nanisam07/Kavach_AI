"""Integration tests for KAVACH-AI Supervisor and unified 5-agent pipeline."""

from __future__ import annotations

import inspect
import json
import sys
from pathlib import Path
from typing import Any, Dict, List
from unittest.mock import patch

ROOT_DIR = Path(__file__).resolve().parent.parent
if str(ROOT_DIR) not in sys.path:
    sys.path.insert(0, str(ROOT_DIR))

from agents import (
    member1_psychology,
    member2_intelligence,
    member3_verification,
    member4_threat,
    member5_cognitive,
)
from modules.integration import run_full_analysis, validate_answer
from modules.supervisor import Supervisor

EXPECTED_TOP_KEYS = (
    "original_message",
    "psychology",
    "intelligence",
    "kill_chain",
    "verification",
    "threat_assessment",
    "cognitive_protection",
    "agent_status",
)


def _assert_top_structure(result: Dict[str, Any]) -> None:
    json.dumps(result)
    assert set(EXPECTED_TOP_KEYS).issubset(result.keys())
    assert isinstance(result["original_message"], str)
    for key in EXPECTED_TOP_KEYS[1:]:
        assert isinstance(result[key], dict)


def test_integration_signature_and_execution_order() -> None:
    assert list(inspect.signature(run_full_analysis).parameters.keys()) == ["message"]

    call_order: List[str] = []
    orig_psych = member1_psychology.analyze_message
    orig_intel = member2_intelligence.find_similar_scams
    orig_kc = member2_intelligence.build_kill_chain
    orig_ver = member3_verification.verify_message
    orig_threat = member4_threat.assess_threat
    orig_quiz = member5_cognitive.generate_quiz

    def wrap(name: str, fn: Any) -> Any:
        def _inner(*args: Any, **kwargs: Any) -> Any:
            call_order.append(name)
            return fn(*args, **kwargs)

        return _inner

    msg = "Your bank account will be blocked today. Verify your KYC immediately."
    with (
        patch.object(member1_psychology, "analyze_message", wrap("analyze_message", orig_psych)),
        patch.object(member2_intelligence, "find_similar_scams", wrap("find_similar_scams", orig_intel)),
        patch.object(member2_intelligence, "build_kill_chain", wrap("build_kill_chain", orig_kc)),
        patch.object(member3_verification, "verify_message", wrap("verify_message", orig_ver)),
        patch.object(member4_threat, "assess_threat", wrap("assess_threat", orig_threat)),
        patch.object(member5_cognitive, "generate_quiz", wrap("generate_quiz", orig_quiz)),
    ):
        res = Supervisor().run(msg)

    _assert_top_structure(res)
    assert call_order == [
        "analyze_message",
        "find_similar_scams",
        "build_kill_chain",
        "verify_message",
        "assess_threat",
        "generate_quiz",
    ]


def test_core_scam_and_genuine_messages() -> None:
    # 1. Fake bank KYC message
    kyc_msg = "Your bank account will be blocked today. Verify your KYC immediately."
    res_kyc = run_full_analysis(kyc_msg)
    _assert_top_structure(res_kyc)
    assert res_kyc["original_message"] == kyc_msg
    assert res_kyc["psychology"]["risk_level"] == "HIGH"
    assert res_kyc["intelligence"]["matches"][0]["category"] == "Bank KYC Scam"
    assert res_kyc["verification"]["overall_status"] == "UNABLE_TO_VERIFY"
    assert res_kyc["threat_assessment"]["risk_level"] == "HIGH RISK"
    assert all(
        res_kyc["agent_status"][k]["status"] == "SUCCESS"
        for k in Supervisor.EXECUTION_ORDER
    )

    # 2. Fake electricity disconnection message
    elec_msg = "Your electricity connection will be disconnected tonight. Pay immediately."
    res_elec = run_full_analysis(elec_msg)
    _assert_top_structure(res_elec)
    assert res_elec["threat_assessment"]["risk_level"] == "HIGH RISK"
    assert res_elec["intelligence"]["matches"][0]["category"] == "Electricity Disconnection Scam"

    # 3. Fake lottery message
    lot_msg = "Congratulations! You won a lottery. Pay a processing fee to receive your prize."
    res_lot = run_full_analysis(lot_msg)
    _assert_top_structure(res_lot)
    assert res_lot["threat_assessment"]["risk_level"] == "HIGH RISK"
    assert res_lot["intelligence"]["matches"][0]["category"] == "Lottery Scam"

    # 4. Genuine bank transaction
    gen_msg = "Your bank transaction of Rs. 500 was successful."
    res_gen = run_full_analysis(gen_msg)
    _assert_top_structure(res_gen)
    assert res_gen["psychology"]["risk_level"] == "LOW"
    assert res_gen["intelligence"]["matches"] == []
    assert res_gen["threat_assessment"]["risk_level"] == "LOW RISK"

    # 5. Suspicious URL
    url_msg = (
        "Alert: Unusual activity detected on your card. Click http://bit.ly/verify-secure-bank "
        "immediately to sign in to your account."
    )
    res_url = run_full_analysis(url_msg)
    _assert_top_structure(res_url)
    assert res_url["verification"]["overall_status"] == "VERIFIED_SUSPICIOUS"
    assert "http://bit.ly/verify-secure-bank" in res_url["verification"]["indicators"]["urls"]
    assert res_url["threat_assessment"]["risk_level"] == "HIGH RISK"


def test_empty_input_handling() -> None:
    for bad in ("", "   ", None):
        res = run_full_analysis(bad)  # type: ignore[arg-type]
        _assert_top_structure(res)
        assert res["agent_status"]["input_validation"]["status"] == "FAILED"
        for skipped in ("psychology", "intelligence", "kill_chain", "verification"):
            assert res["agent_status"][skipped]["status"] == "SKIPPED"
            assert res[skipped] == {}
        assert res["threat_assessment"]["risk_level"] == "INSUFFICIENT EVIDENCE"
        assert res["agent_status"]["threat_assessment"]["status"] == "SUCCESS"
        assert res["agent_status"]["cognitive_protection"]["status"] == "SUCCESS"


def test_missing_agent_output_and_execution_failure() -> None:
    msg = "Your bank account will be blocked today. Verify your KYC immediately."

    # A. Missing (non-dict) agent output must be flagged and never fabricated
    with patch.object(member3_verification, "verify_message", return_value=None):
        res_missing = run_full_analysis(msg)
    _assert_top_structure(res_missing)
    assert res_missing["verification"] == {}
    assert res_missing["agent_status"]["verification"]["status"] == "FAILED"
    assert res_missing["psychology"]["risk_level"] == "HIGH"
    assert any("verification" in u.lower() for u in res_missing["threat_assessment"]["uncertainties"])

    # B. Agent raising an exception must not crash pipeline; remaining outputs preserved
    with patch.object(
        member1_psychology,
        "analyze_message",
        side_effect=RuntimeError("Simulated Agent 1 crash"),
    ):
        res_fail = run_full_analysis(msg)
    _assert_top_structure(res_fail)
    assert res_fail["psychology"] == {}
    assert res_fail["agent_status"]["psychology"]["status"] == "FAILED"
    assert "Simulated Agent 1 crash" in res_fail["agent_status"]["psychology"]["error"]
    # Other agents still executed and preserved their outputs
    assert res_fail["agent_status"]["intelligence"]["status"] == "SUCCESS"
    assert res_fail["intelligence"]["has_meaningful_match"] is True
    assert res_fail["agent_status"]["kill_chain"]["status"] == "SUCCESS"
    assert res_fail["agent_status"]["verification"]["status"] == "SUCCESS"
    assert any(
        "Simulated Agent 1 crash" in u for u in res_fail["threat_assessment"]["uncertainties"]
    )


def test_quiz_generation_and_validation() -> None:
    msg = "Congratulations! You won a lottery. Pay a processing fee to receive your prize."
    res = run_full_analysis(msg)
    quiz = res["cognitive_protection"]
    correct = quiz["correct_answer"]
    wrong = "A" if correct != "A" else "B"

    right_feedback = validate_answer(quiz, correct)
    assert right_feedback["is_correct"] is True
    assert right_feedback["score"] == 1
    assert right_feedback["percentage"] == 100.0

    wrong_feedback = validate_answer(quiz, wrong)
    assert wrong_feedback["is_correct"] is False
    assert wrong_feedback["score"] == 0
    assert wrong_feedback["percentage"] == 0.0


def print_sample_outputs() -> None:
    scam_msg = (
        "Alert: Unusual activity detected on your card. Click http://bit.ly/verify-secure-bank "
        "immediately to sign in to your account."
    )
    genuine_msg = "Your bank transaction of Rs. 500 was successful."

    print("\n=== FULL PIPELINE SAMPLE 1 (SCAM MESSAGE) ===")
    print(json.dumps(run_full_analysis(scam_msg), indent=2))

    print("\n=== FULL PIPELINE SAMPLE 2 (GENUINE MESSAGE) ===")
    print(json.dumps(run_full_analysis(genuine_msg), indent=2))


def run_all_tests() -> None:
    test_integration_signature_and_execution_order()
    test_core_scam_and_genuine_messages()
    test_empty_input_handling()
    test_missing_agent_output_and_execution_failure()
    test_quiz_generation_and_validation()
    print("ALL INTEGRATION TESTS PASSED SUCCESSFULLY.")
    print_sample_outputs()


if __name__ == "__main__":
    run_all_tests()
