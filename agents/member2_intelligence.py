"""Member 2: Scam Intelligence Agent for KAVACH-AI.

Provides:
1. find_similar_scams(text): Compares a message against synthetic scam patterns
   in data/scam_patterns.json using TF-IDF and cosine similarity (scikit-learn).
2. build_kill_chain(text): Evaluates evidence across the 4-stage scam kill chain
   (Hook, Trust Building, Credential Theft, Financial Exploitation) without
   inventing unsupported stages.
"""

from __future__ import annotations

import json
import re
from pathlib import Path
from typing import Any, Dict, List, Optional, Tuple

from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics.pairwise import cosine_similarity

DATA_PATH = Path(__file__).resolve().parent.parent / "data" / "scam_patterns.json"

DEFAULT_TOP_K = 3
DEFAULT_SIMILARITY_THRESHOLD = 0.28

KILL_CHAIN_STAGES = (
    "Hook",
    "Trust Building",
    "Credential Theft",
    "Financial Exploitation",
)

ALLOWED_STATUSES = (
    "DETECTED",
    "POSSIBLE",
    "UNKNOWN",
    "NOT_DETECTED",
)

SIMILARITY_DISCLAIMER = (
    "Lexical and structural similarity indicates overlap with known scam templates "
    "and does not by itself prove that the message is fraudulent."
)

_CACHED_INDEX: Optional[Tuple[List[Dict[str, Any]], TfidfVectorizer, Any]] = None


def _load_scam_patterns() -> List[Dict[str, Any]]:
    """Load synthetic scam patterns from data/scam_patterns.json."""
    if not DATA_PATH.exists():
        raise FileNotFoundError(f"Scam pattern dataset not found at {DATA_PATH}")
    with DATA_PATH.open("r", encoding="utf-8") as fh:
        data = json.load(fh)
    if not isinstance(data, list) or not data:
        raise ValueError("Scam pattern dataset must be a non-empty JSON list.")
    return data


def _get_tfidf_index() -> Tuple[List[Dict[str, Any]], TfidfVectorizer, Any]:
    """Lazily build and cache the TF-IDF vectorizer and pattern matrix."""
    global _CACHED_INDEX
    if _CACHED_INDEX is not None:
        return _CACHED_INDEX

    patterns = _load_scam_patterns()
    corpus: List[str] = []
    for item in patterns:
        keywords_text = " ".join(str(k) for k in item.get("keywords", []))
        doc = f"{item.get('pattern_text', '')} {keywords_text}".strip()
        corpus.append(doc)

    vectorizer = TfidfVectorizer(
        ngram_range=(1, 2),
        stop_words="english",
        sublinear_tf=True,
        lowercase=True,
    )
    pattern_matrix = vectorizer.fit_transform(corpus)
    _CACHED_INDEX = (patterns, vectorizer, pattern_matrix)
    return _CACHED_INDEX


def _extract_matching_indicators(
    text: str,
    pattern: Dict[str, Any],
    vectorizer: TfidfVectorizer,
    query_vec: Any,
    pattern_vec: Any,
) -> List[str]:
    """Identify matching keywords and shared TF-IDF terms between text and pattern."""
    lower_text = text.lower()
    indicators: List[str] = []
    seen = set()

    for kw in pattern.get("keywords", []):
        kw_str = str(kw).strip().lower()
        if not kw_str:
            continue
        if re.search(rf"\b{re.escape(kw_str)}\b", lower_text) and kw_str not in seen:
            indicators.append(kw_str)
            seen.add(kw_str)

    feature_names = vectorizer.get_feature_names_out()
    query_nz = set(query_vec.nonzero()[1])
    pattern_nz = set(pattern_vec.nonzero()[1])
    shared_indices = sorted(
        query_nz & pattern_nz,
        key=lambda idx: -(float(query_vec[0, idx]) * float(pattern_vec[0, idx])),
    )

    for idx in shared_indices:
        term = str(feature_names[idx])
        if term not in seen:
            indicators.append(term)
            seen.add(term)

    return indicators[:8]


def _build_similarity_explanation(
    pattern: Dict[str, Any],
    score: float,
    indicators: List[str],
) -> str:
    """Create an objective explanation for why a pattern matched without overclaiming."""
    category = pattern.get("category", "Scam Pattern")
    if score <= 0.0 or not indicators:
        return (
            f"Minimal lexical overlap with {category} templates (score {score:.4f}). "
            "Similarity scores alone do not prove a message is fraudulent."
        )

    highlighted = ", ".join(indicators[:5])
    return (
        f"Shares overlapping terms ({highlighted}) with {category} phrasing "
        f"(cosine similarity {score:.4f}). High or low similarity indicates textual "
        "resemblance only and does not prove fraud."
    )


