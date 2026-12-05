"""Benign bank transaction and balance notification detector for KAVACH-AI.

Evaluates OCR-extracted or user-submitted text for multi-signal routine
transaction or balance confirmation patterns while strictly rejecting messages
that contain threats, KYC demands, credential requests, suspicious links, or
coercive pressure. A bank name alone never establishes safety.
"""

from __future__ import annotations

import re
from typing import Any, Dict, List, Optional, Tuple

_BANK_PATTERNS: List[Tuple[re.Pattern[str], str]] = [
    (re.compile(r"\b(?:state\s*bank\s*of\s*india|yono\s*sbi|bhim\s*sbi|sbi)\b", re.IGNORECASE), "State Bank of India (SBI)"),
    (re.compile(r"\bhdfc(?:\s*bank)?\b", re.IGNORECASE), "HDFC Bank"),
    (re.compile(r"\bicici(?:\s*bank)?\b", re.IGNORECASE), "ICICI Bank"),
    (re.compile(r"\baxis(?:\s*bank)?\b", re.IGNORECASE), "Axis Bank"),
    (re.compile(r"\bkotak(?:\s*mahindra)?(?:\s*bank)?\b", re.IGNORECASE), "Kotak Mahindra Bank"),
    (re.compile(r"\b(?:punjab\s*national\s*bank|pnb)\b", re.IGNORECASE), "Punjab National Bank (PNB)"),
    (re.compile(r"\bbank\s*of\s*baroda\b", re.IGNORECASE), "Bank of Baroda"),
    (re.compile(r"\bcanara(?:\s*bank)?\b", re.IGNORECASE), "Canara Bank"),
    (re.compile(r"\bunion\s*bank(?:\s*of\s*india)?\b", re.IGNORECASE), "Union Bank of India"),
    (re.compile(r"\bindusind(?:\s*bank)?\b", re.IGNORECASE), "IndusInd Bank"),
    (re.compile(r"\byes\s*bank\b", re.IGNORECASE), "Yes Bank"),
    (re.compile(r"\bidfc(?:\s*first)?(?:\s*bank)?\b", re.IGNORECASE), "IDFC First Bank"),
    (re.compile(r"\bpaytm(?:\s*payments)?\s*bank\b", re.IGNORECASE), "Paytm Payments Bank"),
]

_CONFIRMATION_PATTERNS: List[re.Pattern[str]] = [
    re.compile(
        r"\b(?:upi\s*|imps\s*|neft\s*|rtgs\s*|bank\s*|card\s*)?(?:transaction|txn|payment|transfer)(?:[^!?\n]{0,45}?(?:is\s+|was\s+))?\s*successful\b",
        re.IGNORECASE,
    ),
    re.compile(
        r"\b(?:paid|sent|transferred|credited|debited|received)\s*successfully\b",
        re.IGNORECASE,
    ),
    re.compile(
        r"\b(?:is\s+|was\s+|has\s+been\s+)?(?:debited|credited)(?:\s+(?:from|by|to|with|for))?\b",
        re.IGNORECASE,
    ),
    re.compile(
        r"\bpayment\s*(?:of\s+[^.\n]{1,30}\s+)?(?:received|completed|confirmed|settled)\b",
        re.IGNORECASE,
    ),
    re.compile(
        r"\bthank\s*you\s*for\s*(?:your\s+)?(?:payment|banking|shopping)\b",
        re.IGNORECASE,
    ),
]

_BALANCE_PHRASE_RE = re.compile(
    r"\b(?:available\s*(?:a/c\s*|account\s*)?balance|avl\.?\s*bal(?:ance)?|avail\.?\s*bal(?:ance)?|closing\s*balance|a/c\s*balance|account\s*balance|clear\s*bal|balance(?:\s+is|\s*[:\-]))\b",
    re.IGNORECASE,
)

# Standalone currency amount (covers Rs., INR, ₹, and OCR '?' substitution for ₹)
_CURRENCY_AMOUNT_RE = re.compile(
    r"(?:(?:rs\.?|inr|₹|\?)\s*(\d[\d,]*(?:\.\d{1,2})?))",
    re.IGNORECASE,
)

