"""Comprehensive verification of all four risk classifications and hackathon demo cases."""

from __future__ import annotations

import json
import os
import sys
from typing import List, Tuple

sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))

from modules.integration import run_full_analysis

CONVERSATIONAL_INSUFFICIENT_REASON = (
    "This appears to be ordinary conversational text. "
    "There is not enough information to perform a meaningful scam assessment."
)


def _print_agent_outputs(label: str, result: dict) -> None:
    print(f"\n=== {label} ===")
    print("Agent 1 (psychology):", json.dumps(result["psychology"], indent=2))
    print("Agent 2 (intelligence):", json.dumps(result["intelligence"], indent=2))
    print("Agent 2 (kill_chain):", json.dumps(result["kill_chain"], indent=2))
    print("Agent 3 (verification):", json.dumps(result["verification"], indent=2))
    print("Agent 4 (threat_assessment):", json.dumps(result["threat_assessment"], indent=2))


def test_all_four_risk_classifications() -> None:
    cases: List[Tuple[str, str, Tuple[str, ...]]] = [
        # --- INSUFFICIENT EVIDENCE (Conversational / Greetings / Ambiguous) ---
        ("Hi everyone, this is Samuel", "Hi everyone, this is Samuel", ("INSUFFICIENT EVIDENCE",)),
        ("Hello everyone", "Hello everyone", ("INSUFFICIENT EVIDENCE",)),
        ("Good morning, how are you?", "Good morning, how are you?", ("INSUFFICIENT EVIDENCE",)),
        ("My name is Samuel", "My name is Samuel", ("INSUFFICIENT EVIDENCE",)),
        ("Ambiguous SBI alert", "Important alert from SBI regarding your account.", ("INSUFFICIENT EVIDENCE",)),
        # --- MEDIUM RISK (Deliberately ambiguous suspicious messages) ---
        (
            "Vague KYC verification prompt",
            "Your bank account needs KYC verification. Please contact customer support to confirm your details.",
            ("MEDIUM RISK",),
        ),
        (
            "Vague parcel delivery verification",
            "Your parcel delivery is on hold. Please verify your delivery information with the courier.",
            ("MEDIUM RISK",),
        ),
        (
            "Electricity bill urgent contact without link/payment demand",
            "You have an unpaid electricity bill. Please contact the department immediately to avoid service interruption.",
            ("MEDIUM RISK",),
        ),
        (
            "Vague SBI KYC request",
            "Dear customer, please update your SBI KYC details.",
            ("MEDIUM RISK",),
        ),
        (
            "Urgency with unverified HTTPS link",
            "Urgent notice: please confirm your details at https://unverified-portal-check.com",
            ("MEDIUM RISK", "HIGH RISK"),
        ),
        # --- HIGH RISK (Strong converging threat/credential/financial exploitation) ---
        (
            "SBI suspension + suspicious link + password & OTP",
            "Your SBI account will be blocked today. Click this suspicious link and enter your internet banking password and OTP immediately.",
            ("HIGH RISK",),
        ),
        (
            "Electricity disconnection + immediate payment link",
            "Your electricity connection will be disconnected. Pay immediately using this suspicious payment link.",
            ("HIGH RISK",),
        ),
        (
            "Parcel blocked + redelivery fee + card details",
            "Your parcel is blocked. Pay the redelivery fee through this suspicious link and submit your card details.",
            ("HIGH RISK",),
        ),
        # --- LOW RISK (Sufficient benign context, zero meaningful threat) ---
        (
            "Genuine SBI debit & balance notification",
            "Your SBI account has been debited Rs. 500. Available balance Rs. 4500.",
            ("LOW RISK",),
        ),
        (
            "Genuine electricity bill payment confirmation",
            "Your electricity bill payment of Rs. 1200 was successful. Thank you.",
            ("LOW RISK",),
        ),
        (
            "Genuine parcel delivery confirmation",
            "Your parcel has been successfully delivered.",
            ("LOW RISK",),
        ),
    ]

    report_rows: List[str] = []
    observed_levels = set()

    for label, message, expected_levels in cases:
        result = run_full_analysis(message)
        actual = result["threat_assessment"]["risk_level"]
        observed_levels.add(actual)
        passed = actual in expected_levels
        status = "PASS" if passed else "FAIL"
        expected_str = " / ".join(expected_levels)
        report_rows.append(f"{message} | {expected_str} | {actual} | {status}")

        if message == "Hi everyone, this is Samuel":
            assert result["threat_assessment"]["summary"] == CONVERSATIONAL_INSUFFICIENT_REASON, (
                f"Unexpected summary: {result['threat_assessment']['summary']}"
            )
            _print_agent_outputs(label, result)
        elif label in (
            "Vague KYC verification prompt",
            "SBI suspension + suspicious link + password & OTP",
            "Genuine SBI debit & balance notification",
        ):
            _print_agent_outputs(label, result)

        assert passed, f"{label}: expected {expected_levels}, got {actual!r}"

    print("\n=== TEST REPORT (Input | Expected Result | Actual Result | PASS/FAIL) ===")
    for row in report_rows:
        print(row)

    assert {"HIGH RISK", "MEDIUM RISK", "LOW RISK", "INSUFFICIENT EVIDENCE"}.issubset(
        observed_levels
    ), f"Missing risk classifications; observed: {observed_levels}"


if __name__ == "__main__":
    test_all_four_risk_classifications()
    print("\nALL FOUR RISK CLASSIFICATIONS (HIGH, MEDIUM, LOW, INSUFFICIENT EVIDENCE) PASSED.")