def find_similar_scams(text: str) -> Dict[str, Any]:
    """Compare a message against known scam patterns using TF-IDF and cosine similarity.

    Args:
        text: Input message string.

    Returns:
        JSON-compatible dictionary with matches meeting the similarity threshold,
        similarity scores in [0, 1], matching indicators, explanations, and a
        non-conclusive disclaimer. Genuine messages with only incidental common-word
        overlap return an empty matches list.
    """
    try:
        if not isinstance(text, str) or not text.strip():
            return {
                "query": "",
                "similarity_threshold": DEFAULT_SIMILARITY_THRESHOLD,
                "has_meaningful_match": False,
                "max_similarity_score": 0.0,
                "disclaimer": SIMILARITY_DISCLAIMER,
                "summary": "No message content provided for similarity comparison.",
                "matches": [],
                "error": "Input text must be a non-empty string.",
            }

        patterns, vectorizer, pattern_matrix = _get_tfidf_index()
        query_vec = vectorizer.transform([text])
        similarities = cosine_similarity(query_vec, pattern_matrix).flatten()

        ranked_indices = similarities.argsort()[::-1]
        max_score = round(
            max(0.0, min(1.0, float(similarities[int(ranked_indices[0])]))), 4
        ) if len(ranked_indices) else 0.0

        matches: List[Dict[str, Any]] = []
        for idx in ranked_indices:
            raw_score = float(similarities[idx])
            clamped_score = round(max(0.0, min(1.0, raw_score)), 4)
            if clamped_score < DEFAULT_SIMILARITY_THRESHOLD:
                break
            pattern = patterns[int(idx)]
            indicators = _extract_matching_indicators(
                text, pattern, vectorizer, query_vec, pattern_matrix[int(idx)]
            )
            if len(indicators) < 2:
                continue
            matches.append(
                {
                    "id": pattern.get("id", ""),
                    "title": pattern.get("title", ""),
                    "category": pattern.get("category", ""),
                    "similarity_score": clamped_score,
                    "matching_indicators": indicators,
                    "explanation": _build_similarity_explanation(
                        pattern, clamped_score, indicators
                    ),
                    "pattern_example": pattern.get("pattern_text", ""),
                }
            )
            if len(matches) >= DEFAULT_TOP_K:
                break

        has_match = len(matches) > 0
        if has_match:
            summary = (
                f"Found {len(matches)} scam template(s) meeting the "
                f"{DEFAULT_SIMILARITY_THRESHOLD:.2f} similarity threshold "
                f"(highest score {max_score:.4f})."
            )
        else:
            summary = (
                f"No meaningful scam match found (highest similarity {max_score:.4f} "
                f"is below the {DEFAULT_SIMILARITY_THRESHOLD:.2f} threshold; shared "
                "common words alone do not indicate a scam)."
            )

        return {
            "query": text,
            "similarity_threshold": DEFAULT_SIMILARITY_THRESHOLD,
            "has_meaningful_match": has_match,
            "max_similarity_score": max_score,
            "disclaimer": SIMILARITY_DISCLAIMER,
            "summary": summary,
            "matches": matches,
        }
    except Exception as exc:
        return {
            "query": text if isinstance(text, str) else "",
            "similarity_threshold": DEFAULT_SIMILARITY_THRESHOLD,
            "has_meaningful_match": False,
            "max_similarity_score": 0.0,
            "disclaimer": SIMILARITY_DISCLAIMER,
            "summary": "Similarity comparison failed due to an internal error.",
            "matches": [],
            "error": str(exc),
        }


# --- Kill-Chain Stage Patterns (grounded strictly in explicit message evidence) ---

