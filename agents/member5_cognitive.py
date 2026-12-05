"""Member 5: Cognitive Protection Agent for KAVACH-AI.

Generates an evidence-grounded scam-awareness micro-quiz tailored to the
observed investigation findings and validates user answers deterministically
in Python.
"""

from __future__ import annotations

import re
from typing import Any, Dict, List, Optional


def _safe_dict(value: Any) -> Dict[str, Any]:
    return value if isinstance(value, dict) else {}


def _extract_urls(verification: Dict[str, Any]) -> List[str]:
    indicators = verification.get("indicators")
    if isinstance(indicators, dict):
        urls = indicators.get("urls")
        if isinstance(urls, list):
            return [str(u) for u in urls if str(u).strip()]
    return []


def _extract_phones(verification: Dict[str, Any]) -> List[str]:
    indicators = verification.get("indicators")
    if isinstance(indicators, dict):
        phones = indicators.get("phone_numbers")
        if isinstance(phones, list):
            return [str(p) for p in phones if str(p).strip()]
    return []


def _extract_emails(verification: Dict[str, Any]) -> List[str]:
    indicators = verification.get("indicators")
    if isinstance(indicators, dict):
        emails = indicators.get("email_addresses")
        if isinstance(emails, list):
            return [str(e) for e in emails if str(e).strip()]
    return []


