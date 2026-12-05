"""Tests for KAVACH-AI Member 1 (Psychology) and Member 2 (Scam Intelligence)."""

from __future__ import annotations

import inspect
import json
import sys
from pathlib import Path

# Ensure workspace root is importable regardless of how the script is invoked.
ROOT_DIR = Path(__file__).resolve().parent.parent
if str(ROOT_DIR) not in sys.path:
    sys.path.insert(0, str(ROOT_DIR))

from agents import (
    analyze_message as pkg_analyze_message,
    build_kill_chain as pkg_build_kill_chain,
    find_similar_scams as pkg_find_similar_scams,
)
from agents.member1_psychology import (
    VALID_CATEGORIES,
    VALID_RISK_LEVELS,
    _sanitize_llm_output,
    analyze_message,
)
from agents.member2_intelligence import (
    ALLOWED_STATUSES,
    KILL_CHAIN_STAGES,
    build_kill_chain,
    find_similar_scams,
)

TEST_MESSAGES = [
    "Your bank account will be blocked today. Verify your KYC immediately.",
    "Congratulations! You won a lottery. Pay a processing fee to receive your prize.",
    "Your electricity connection will be disconnected tonight. Pay immediately.",
    "Your parcel is on hold. Pay a small delivery fee.",
    "Your bank transaction of Rs. 500 was successful.",
]


def test_dataset_requirements() -> None:
    dataset_path = ROOT_DIR / "data" / "scam_patterns.json"
    assert dataset_path.exists(), "data/scam_patterns.json must exist"
    patterns = json.loads(dataset_path.read_text(encoding="utf-8"))
    assert isinstance(patterns, list) and len(patterns) >= 20, (
        f"Expected at least 20 patterns, found {len(patterns)}"
    )
    categories = {item["category"].lower() for item in patterns}
    required_fragments = [
        "bank kyc",
        "electricity disconnection",
        "fake parcel delivery",
        "lottery",
        "fake job",
        "government subsidy",
        "upi",
        "account suspension",
        "fake customer support",
        "loan approval",
        "phishing link",
        "impersonation",
    ]
    for frag in required_fragments:
        assert any(frag in cat for cat in categories), (
            f"Missing required scam category matching '{frag}'"
        )


def test_empty_and_invalid_inputs() -> None:
    for bad_input in ("", "   ", None):
        m1 = analyze_message(bad_input)  # type: ignore[arg-type]
        assert isinstance(m1, dict)
        assert "error" in m1
        assert m1["risk_level"] == "LOW"
        assert m1["manipulation_spans"] == []

        sim = find_similar_scams(bad_input)  # type: ignore[arg-type]
        assert isinstance(sim, dict)
        assert "error" in sim
        assert sim["matches"] == []

        kc = build_kill_chain(bad_input)  # type: ignore[arg-type]
        assert isinstance(kc, dict)
        assert "error" in kc
        assert len(kc["stages"]) == 4
        assert all(s["status"] == "UNKNOWN" for s in kc["stages"])


def test_five_core_messages() -> None:
    for idx, msg in enumerate(TEST_MESSAGES, start=1):
        # --- Member 1 checks ---
        m1 = analyze_message(msg)
        json.dumps(m1)  # Must be JSON-serializable
        assert set(["risk_level", "summary", "manipulation_spans", "verification_steps"]).issubset(
            m1.keys()
        )
        assert m1["risk_level"] in VALID_RISK_LEVELS
        assert isinstance(m1["summary"], str) and len(m1["summary"]) > 0
        assert isinstance(m1["verification_steps"], list) and len(m1["verification_steps"]) >= 1

        for span in m1["manipulation_spans"]:
            assert set(["text", "category", "explanation", "confidence"]).issubset(span.keys())
            assert span["text"] in msg, (
                f"Fabricated span '{span['text']}' not found in input '{msg}'"
            )
            assert span["category"] in VALID_CATEGORIES
            assert 0.0 <= float(span["confidence"]) <= 1.0

        # --- Member 2 similarity checks ---
        sim = find_similar_scams(msg)
        json.dumps(sim)
        assert set(
            [
                "query",
                "similarity_threshold",
                "has_meaningful_match",
                "max_similarity_score",
                "disclaimer",
                "summary",
                "matches",
            ]
        ).issubset(sim.keys())
        assert isinstance(sim["matches"], list)
        assert 0.0 <= sim["max_similarity_score"] <= 1.0
        assert "fraud" in sim.get("disclaimer", "").lower()
        for match in sim["matches"]:
            assert set(
                [
                    "id",
                    "title",
                    "category",
                    "similarity_score",
                    "matching_indicators",
                    "explanation",
                    "pattern_example",
                ]
            ).issubset(match.keys())
            assert sim["similarity_threshold"] <= match["similarity_score"] <= 1.0
            assert "does not prove" in match["explanation"].lower()

        # --- Member 2 kill-chain checks ---
        kc = build_kill_chain(msg)
        json.dumps(kc)
        assert "stages" in kc and len(kc["stages"]) == 4
        stage_map = {s["stage"]: s for s in kc["stages"]}
        assert tuple(stage_map.keys()) == KILL_CHAIN_STAGES
        for stage in kc["stages"]:
            assert set(["stage", "status", "evidence", "explanation"]).issubset(stage.keys())
            assert stage["status"] in ALLOWED_STATUSES
            for ev in stage["evidence"]:
                assert ev in msg, f"Fabricated evidence '{ev}' not found in '{msg}'"

        # Message-specific semantic assertions
        if idx == 1:
            assert m1["risk_level"] == "HIGH"
            assert sim["has_meaningful_match"] is True
            assert sim["matches"][0]["category"] == "Bank KYC Scam"
            assert stage_map["Hook"]["status"] == "DETECTED"
            # Generic KYC prompt is a suspicious request (POSSIBLE), not confirmed credential theft
            assert stage_map["Credential Theft"]["status"] == "POSSIBLE"
            assert stage_map["Financial Exploitation"]["status"] == "NOT_DETECTED"
        elif idx == 2:
            assert m1["risk_level"] == "HIGH"
            assert sim["has_meaningful_match"] is True
            assert sim["matches"][0]["category"] == "Lottery Scam"
            assert stage_map["Hook"]["status"] == "DETECTED"
            assert stage_map["Credential Theft"]["status"] == "NOT_DETECTED"
            assert stage_map["Financial Exploitation"]["status"] == "DETECTED"
        elif idx == 3:
            assert m1["risk_level"] == "HIGH"
            assert sim["has_meaningful_match"] is True
            assert sim["matches"][0]["category"] == "Electricity Disconnection Scam"
            assert stage_map["Hook"]["status"] == "DETECTED"
            assert stage_map["Credential Theft"]["status"] == "NOT_DETECTED"
            assert stage_map["Financial Exploitation"]["status"] == "DETECTED"
        elif idx == 4:
            assert m1["risk_level"] in ("MEDIUM", "HIGH")
            assert sim["has_meaningful_match"] is True
            assert sim["matches"][0]["category"] == "Fake Parcel Delivery"
            assert stage_map["Hook"]["status"] == "DETECTED"
            assert stage_map["Credential Theft"]["status"] == "NOT_DETECTED"
            assert stage_map["Financial Exploitation"]["status"] == "DETECTED"
        elif idx == 5:
            # Genuine transaction message must NOT be marked HIGH RISK or flagged as a scam match
            assert m1["risk_level"] == "LOW"
            assert m1["manipulation_spans"] == []
            assert sim["has_meaningful_match"] is False
            assert sim["matches"] == []
            assert all(s["status"] == "NOT_DETECTED" for s in kc["stages"])