_HOOK_STRONG_PATTERNS = [
    re.compile(
        r"\b(?:your\s+)?(?:bank\s+)?account\s+will\s+be\s+(?:blocked|suspended|frozen|closed|deactivated)(?:\s+(?:today|tonight|soon))?\b",
        re.IGNORECASE,
    ),
    re.compile(
        r"\belectricity\s+connection\s+will\s+be\s+disconnected(?:\s+(?:today|tonight))?\b",
        re.IGNORECASE,
    ),
    re.compile(
        r"\b(?:power|meter|service|sim|card|connection)\s+will\s+be\s+(?:disconnected|deactivated|blocked|suspended|cut\s+off)(?:\s+(?:today|tonight))?\b",
        re.IGNORECASE,
    ),
    re.compile(
        r"\bparcel(?:\s+delivery)?\s+is\s+(?:on\s+hold|blocked)\b",
        re.IGNORECASE,
    ),
    re.compile(
        r"\b(?:shipment|package|delivery)\s+(?:failed|returned|held|stuck)\b",
        re.IGNORECASE,
    ),
    re.compile(
        r"\b(?:you\s+)?won\s+a\s+lottery\b",
        re.IGNORECASE,
    ),
    re.compile(
        r"\b(?:won|win|winner)\b[^.!?\n]{0,35}\b(?:lottery|jackpot|prize|reward)\b",
        re.IGNORECASE,
    ),
    re.compile(
        r"\bunusual\s+(?:activity|login|transaction)\s+detected\b",
        re.IGNORECASE,
    ),
    re.compile(
        r"\b(?:pre-approved\s+loan|shortlisted\s+for[^.!?\n]{0,25}job|eligible\s+for[^.!?\n]{0,25}subsidy|arrest\s+warrant)\b",
        re.IGNORECASE,
    ),
]

_HOOK_POSSIBLE_PATTERNS = [
    re.compile(
        r"\b(?:urgent\s+notice|final\s+notice|security\s+warning|important\s+alert)\b",
        re.IGNORECASE,
    ),
]

_TRUST_DETECTED_PATTERNS = [
    re.compile(
        r"\b(?:reserve\s+bank(?:\s+of\s+india)?|rbi|income\s+tax\s+department|cyber\s+crime\s+(?:cell|police)|ministry\s+of\s+\w+|electricity\s+board|trai|customs\s+department)\b",
        re.IGNORECASE,
    ),
    re.compile(
        r"\b(?:official\s+customer\s+(?:care|support)|customer\s+care\s+executive|kyc\s+department|electricity\s+officer|bank\s+manager|director\s+speaking)\b",
        re.IGNORECASE,
    ),
]

_TRUST_CONTEXT_PATTERNS = [
    re.compile(
        r"\b(?:your\s+bank\s+account|your\s+electricity\s+connection|your\s+parcel|your\s+shipment|your\s+kyc|your\s+aadhaar|your\s+pan)\b",
        re.IGNORECASE,
    ),
]

_CREDENTIAL_DETECTED_PATTERNS = [
    re.compile(
        r"\b(?:share|enter|send|provide|confirm|submit|type)\s+(?:your\s+)?(?:otp|upi\s+pin|pin|cvv|password|passcode|screen\s+code)\b",
        re.IGNORECASE,
    ),
    re.compile(
        r"\b(?:share|enter|send|provide|submit|confirm)\s+(?:your\s+)?(?:aadhaar\s+number|pan\s+(?:card|number)|debit\s+card(?:\s+number)?|credit\s+card(?:\s+number)?|card\s+details|bank\s+(?:account\s+)?details|account\s+number|online\s+banking\s+password|login\s+(?:details|credentials))\b",
        re.IGNORECASE,
    ),
    re.compile(
        r"\b(?:click\s+(?:the\s+|this\s+|on\s+)?(?:verification\s+|secure\s+)?link|log\s*in\s+through\s+(?:the\s+)?(?:verification\s+)?(?:portal|link)|sign\s+in\s+to\s+your\s+account|install\s+our\s+apk|download\s+(?:anydesk|teamviewer))\b",
        re.IGNORECASE,
    ),
    # Phishing-context or suspicious URLs (not bare informational https:// homepage URLs)
    re.compile(
        r"\b(?:click|tap|open|verify|login|log\s*in|sign\s*in|update)\b[^.!?\n]{0,30}(?:http://\S+|https?://(?:bit\.ly|tinyurl\.com|t\.co|rb\.gy|is\.gd|cutt\.ly|ow\.ly|shorturl\.at)/\S+)",
        re.IGNORECASE,
    ),
    re.compile(
        r"https?://(?:bit\.ly|tinyurl\.com|t\.co|rb\.gy|is\.gd|cutt\.ly|ow\.ly|shorturl\.at)/\S+",
        re.IGNORECASE,
    ),
    re.compile(
        r"http://\S+(?:verify|kyc|login|signin|update|secure|bank|account|refund|claim)\S*",
        re.IGNORECASE,
    ),
    re.compile(
        r"https?://[^\s/]+\.(?:xyz|top|click|tk|ml|ga|cf|gq|loan|buzz|vip)/\S*(?:verify|kyc|login|signin|update|bank|bill|pay|claim)?\S*",
        re.IGNORECASE,
    ),
]