def generate_quiz(
    message: Optional[str],
    threat_assessment: Optional[Dict[str, Any]],
    psychology: Optional[Dict[str, Any]],
    intelligence: Optional[Dict[str, Any]],
    verification: Optional[Dict[str, Any]],
) -> Dict[str, Any]:
    """Generate one contextual multiple-choice awareness question grounded in observed evidence.

    Args:
        message: Original analyzed message string.
        threat_assessment: Output from assess_threat().
        psychology: Output from analyze_message().
        intelligence: Output from find_similar_scams().
        verification: Output from verify_message().

    Returns:
        JSON-compatible dictionary with question, options, correct_answer,
        explanation, and learning_point.
    """
    try:
        msg_text = message.strip() if isinstance(message, str) else ""
        lower_msg = msg_text.lower()

        threat = _safe_dict(threat_assessment)
        psych = _safe_dict(psychology)
        intel = _safe_dict(intelligence)
        ver = _safe_dict(verification)

        risk_level = str(threat.get("risk_level", "INSUFFICIENT EVIDENCE")).upper()
        ver_status = str(ver.get("overall_status", "UNABLE_TO_VERIFY"))
        urls = _extract_urls(ver)
        phones = _extract_phones(ver)
        emails = _extract_emails(ver)

        spans = psych.get("manipulation_spans", [])
        categories = {
            str(s.get("category", ""))
            for s in (spans if isinstance(spans, list) else [])
            if isinstance(s, dict)
        }

        top_category = ""
        matches = intel.get("matches", [])
        if isinstance(matches, list) and matches and isinstance(matches[0], dict):
            top_category = str(matches[0].get("category", "")).lower()

        # 1. Empty message or completely missing investigation evidence
        if not msg_text or (not threat and not psych and not intel and not ver):
            return {
                "question": (
                    "When you receive an unexpected message whose sender and claims cannot yet "
                    "be verified due to missing context, what is the safest first step?"
                ),
                "options": [
                    "A. Act immediately on the request before checking further.",
                    "B. Share personal details so the sender can clarify.",
                    "C. Pause and verify the sender independently through an official app or website.",
                    "D. Forward the message to others to ask if they trust it.",
                ],
                "correct_answer": "C",
                "explanation": (
                    "Pausing to verify independently through an official channel prevents rash "
                    "decisions when message evidence is incomplete."
                ),
                "learning_point": (
                    "Never act on an unverified message until you confirm it through a trusted official source."
                ),
            }

        # 2. Suspicious or unverified URL actually found in verification indicators
        if urls and ver_status in ("VERIFIED_SUSPICIOUS", "POTENTIALLY_SUSPICIOUS"):
            observed_url = urls[0]
            return {
                "question": (
                    f"This message includes the unverified link '{observed_url}'. "
                    "What is the safest way to check the claim?"
                ),
                "options": [
                    "A. Click the link directly to inspect where it leads.",
                    "B. Reply to the message asking whether the link is official.",
                    "C. Avoid clicking the link and open your official app or type the official website address manually.",
                    "D. Enter your login details quickly if the page looks familiar.",
                ],
                "correct_answer": "C",
                "explanation": (
                    "Avoiding unverified or shortened links and navigating via an official app or "
                    "manually typed address protects you from lookalike phishing sites."
                ),
                "learning_point": (
                    "Shortened or unfamiliar URLs hide the true destination; always navigate via official bookmarks or apps."
                ),
            }

        # 3. Explicit credential/OTP/PIN/password request observed in the message
        if any(tok in lower_msg for tok in ("otp", "pin", "cvv", "password", "passcode")):
            return {
                "question": (
                    "The message asks you to share sensitive credentials (such as an OTP, PIN, or password). "
                    "What should you do?"
                ),
                "options": [
                    "A. Share the requested code only if the sender sounds urgent.",
                    "B. Send half of the code first to test whether the sender is real.",
                    "C. Refuse to share any OTP, PIN, or password and verify through official bank channels.",
                    "D. Save the sender's number and reply later.",
                ],
                "correct_answer": "C",
                "explanation": (
                    "Legitimate banks and service providers never ask you to share OTPs, PINs, or "
                    "passwords over messages or calls."
                ),
                "learning_point": (
                    "OTPs, PINs, and passwords authorize transactions and logins—never share them with anyone."
                ),
            }

        # 4. Genuine / LOW RISK message (e.g. normal bank transaction notification)
        if risk_level == "LOW RISK":
            return {
                "question": (
                    "You receive a routine transaction confirmation message with no manipulation cues "
                    "or suspicious links. What is the best security practice?"
                ),
                "options": [
                    "A. Search online for random customer-care numbers to double-check.",
                    "B. Verify the entry in your official bank app or statement if you did not recognize the transaction.",
                    "C. Reply with your PIN to acknowledge the notification.",
                    "D. Disable all banking SMS alerts permanently.",
                ],
                "correct_answer": "B",
                "explanation": (
                    "Checking your official bank app or statement lets you confirm genuine activity "
                    "safely without exposing credentials or relying on unverified contacts."
                ),
                "learning_point": (
                    "Even when a message looks routine, confirm unfamiliar activity directly inside your official app."
                ),
            }

        # 5. Bank KYC / account-block threat (grounded without inventing OTPs or URLs)
        if ("bank" in lower_msg or "kyc" in lower_msg or "bank kyc" in top_category) and (
            "Fear" in categories or "Urgency" in categories or "blocked" in lower_msg
        ):
            return {
                "question": (
                    "The message warns that your bank account could be blocked unless you verify your KYC "
                    "immediately. What is the safest response?"
                ),
                "options": [
                    "A. Reply immediately with your identity details to stop the account block.",
                    "B. Call any unfamiliar number back right away to finish KYC quickly.",
                    "C. Open your official bank app or visit a branch to check if any KYC update is actually due.",
                    "D. Ignore banking notifications forever without checking your official account.",
                ],
                "correct_answer": "C",
                "explanation": (
                    "Checking directly inside your official bank app or branch defeats false urgency "
                    "and ensures you only complete genuine KYC updates on trusted channels."
                ),
                "learning_point": (
                    "Account-blocking threats paired with urgent deadlines are classic fear tactics; always verify inside your official bank app."
                ),
            }

        # 6. Electricity disconnection threat
        if "electricity" in lower_msg or "electricity" in top_category:
            return {
                "question": (
                    "A message claims your electricity connection will be disconnected tonight unless you "
                    "pay immediately. What should you do?"
                ),
                "options": [
                    "A. Pay immediately as instructed to prevent a power cutoff.",
                    "B. Check your bill status directly on your official electricity provider's portal or app.",
                    "C. Send a screenshot of your payment card to confirm your account.",
                    "D. Ask neighbors to pay the sender on your behalf.",
                ],
                "correct_answer": "B",
                "explanation": (
                    "Checking your official utility portal or app confirms whether any bill is actually "
                    "overdue before you send money."
                ),
                "learning_point": (
                    "Utility disconnection threats use same-night urgency to stop you from checking your official bill portal."
                ),
            }

        # 7. Lottery / prize / advance-fee scam
        if "lottery" in lower_msg or "prize" in lower_msg or "lottery" in top_category:
            return {
                "question": (
                    "This message claims you won a lottery and asks you to pay a processing fee to receive "
                    "your prize. What is the safest decision?"
                ),
                "options": [
                    "A. Pay the processing fee quickly before the prize expires.",
                    "B. Negotiate to pay a smaller fee first.",
                    "C. Do not pay any upfront fee—legitimate prizes never require advance payments to release winnings.",
                    "D. Provide your bank details so the fee can be deducted from the prize.",
                ],
                "correct_answer": "C",
                "explanation": (
                    "Demanding an advance processing fee to release a prize is a hallmark of advance-fee "
                    "scams designed to exploit excitement and greed."
                ),
                "learning_point": (
                    "Never pay money to receive a prize, lottery, or unexpected reward."
                ),
            }

        # 8. Parcel / delivery fee scam
        if "parcel" in lower_msg or "delivery" in lower_msg or "parcel" in top_category:
            return {
                "question": (
                    "The message states your parcel is on hold and asks for a small delivery fee. "
                    "How should you verify it safely?"
                ),
                "options": [
                    "A. Pay the small fee immediately because the amount seems minor.",
                    "B. Check your tracking number directly on the official courier website or merchant order page.",
                    "C. Reply with your home address and card details.",
                    "D. Forward the message to your contacts.",
                ],
                "correct_answer": "B",
                "explanation": (
                    "Small delivery fees are used to lower your guard; checking your order on the merchant "
                    "or official courier site reveals whether a real hold exists."
                ),
                "learning_point": (
                    "Even small fee requests can steal payment details—verify delivery status only on the merchant or courier platform."
                ),
            }

        # 9. Ambiguous / customer support / unverified contact / fallback grounded in observed evidence
        contact_note = ""
        if phones:
            contact_note = f" involving the unverified phone number '{phones[0]}'"
        elif emails:
            contact_note = f" involving the unverified email '{emails[0]}'"

        return {
            "question": (
                f"You receive an ambiguous support or confirmation request{contact_note} without "
                "verified proof of the sender's identity. What is the safest course of action?"
            ),
            "options": [
                "A. Reply with your personal details so support can look up your account faster.",
                "B. Trust the message if it uses polite customer-service wording.",
                "C. Contact the organization independently using its verified official website or app.",
                "D. Send a small test payment to confirm your account.",
            ],
            "correct_answer": "C",
            "explanation": (
                "Even when a message lacks overt threats, contacting the organization through its "
                "official website or app prevents unverified actors from collecting sensitive details."
            ),
            "learning_point": (
                "When sender authenticity is uncertain, initiate contact yourself through an independently verified official channel."
            ),
        }
    except Exception as exc:
        return {
            "question": (
                "When an automated security check encounters an incomplete or unexpected message, "
                "what is the safest user response?"
            ),
            "options": [
                "A. Act immediately on the message request.",
                "B. Verify the request independently through an official app or website.",
                "C. Share personal details to confirm the sender.",
                "D. Ignore basic verification practices.",
            ],
            "correct_answer": "B",
            "explanation": (
                "Independent verification through official channels protects you whenever message context is uncertain."
            ),
            "learning_point": (
                "Always verify unsolicited requests through official apps or websites."
            ),
            "error": str(exc),
        }


