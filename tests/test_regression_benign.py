"""Regression tests covering benign notifications, phishing scams, and ambiguous messages."""

import os
import sys

sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))

from agents import assess_threat
from modules.integration import run_full_analysis


def _risk_of(message: str) -> str:
    result = run_full_analysis(message)
    assert result["agent_status"]["threat_assessment"]["status"] == "SUCCESS", (
        f"Unexpected status for {message!r}: {result['agent_status']}"
    )
    risk_level = result["threat_assessment"]["risk_level"]
    print(f"[{risk_level}] {message[:70]}...")
    return risk_level


def test_regression_scenarios() -> None:
    """Verify general classification behavior across benign, malicious, and ambiguous cases."""
    # 1a. Normal bank transaction notification (HDFC / AMAZON INDIA / balance / official contact & URL) -> LOW RISK
    bank_txn = (
        "Dear Customer, INR 1,499.00 debited from HDFC Bank A/c XX4821 on "
        "12-May-2026 14:32:10 IST towards AMAZON INDIA. Avl Bal: INR 48,250.75. "
        "For queries visit https://www.hdfcbank.com, call 1800-202-6161 or email support@hdfcbank.com."
    )
    assert _risk_of(bank_txn) == "LOW RISK"

    # 1b. Normal bank debit notification with standard protective "if not done by you" disclaimer -> LOW RISK
    bank_txn_boilerplate = (
        "Alert: Rs. 2,500.00 debited from A/c XX1234 at AMAZON INDIA on 12-05-2026 10:15:00. "
        "Avl Bal Rs. 15,000.00. If not done by you, call 18002026161 immediately to report. "
        "Visit https://www.hdfcbank.com for details."
    )
    assert _risk_of(bank_txn_boilerplate) == "LOW RISK"

    # 2. Normal electricity bill payment confirmation -> LOW RISK
    elec_paid = (
        "BESCOM: Payment of INR 1,840.00 received for Account ID 4521987601 on "
        "12-May-2026 11:05:22 via UPI. Receipt ID: TXN9981234. "
        "View bill history at https://www.bescom.co.in or call 1912."
    )
    assert _risk_of(elec_paid) == "LOW RISK"

    # 3. Normal parcel delivery confirmation -> LOW RISK
    parcel_delivered = (
        "BlueDart Update: Your parcel AWB 7845129630 from Flipkart has been delivered "
        "to your reception desk on 12-May-2026 at 16:40 IST. Thank you."
    )
    assert _risk_of(parcel_delivered) == "LOW RISK"

    # 4. Bank KYC phishing with suspicious link and account suspension threat -> HIGH RISK
    kyc_phish = (
        "URGENT: Your HDFC Bank account will be suspended today due to expired KYC! "
        "Click http://hdfc-kyc-update.xyz/verify immediately to update your PAN and OTP."
    )
    assert _risk_of(kyc_phish) == "HIGH RISK"

    # 5. Electricity disconnection threat with urgent payment link -> HIGH RISK
    elec_scam = (
        "FINAL WARNING: Your electricity power will be disconnected tonight at 9:30 PM "
        "because your bill update failed. Pay immediately at http://bit.ly/pay-power-bill "
        "or call +91-9876543210."
    )
    assert _risk_of(elec_scam) == "HIGH RISK"

    # 6. Fake parcel redelivery payment request -> HIGH RISK
    parcel_scam = (
        "India Post Alert: Your parcel is on hold due to an incomplete address. "
        "Pay a small redelivery fee of Rs. 25 within 2 hours at "
        "http://indiapost-reschedule.top/pay to avoid return."
    )
    assert _risk_of(parcel_scam) == "HIGH RISK"

    # 7. Ambiguous message without sufficient evidence -> INSUFFICIENT EVIDENCE
    assert _risk_of("Important alert") == "INSUFFICIENT EVIDENCE"
    assert assess_threat(None, None, None, None)["risk_level"] == "INSUFFICIENT EVIDENCE"


if __name__ == "__main__":
    test_regression_scenarios()
    print("All 7 regression scenarios passed successfully.")