_STANDALONE_DECIMAL_LINE_RE = re.compile(
    r"^\s*(\d{1,3}(?:,\d{2,3})*\.\d{2}|\d+\.\d{2})\s*$",
    re.MULTILINE,
)

# Explicit balance-labeled phrase followed closely by currency amount
_BALANCE_WITH_AMOUNT_RE = re.compile(
    r"\b(?:available\s*(?:a/c\s*|account\s*)?balance|avl\.?\s*bal(?:ance)?|avail\.?\s*bal(?:ance)?|closing\s*balance|a/c\s*balance|account\s*balance)\b"
    r"[^0-9A-Za-z\n]{0,8}(?:is\s+)?(?:rs\.?|inr|₹|\?)?\s*\d[\d,]*(?:\.\d{1,2})?",
    re.IGNORECASE,
)

_MASKED_ACCOUNT_RE = re.compile(
    r"\b(?:a/c|acct|account)\s*(?:no\.?|number)?\s*[:\-]?\s*(?:x{2,}|\*{2,}|[x*]{1,4}\d{3,4})\b",
    re.IGNORECASE,
)

_REF_NUMBER_RE = re.compile(
    r"\b(?:upi\s*ref(?:\s*no\.?)?|utr(?:\s*no\.?)?|ref(?:\s*no\.?)?|reference(?:\s*id|\s*no\.?)?|txn\s*id|transaction\s*id)\s*[:#\-]?\s*[A-Za-z0-9]{6,}\b",
    re.IGNORECASE,
)

_DATE_TIME_RE = re.compile(
    r"\b(?:"
    r"\d{1,2}[-/\s]*(?:jan|feb|mar|apr|may|jun|jul|aug|sep|sept|oct|nov|dec)[a-z]*[-/\s]*\d{2,4}"
    r"|\d{1,2}[-/]\d{1,2}[-/]\d{2,4}"
    r"|\d{4}[-/]\d{1,2}[-/]\d{1,2}"
    r")"
    r"(?:[,\s]*(?:at\s+)?\d{1,2}:\d{2}(?::\d{2})?(?:\s*(?:am|pm|ist))?)?",
    re.IGNORECASE,
)

_MERCHANT_PATTERNS: List[re.Pattern[str]] = [
    re.compile(
        r"\b(?:merchant(?:\s+name)?|beneficiary(?:\s+name)?|paid\s+to|pay\s+to|transferred\s+to|transfer\s+to|sent\s+to|towards)\s*[:\-]?\s*"
        r"([A-Za-z][A-Za-z0-9 &.'/_-]{1,45}?)"
        r"(?=\s+(?:on\s+\d|at\s+\d|via\b|for\s+rs|ref\b|utr\b|upi\b|avl\b|avail\b|available\b|bal\b|a/c\b|acct\b|if\s+not\b|call\b)|[,\n.;]|$)",
        re.IGNORECASE,
    ),
    re.compile(
        r"\bdebited\s+(?:by|for)\s+(?:rs\.?|inr|₹|\?)?\s*\d[\d,]*(?:\.\d{1,2})?\s+at\s+"
        r"([A-Za-z][A-Za-z0-9 &.'/_-]{1,40}?)"
        r"(?=\s+(?:on\s+\d|via\b|ref\b|utr\b|avl\b|available\b)|[,\n.;]|$)",
        re.IGNORECASE,
    ),
    re.compile(
        r"(?:^|\n)\s*to\s*[:\-]\s*([A-Za-z][A-Za-z0-9 &.'/_-]{1,45}?)(?=\s*(?:\n|$|[,.;]))",
        re.IGNORECASE,
    ),
]

# Safety disqualifiers (if any present, message CANNOT be flagged benign)
_SAFE_NEGATIVE_OTP_RE = re.compile(
    r"\b(?:never|do\s+not|don'?t)\s+share\s+(?:your\s+)?(?:otp|pin|mpin|cvv|password)\b",
    re.IGNORECASE,
)