def _normalize_selected_option(quiz: Dict[str, Any], selected_answer: Any) -> str:
    """Map user input ('C', 'c.', full option string, or option body) to option letter."""
    if not isinstance(selected_answer, str):
        return ""
    cleaned = selected_answer.strip()
    if not cleaned:
        return ""

    # Match single letter like 'C' or 'C.' or 'c)'
    letter_match = re.fullmatch(r"([A-Da-d])[.)]?", cleaned)
    if letter_match:
        return letter_match.group(1).upper()

    # Match full option or option text against quiz['options']
    options = quiz.get("options", [])
    if isinstance(options, list):
        cleaned_lower = cleaned.lower()
        for opt in options:
            if not isinstance(opt, str):
                continue
            opt_str = opt.strip()
            if cleaned_lower == opt_str.lower():
                prefix = re.match(r"^([A-Da-d])[.)]\s*", opt_str)
                if prefix:
                    return prefix.group(1).upper()
            opt_body = re.sub(r"^[A-Da-d][.)]\s*", "", opt_str).strip()
            if cleaned_lower == opt_body.lower():
                prefix = re.match(r"^([A-Da-d])[.)]\s*", opt_str)
                if prefix:
                    return prefix.group(1).upper()

    return ""


def validate_answer(quiz: Optional[Dict[str, Any]], selected_answer: Any) -> Dict[str, Any]:
    """Deterministically validate a user's quiz answer and compute the score.

    Args:
        quiz: Quiz dictionary returned by generate_quiz().
        selected_answer: Selected option letter (e.g., 'C') or full option text.

    Returns:
        JSON-compatible dictionary containing correctness, score, feedback,
        explanation, and learning_point.
    """
    try:
        if not isinstance(quiz, dict) or not quiz.get("correct_answer"):
            return {
                "is_correct": False,
                "selected_answer": str(selected_answer) if selected_answer is not None else "",
                "correct_answer": "",
                "score": 0,
                "max_score": 1,
                "percentage": 0.0,
                "feedback": "Invalid quiz object provided for answer validation.",
                "explanation": "",
                "learning_point": "",
                "error": "Quiz dictionary must include 'correct_answer'.",
            }

        correct_letter = str(quiz.get("correct_answer", "")).strip().rstrip(".").upper()
        explanation = str(quiz.get("explanation", "")).strip()
        learning_point = str(quiz.get("learning_point", "")).strip()

        normalized_choice = _normalize_selected_option(quiz, selected_answer)
        if not normalized_choice:
            return {
                "is_correct": False,
                "selected_answer": str(selected_answer) if selected_answer is not None else "",
                "correct_answer": correct_letter,
                "score": 0,
                "max_score": 1,
                "percentage": 0.0,
                "feedback": (
                    "Invalid answer selection. Choose one of the available option letters "
                    "(e.g., A, B, C, or D)."
                ),
                "explanation": explanation,
                "learning_point": learning_point,
                "error": "Selected answer does not match a valid quiz option.",
            }

        is_correct = normalized_choice == correct_letter
        score = 1 if is_correct else 0
        percentage = 100.0 if is_correct else 0.0

        if is_correct:
            feedback = f"Correct! Option {correct_letter} is the safest choice."
        else:
            feedback = (
                f"Incorrect. You selected {normalized_choice}, but the safest choice is "
                f"option {correct_letter}."
            )

        return {
            "is_correct": is_correct,
            "selected_answer": normalized_choice,
            "correct_answer": correct_letter,
            "score": score,
            "max_score": 1,
            "percentage": percentage,
            "feedback": feedback,
            "explanation": explanation,
            "learning_point": learning_point,
        }
    except Exception as exc:
        return {
            "is_correct": False,
            "selected_answer": str(selected_answer) if selected_answer is not None else "",
            "correct_answer": "",
            "score": 0,
            "max_score": 1,
            "percentage": 0.0,
            "feedback": "Unable to validate quiz answer due to an internal error.",
            "explanation": "",
            "learning_point": "",
            "error": str(exc),
        }