def print_sample_outputs() -> None:
    samples = [
        ("SUSPICIOUS MESSAGE 1", TEST_MESSAGES[0]),
        ("SUSPICIOUS MESSAGE 2", TEST_MESSAGES[1]),
        ("GENUINE MESSAGE", TEST_MESSAGES[4]),
    ]
    for label, msg in samples:
        print(f"\n=== {label}: {msg} ===")
        print("Member 1 (analyze_message):")
        print(json.dumps(analyze_message(msg), indent=2))
        print("Member 2 (find_similar_scams):")
        print(json.dumps(find_similar_scams(msg), indent=2))
        print("Member 2 (build_kill_chain):")
        print(json.dumps(build_kill_chain(msg), indent=2))


def test_all_six_categories_and_llm_grounding() -> None:
    assert pkg_analyze_message is analyze_message
    assert pkg_find_similar_scams is find_similar_scams
    assert pkg_build_kill_chain is build_kill_chain

    # Verify stable single-parameter public signatures
    assert list(inspect.signature(analyze_message).parameters.keys()) == ["text"]
    assert list(inspect.signature(find_similar_scams).parameters.keys()) == ["text"]
    assert list(inspect.signature(build_kill_chain).parameters.keys()) == ["text"]

    # Explicit credential request -> Credential Theft must be DETECTED
    explicit_cred_msg = (
        "Your bank account will be blocked today. Share your OTP and online banking password "
        "to keep your account active."
    )
    kc_explicit = build_kill_chain(explicit_cred_msg)
    kc_explicit_map = {s["stage"]: s for s in kc_explicit["stages"]}
    assert kc_explicit_map["Credential Theft"]["status"] == "DETECTED"
    assert len(kc_explicit_map["Credential Theft"]["evidence"]) >= 1

    # Unrelated genuine message -> no meaningful scam match
    benign_msg = "Hey, are we still meeting at 5 PM for coffee?"
    sim_benign = find_similar_scams(benign_msg)
    assert sim_benign["has_meaningful_match"] is False
    assert sim_benign["matches"] == []

    # Exercise False Authority, Social Pressure, and Intimidation in addition to Fear/Urgency/Greed
    intimidation_msg = (
        "Urgent notice from Cyber Crime Police: An arrest warrant will be issued today. "
        "Keep this confidential and pay immediately."
    )
    res_int = analyze_message(intimidation_msg)
    cats_int = {s["category"] for s in res_int["manipulation_spans"]}
    assert "False Authority" in cats_int
    assert "Intimidation" in cats_int
    assert "Social Pressure" in cats_int
    assert "Urgency" in cats_int
    for span in res_int["manipulation_spans"]:
        assert span["text"] in intimidation_msg

    # Verify LLM sanitizer drops fabricated phrases that do not exist in original text
    sample = "Your parcel is on hold."
    sanitized = _sanitize_llm_output(
        sample,
        {
            "risk_level": "HIGH",
            "summary": "Test",
            "manipulation_spans": [
                {
                    "text": "fabricated phrase not in message",
                    "category": "Fear",
                    "explanation": "Should be removed.",
                    "confidence": 0.99,
                },
                {
                    "text": "parcel is on hold",
                    "category": "Fear",
                    "explanation": "Exists in message.",
                    "confidence": 0.74,
                },
            ],
            "verification_steps": ["Check official courier website."],
        },
    )
    assert sanitized is not None
    assert len(sanitized["manipulation_spans"]) == 1
    assert sanitized["manipulation_spans"][0]["text"] == "parcel is on hold"


def run_all_tests() -> None:
    test_dataset_requirements()
    test_empty_and_invalid_inputs()
    test_five_core_messages()
    test_all_six_categories_and_llm_grounding()
    print("ALL TESTS PASSED SUCCESSFULLY.")
    print_sample_outputs()


if __name__ == "__main__":
    run_all_tests()