_DISQUALIFIER_RULES: List[Tuple[str, re.Pattern[str]]] = [
    (
        "urgent_suspension_threat",
        re.compile(
            r"\b(?:"
            r"(?:account|card|service|sim|upi)\s*(?:will\s*be|has\s*been|is)?\s*(?:blocked|suspended|frozen|deactivated|closed|terminated|restricted|put\s*on\s*hold)"
            r"|unusual\s*(?:activity|login|transaction)\s*detected"
            r"|account\s*(?:compromised|at\s*risk)"
            r")\b",
            re.IGNORECASE,
        ),
    ),
    (
        "kyc_or_identity_demand",
        re.compile(
            r"\b(?:"
            r"(?:update|verify|complete|submit|confirm|expired|pending|incomplete)\s*(?:your\s*)?(?:e-?kyc|kyc|re-?kyc|pan\s*card|aadhaar)"
            r"|(?:e-?kyc|kyc)\s*(?:update|verification|expired|required|pending|mandatory)"
            r"|verify\s*(?:your\s*)?(?:account|identity|pan|aadhaar)"
            r")\b",
            re.IGNORECASE,
        ),
    ),
    (
        "credential_request",
        re.compile(
            r"\b(?:"
            r"(?:share|enter|send|provide|confirm|submit|type|update|verify|tell)\s*(?:your\s*)?(?:otp|upi\s*pin|m-?pin|atm\s*pin|pin|cvv|password|passcode|card\s*number|netbanking\s*password)"
            r"|\botp\s*(?:required|is\s*required|needed)\b"
            r"|(?:anydesk|teamviewer|\.apk)\b"
            r")\b",
            re.IGNORECASE,
        ),
    ),
    (
        "suspicious_or_action_link",
        re.compile(
            r"(?:"
            r"http://\S+"
            r"|https?://(?:bit\.ly|tinyurl\.com|t\.co|rb\.gy|is\.gd|cutt\.ly|ow\.ly|shorturl\.at)/\S+"
            r"|https?://[^\s/]+\.(?:xyz|top|click|tk|ml|ga|cf|gq|loan|buzz|vip)\S*"
            r"|https?://[^\s<>\"']*/(?:verify|kyc|login|signin|update|claim|refund|pay)\b\S*"
            r"|\b(?:click\s+(?:here|the\s+link|this\s+link)|tap\s+(?:the\s+link|here)|login\s+(?:here|now|to\s+verify))\b"
            r")",
            re.IGNORECASE,
        ),
    ),
    (
        "payment_or_coercive_pressure",
        re.compile(
            r"\b(?:"
            r"pay\s+(?:a\s+|the\s+)?(?:small\s+)?(?:processing|delivery|redelivery|clearance|registration|penalty|late)?\s*(?:fee|charge|charges|deposit|fine|tax)"
            r"|pay\s+(?:immediately|now|right\s+now|today|tonight)"
            r"|transfer\s+(?:funds|money|amount)\s+(?:immediately|now|to\s+avoid)"
            r"|scan\s+(?:this\s+)?qr\s+code"
            r"|accept\s+(?:the\s+)?collect\s+request"
            r"|(?:final\s+warning|final\s+notice|last\s+chance|act\s+fast|urgent(?:ly)?|within\s+\d+\s+(?:hours?|hrs?|minutes?|mins?)|legal\s+action|arrest\s+warrant)"
            r")\b",
            re.IGNORECASE,
        ),
    ),
    (
        "reward_or_lottery_lure",
        re.compile(
            r"\b(?:won\s+a\s+lottery|claim\s+your\s+(?:prize|reward|cashback|refund)|jackpot|lucky\s+draw\s+winner)\b",
            re.IGNORECASE,
        ),
    ),
]

_PROTECTIVE_BOILERPLATE_RE = re.compile(
    r"\b(?:if\s+(?:you|u)\s+have\s+not\s+(?:done|initiated|authorized|made)|if\s+not\s+(?:done|initiated|authorized|made)\s+by\s+you|if\s+unauthorized|not\s+recognized\s+by\s+you)\b",
    re.IGNORECASE,
)

_AMBIGUOUS_BANK_CUE_RE = re.compile(
    r"\b(?:sbi|state\s*bank\s*of\s*india|bank|account|a/c)\b",
    re.IGNORECASE,
)

_AMBIGUOUS_VAGUE_FRAMING_RE = re.compile(
    r"\b(?:alert|notification|notice|message|update|status|check|review|regarding|query|information)\b",
    re.IGNORECASE,
)