_CREDENTIAL_POSSIBLE_PATTERNS = [
    re.compile(
        r"\b(?:verify|update|submit|confirm|complete|renew)\s+(?:your\s+)?(?:\w+\s+){0,2}(?:e-?kyc|kyc|pan(?:\s+(?:card|details|number))?|aadhaar(?:\s+(?:card|details|number))?|identity)(?:\s+(?:details|verification|immediately))?\b",
        re.IGNORECASE,
    ),
    re.compile(
        r"\b(?:confirm\s+your\s+address|(?:verify|update|confirm)\s+(?:your\s+)?(?:delivery|shipping|address)\s+(?:information|details)|reply\s+with\s+(?:your\s+)?(?:personal\s+)?details|(?:e-?kyc|kyc)\s+(?:update|verification|details|renewal)\s+(?:is\s+)?(?:pending|required|due))\b",
        re.IGNORECASE,
    ),
]

_FINANCIAL_DETECTED_PATTERNS = [
    re.compile(
        r"\bpay\s+(?:a\s+|the\s+)?(?:small\s+)?(?:processing|delivery|redelivery|clearance|registration|security|portal|application|insurance|agreement)?\s*(?:fee|charge|charges|bill|deposit|fine|tax)\b",
        re.IGNORECASE,
    ),
    re.compile(
        r"\bpay\s+(?:immediately|now|right\s+now|today|tonight|via\s+upi)\b",
        re.IGNORECASE,
    ),
    re.compile(
        r"\b(?:transfer\s+(?:funds|money|a\s+(?:verification\s+)?deposit)|send\s+(?:rs\.?|inr|\$)\s*\d+|accept\s+the\s+collect\s+request|scan\s+this\s+qr\s+code|purchase\s+digital\s+gift\s+cards)\b",
        re.IGNORECASE,
    ),
]

_FINANCIAL_POSSIBLE_PATTERNS = [
    re.compile(
        r"\b(?:claim\s+your\s+(?:prize|reward|cashback|subsidy|refund)\s+today)\b",
        re.IGNORECASE,
    ),
]


def _collect_matches(text: str, patterns: List[re.Pattern[str]]) -> List[str]:
    """Return deduplicated, non-overlapping exact substrings in order of appearance."""
    raw_matches: List[Tuple[int, int, str]] = []
    for regex in patterns:
        for match in regex.finditer(text):
            phrase = match.group(0)
            if phrase and phrase in text:
                raw_matches.append((match.start(), match.end(), phrase))

    # Prefer longer span when two matches overlap, then earlier start
    raw_matches.sort(key=lambda item: (-(item[1] - item[0]), item[0]))
    kept: List[Tuple[int, int, str]] = []
    seen_lower = set()
    for start, end, phrase in raw_matches:
        if phrase.lower() in seen_lower:
            continue
        if any(not (end <= k_start or start >= k_end) for k_start, k_end, _ in kept):
            continue
        kept.append((start, end, phrase))
        seen_lower.add(phrase.lower())

    kept.sort(key=lambda item: item[0])
    return [phrase for _, _, phrase in kept]