_EXPLICIT_BENIGN_NON_TXN_RE = re.compile(
    r"\b(?:"
    r"(?:monthly|account|bank|billing)\s+statement|e-?statement|passbook"
    r"|(?:has\s+been\s+)?(?:successfully\s+)?(?:delivered|dispatched|shipped)"
    r"|parcel\s+(?:delivered|delivery\s+confirmation)"
    r"|(?:order|shipment|package|booking|ticket|invoice|receipt)\s+(?:confirmed|generated|ready|delivered|shipped|dispatched)"
    r"|(?:payment|transaction|recharge|bill)\b[^!?\n]{0,45}?\b(?:successful|confirmed|completed|received)"
    r"|(?:check|visit)\s+our\s+portal\b"
    r")\b",
    re.IGNORECASE,
)


def _strip_protective_clauses(text: str) -> str:
    """Remove defensive customer-protection clauses before scanning coercive keywords."""
    return re.sub(
        r"(?:if\s+(?:you|u)\s+have\s+not\s+(?:done|initiated|authorized|made)[^.!?\n]*|if\s+not\s+(?:done|initiated|authorized|made)\s+by\s+you[^.!?\n]*)",
        " ",
        text,
        flags=re.IGNORECASE,
    )


def _extract_bank_name(text: str) -> Optional[str]:
    for pattern, label in _BANK_PATTERNS:
        if pattern.search(text):
            return label
    return None


def _extract_transaction_amount(text: str, has_confirmation: bool = False) -> Optional[str]:
    # Strip explicit available-balance spans so we prefer the primary transaction value
    cleaned = _BALANCE_WITH_AMOUNT_RE.sub(" ", text)
    matches = list(_CURRENCY_AMOUNT_RE.finditer(cleaned))
    if not matches:
        matches = list(_CURRENCY_AMOUNT_RE.finditer(text))
    if matches:
        raw = matches[0].group(0).strip()
        if raw.startswith("?"):
            raw = "INR " + raw[1:].strip()
        # Ensure clean spacing between currency token (INR/Rs./₹) and digits even if OCR dropped it
        raw = re.sub(r"^(INR|Rs\.?|₹)\s*", r"\1 ", raw, flags=re.IGNORECASE)
        return re.sub(r"\s+", " ", raw)

    # OCR fallback when the ₹ currency glyph was dropped on its own receipt line
    if has_confirmation:
        dec_match = _STANDALONE_DECIMAL_LINE_RE.search(cleaned)
        if dec_match:
            return f"INR {dec_match.group(1)}"
    return None


def _extract_merchant_name(text: str) -> Optional[str]:
    for pattern in _MERCHANT_PATTERNS:
        match = pattern.search(text)
        if not match:
            continue
        candidate = re.sub(r"\s+", " ", match.group(1)).strip(" :-.,;")
        # Avoid capturing masked account numbers, numbers only, or generic words
        if (
            len(candidate) < 2
            or candidate.replace(" ", "").isdigit()
            or re.match(r"^(?:your|the|account|a/c|bank|inr|rs|on|at)\b", candidate, re.IGNORECASE)
        ):
            continue
        return candidate
    return None


def _extract_transaction_date(text: str) -> Optional[str]:
    match = _DATE_TIME_RE.search(text)
    if not match:
        return None
    return re.sub(r"\s+", " ", match.group(0)).strip(" ,.;")


def _detect_disqualifiers(text: str) -> List[str]:
    sanitized = _PROTECTIVE_BOILERPLATE_RE.sub(" ", _strip_protective_clauses(text))
    # Remove safe "never/do not share OTP" bank disclaimer before checking credential_request
    sanitized_no_disclaimer = _SAFE_NEGATIVE_OTP_RE.sub(" ", sanitized)

    found: List[str] = []
    for name, regex in _DISQUALIFIER_RULES:
        target = sanitized_no_disclaimer if name == "credential_request" else text if name == "suspicious_or_action_link" else sanitized
        if regex.search(target):
            found.append(name)
    return found


def analyze_transaction_notification(text: str) -> Dict[str, Any]:
    """Analyze text for genuine routine transaction or balance notification indicators.

    Args:
        text: OCR-extracted or pasted message text.

    Returns:
        Structured evidence dictionary indicating whether multi-signal benign
        transaction/balance confirmation applies, along with sanitized display
        details (bank_name, transaction_amount, merchant_name, transaction_date)
        and any safety disqualifiers.
    """
    if not isinstance(text, str) or not text.strip():
        return {
            "is_benign_transaction": False,
            "is_benign_informational": False,
            "notification_category": "none",
            "classification_title": None,
            "positive_indicators": [],
            "disqualifiers": [],
            "details": {
                "bank_name": None,
                "transaction_amount": None,
                "merchant_name": None,
                "transaction_date": None,
            },
            "has_available_balance": False,
            "confidence_boost": 0.0,
        }

    disqualifiers = _detect_disqualifiers(text)
    bank_name = _extract_bank_name(text)
    has_confirmation = any(p.search(text) for p in _CONFIRMATION_PATTERNS)
    amount = _extract_transaction_amount(text, has_confirmation=has_confirmation)
    merchant = _extract_merchant_name(text)
    tx_date = _extract_transaction_date(text)
    has_balance = bool(_BALANCE_PHRASE_RE.search(text))
    has_masked_ac = bool(_MASKED_ACCOUNT_RE.search(text))
    has_ref = bool(_REF_NUMBER_RE.search(text))

    positive_indicators: List[str] = []
    if bank_name:
        positive_indicators.append(f"bank_name:{bank_name}")
    if has_confirmation:
        positive_indicators.append("transaction_confirmation_wording")
    if amount:
        positive_indicators.append(f"transaction_amount:{amount}")
    if merchant:
        positive_indicators.append(f"merchant_name:{merchant}")
    if tx_date:
        positive_indicators.append(f"transaction_date:{tx_date}")
    if has_balance:
        positive_indicators.append("available_balance_mention")
    if has_masked_ac:
        positive_indicators.append("masked_account_reference")
    if has_ref:
        positive_indicators.append("transaction_reference_id")

    # Non-bank contextual detail count (bank name alone NEVER counts as proof)
    corroborating_count = sum(
        bool(flag)
        for flag in (amount, merchant, tx_date, has_balance, has_masked_ac, has_ref)
    )

    is_routine_txn = (
        not disqualifiers
        and has_confirmation
        and bool(amount or (merchant and tx_date))
        and corroborating_count >= 1
    )

    is_routine_balance = (
        not disqualifiers
        and not is_routine_txn
        and has_balance
        and bool(amount)
    )

    is_benign_informational = (
        not disqualifiers
        and not is_routine_txn
        and not is_routine_balance
        and bool(_EXPLICIT_BENIGN_NON_TXN_RE.search(text))
    )

    is_ambiguous_bank_notice = (
        not disqualifiers
        and not is_routine_txn
        and not is_routine_balance
        and not is_benign_informational
        and not amount
        and bool(_AMBIGUOUS_BANK_CUE_RE.search(text))
        and (
            bool(_AMBIGUOUS_VAGUE_FRAMING_RE.search(text))
            or len(text.split()) <= 12
        )
    )

    if is_routine_txn:
        category = "routine_transaction"
        title = "Routine Transaction Notification"
        is_benign = True
        boost = 0.08
    elif is_routine_balance:
        category = "routine_balance"
        title = "Routine Transaction Notification"
        is_benign = True
        boost = 0.06
    elif is_benign_informational:
        category = "routine_informational"
        title = None
        is_benign = False
        boost = 0.0
    elif is_ambiguous_bank_notice:
        category = "ambiguous_bank_notice"
        title = None
        is_benign = False
        boost = 0.0
    else:
        category = "none"
        title = None
        is_benign = False
        boost = 0.0

    return {
        "is_benign_transaction": is_benign,
        "is_benign_informational": is_benign_informational,
        "notification_category": category,
        "classification_title": title,
        "positive_indicators": positive_indicators,
        "disqualifiers": disqualifiers,
        "details": {
            "bank_name": bank_name,
            "transaction_amount": amount,
            "merchant_name": merchant,
            "transaction_date": tx_date,
        },
        "has_available_balance": has_balance,
        "confidence_boost": boost,
    }