def build_kill_chain(text: str) -> Dict[str, Any]:
    """Analyze a message across the 4-stage scam kill chain without inventing stages.

    Stages:
        1. Hook
        2. Trust Building
        3. Credential Theft
        4. Financial Exploitation

    Args:
        text: Input message string.

    Returns:
        JSON-compatible dictionary with stage-by-stage status, evidence, and explanation.
    """
    try:
        if not isinstance(text, str) or not text.strip():
            empty_stages = [
                {
                    "stage": stage,
                    "status": "UNKNOWN",
                    "evidence": [],
                    "explanation": "Cannot evaluate stage because input text is empty.",
                }
                for stage in KILL_CHAIN_STAGES
            ]
            return {
                "stages": empty_stages,
                "detected_stage_count": 0,
                "summary": "No message content provided to build a scam kill chain.",
                "error": "Input text must be a non-empty string.",
            }

        # 1. Hook
        hook_strong = _collect_matches(text, _HOOK_STRONG_PATTERNS)
        hook_possible = _collect_matches(text, _HOOK_POSSIBLE_PATTERNS)
        if hook_strong:
            hook_status = "DETECTED"
            hook_evidence = hook_strong
            hook_explanation = (
                "The message opens with an explicit threat, alarm, or reward lure "
                "designed to capture immediate attention."
            )
        elif hook_possible:
            hook_status = "POSSIBLE"
            hook_evidence = hook_possible
            hook_explanation = (
                "The message uses alert-style framing that may act as an attention hook, "
                "though no specific threat or prize lure was extracted."
            )
        else:
            hook_status = "NOT_DETECTED"
            hook_evidence = []
            hook_explanation = (
                "No deceptive threat, urgent lure, or windfall hook was found in the message."
            )

        # 3. Credential Theft (evaluated before Trust Building context check)
        cred_strong = _collect_matches(text, _CREDENTIAL_DETECTED_PATTERNS)
        cred_possible = _collect_matches(text, _CREDENTIAL_POSSIBLE_PATTERNS)
        if cred_strong:
            cred_status = "DETECTED"
            cred_evidence = cred_strong
            cred_explanation = (
                "Confirmed credential-harvesting indicator: the message explicitly requests "
                "sensitive credentials (such as OTP, PIN, CVV, password, card/Aadhaar/PAN details), "
                "remote access, or a login link."
            )
        elif cred_possible:
            cred_status = "POSSIBLE"
            cred_evidence = cred_possible
            cred_explanation = (
                "Suspicious verification request: the message prompts for KYC or identity "
                "verification that could lead to credential collection, though no explicit "
                "OTP, password, or sensitive credential is requested here."
            )
        else:
            cred_status = "NOT_DETECTED"
            cred_evidence = []
            cred_explanation = (
                "No explicit request for credentials, OTPs, passwords, remote access, or "
                "verification links appears in the message."
            )

        # 4. Financial Exploitation
        fin_strong = _collect_matches(text, _FINANCIAL_DETECTED_PATTERNS)
        fin_possible = _collect_matches(text, _FINANCIAL_POSSIBLE_PATTERNS)
        if fin_strong:
            fin_status = "DETECTED"
            fin_evidence = fin_strong
            fin_explanation = (
                "The message directly demands a payment, fee, deposit, or money transfer."
            )
        elif fin_possible:
            fin_status = "POSSIBLE"
            fin_evidence = fin_possible
            fin_explanation = (
                "The message references claiming a financial benefit, which can precede a fee "
                "demand, though no direct payment instruction is present."
            )
        else:
            fin_status = "NOT_DETECTED"
            fin_evidence = []
            fin_explanation = (
                "No demand for payment, fee, transfer, or financial action is present in the message."
            )

        # 2. Trust Building
        has_other_scam_signal = any(
            status in ("DETECTED", "POSSIBLE")
            for status in (hook_status, cred_status, fin_status)
        )
        trust_strong = _collect_matches(text, _TRUST_DETECTED_PATTERNS)
        trust_context = _collect_matches(text, _TRUST_CONTEXT_PATTERNS)
        if trust_strong:
            trust_status = "DETECTED"
            trust_evidence = trust_strong
            trust_explanation = (
                "The message invokes an official agency, officer, or institutional authority "
                "to manufacture credibility."
            )
        elif trust_context and has_other_scam_signal:
            trust_status = "POSSIBLE"
            trust_evidence = trust_context
            trust_explanation = (
                "The message references familiar personal service or account details alongside "
                "a coercive or transactional prompt, which can establish false legitimacy."
            )
        else:
            trust_status = "NOT_DETECTED"
            trust_evidence = []
            trust_explanation = (
                "No impersonation of an authority figure or deceptive credibility-building "
                "claim was detected."
            )

        stages = [
            {
                "stage": "Hook",
                "status": hook_status,
                "evidence": hook_evidence,
                "explanation": hook_explanation,
            },
            {
                "stage": "Trust Building",
                "status": trust_status,
                "evidence": trust_evidence,
                "explanation": trust_explanation,
            },
            {
                "stage": "Credential Theft",
                "status": cred_status,
                "evidence": cred_evidence,
                "explanation": cred_explanation,
            },
            {
                "stage": "Financial Exploitation",
                "status": fin_status,
                "evidence": fin_evidence,
                "explanation": fin_explanation,
            },
        ]

        detected_count = sum(1 for s in stages if s["status"] == "DETECTED")
        active_names = [s["stage"] for s in stages if s["status"] in ("DETECTED", "POSSIBLE")]
        if not active_names:
            summary = "No kill-chain stages are supported by the message content."
        else:
            summary = (
                f"Evidence supports {detected_count} confirmed stage(s); "
                f"active or possible stages: {', '.join(active_names)}."
            )

        return {
            "stages": stages,
            "detected_stage_count": detected_count,
            "summary": summary,
        }
    except Exception as exc:
        fallback_stages = [
            {
                "stage": stage,
                "status": "UNKNOWN",
                "evidence": [],
                "explanation": "Stage analysis could not be completed due to an error.",
            }
            for stage in KILL_CHAIN_STAGES
        ]
        return {
            "stages": fallback_stages,
            "detected_stage_count": 0,
            "summary": "Kill-chain analysis failed due to an internal error.",
            "error": str(exc),
        }
