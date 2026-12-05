"""Member 3: Evidence Verification Agent for KAVACH-AI.

Extracts technical indicators (URLs, domains, phone numbers, email addresses)
and performs safe offline syntactic/structural verification without visiting
links or fabricating external reputation results.
"""

from __future__ import annotations

import ipaddress
import os
import re
from typing import Any, Dict, List, Set, Tuple
from urllib.parse import urlparse

from modules.transaction_detector import analyze_transaction_notification

VALID_VERIFICATION_STATUSES = (
    "VERIFIED_SUSPICIOUS",
    "POTENTIALLY_SUSPICIOUS",
    "NO_SUSPICIOUS_EVIDENCE_FOUND",
    "UNABLE_TO_VERIFY",
)

_URL_SHORTENERS = {
    "bit.ly",
    "tinyurl.com",
    "t.co",
    "goo.gl",
    "rb.gy",
    "is.gd",
    "cutt.ly",
    "ow.ly",
    "shorturl.at",
    "tiny.cc",
    "t.ly",
}

_SUSPICIOUS_TLDS = {
    "xyz",
    "top",
    "click",
    "loan",
    "tk",
    "ml",
    "ga",
    "cf",
    "gq",
    "buzz",
    "vip",
    "work",
    "cam",
    "club",
}

_FREE_WEBMAIL_DOMAINS = {
    "gmail.com",
    "yahoo.com",
    "outlook.com",
    "hotmail.com",
    "live.com",
    "proton.me",
    "protonmail.com",
    "rediffmail.com",
}

_SENSITIVE_DOMAIN_KEYWORDS = (
    "bank",
    "kyc",
    "verify",
    "secure",
    "login",
    "signin",
    "update",
    "sbi",
    "hdfc",
    "icici",
    "axis",
    "paytm",
    "phonepe",
    "upi",
    "gov",
    "tax",
    "rbi",
    "parcel",
    "courier",
    "electricity",
    "refund",
    "support",
    "helpline",
)

_EXECUTABLE_EXTENSIONS = (".apk", ".exe", ".bat", ".scr", ".msi", ".dmg", ".cmd")

_OFFICIAL_CLAIM_RE = re.compile(
    r"\b(?:bank|rbi|reserve\s+bank|government|ministry|income\s+tax|police|cyber\s+crime|electricity\s+board|customer\s+(?:care|support))\b",
    re.IGNORECASE,
)

_EMAIL_RE = re.compile(r"\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b")
_URL_RE = re.compile(
    r"(?:https?://|www\.)[^\s<>\"'\])}]+",
    re.IGNORECASE,
)
_BARE_DOMAIN_RE = re.compile(
    r"\b(?:[a-zA-Z0-9-]+\.)+(?:com|org|net|in|co\.in|gov\.in|edu|io|xyz|top|click|info|online|site|ly|co|me|tk|ml|ga|cf|gq|club|vip|buzz)(?:/[^\s<>\"'\])}]+)?\b",
    re.IGNORECASE,
)
_PHONE_CANDIDATE_RE = re.compile(
    r"(?<!\w)(?:\+?\d{1,3}[\s-]?)?(?:\(?\d{3,5}\)?[\s.-]?)\d{3,5}[\s.-]?\d{4,5}(?!\w)"
)
_CURRENCY_PREFIX_RE = re.compile(
    r"(?:rs\.?|inr|usd|eur|\$|₹|ref(?:\s*no\.?)?|utr(?:\s*no\.?)?|txn\s*id|transaction\s*id|awb|order\s*id|a/c(?:\s*no\.?)?)\s*[:#\-]?\s*$",
    re.IGNORECASE,
)


def _strip_trailing_punctuation(value: str) -> str:
    return value.rstrip(".,;:!?\"'")


def _extract_indicators(text: str) -> Dict[str, List[str]]:
    """Extract deduplicated URLs, domains, phone numbers, and email addresses."""
    emails: List[str] = []
    seen_emails: Set[str] = set()
    email_spans: List[Tuple[int, int]] = []

    for match in _EMAIL_RE.finditer(text):
        email = match.group(0).strip()
        lower = email.lower()
        email_spans.append((match.start(), match.end()))
        if lower not in seen_emails:
            emails.append(email)
            seen_emails.add(lower)

    urls: List[str] = []
    seen_urls: Set[str] = set()
    url_spans: List[Tuple[int, int]] = []

    for match in _URL_RE.finditer(text):
        raw_url = _strip_trailing_punctuation(match.group(0))
        if not raw_url:
            continue
        url_spans.append((match.start(), match.end()))
        if raw_url.lower() not in seen_urls:
            urls.append(raw_url)
            seen_urls.add(raw_url.lower())

    domains: List[str] = []
    seen_domains: Set[str] = set()

    def _add_domain(dom: str) -> None:
        cleaned = dom.strip().lower().rstrip(".")
        if cleaned and cleaned not in seen_domains:
            domains.append(cleaned)
            seen_domains.add(cleaned)

    for raw_url in urls:
        parsed = urlparse(raw_url if "://" in raw_url else f"http://{raw_url}")
        if parsed.hostname:
            _add_domain(parsed.hostname)

    for email in emails:
        if "@" in email:
            _add_domain(email.split("@", 1)[1])

    # Check bare domains (e.g., bit.ly/abc) not already inside extracted URLs/emails
    occupied_spans = email_spans + url_spans
    for match in _BARE_DOMAIN_RE.finditer(text):
        start, end = match.start(), match.end()
        if any(not (end <= s or start >= e) for s, e in occupied_spans):
            continue
        candidate = _strip_trailing_punctuation(match.group(0))
        if not candidate:
            continue
        if "/" in candidate and candidate.lower() not in seen_urls:
            urls.append(candidate)
            seen_urls.add(candidate.lower())
        parsed = urlparse(f"http://{candidate}")
        if parsed.hostname:
            _add_domain(parsed.hostname)

    phone_numbers: List[str] = []
    seen_phones: Set[str] = set()
    for match in _PHONE_CANDIDATE_RE.finditer(text):
        start, end = match.start(), match.end()
        if any(not (end <= s or start >= e) for s, e in occupied_spans):
            continue
        prefix_window = text[max(0, start - 20) : start]
        if _CURRENCY_PREFIX_RE.search(prefix_window):
            continue
        raw_phone = match.group(0).strip()
        digits = re.sub(r"\D", "", raw_phone)
        if 10 <= len(digits) <= 15 and digits not in seen_phones:
            phone_numbers.append(raw_phone)
            seen_phones.add(digits)

    return {
        "urls": urls,
        "domains": domains,
        "phone_numbers": phone_numbers,
        "email_addresses": emails,
    }


def _is_ip_host(host: str) -> bool:
    try:
        ipaddress.ip_address(host)
        return True
    except ValueError:
        return False


def _analyze_url(raw_url: str) -> Tuple[List[Dict[str, str]], bool, bool]:
    """Return (findings, has_strong_flag, has_mild_flag) for a single URL."""
    findings: List[Dict[str, str]] = []
    has_strong = False
    has_mild = False

    has_explicit_http = raw_url.lower().startswith("http://")
    parsed = urlparse(raw_url if "://" in raw_url else f"http://{raw_url}")
    host = (parsed.hostname or "").lower()
    path_and_query = f"{parsed.path or ''} {parsed.query or ''}".lower()
    tld = host.rsplit(".", 1)[-1] if "." in host else ""

    if has_explicit_http:
        has_mild = True
        findings.append(
            {
                "indicator": raw_url,
                "type": "insecure_transport",
                "severity": "medium",
                "detail": "URL uses unencrypted http:// rather than https://.",
            }
        )

    if "@" in (parsed.netloc or ""):
        has_strong = True
        findings.append(
            {
                "indicator": raw_url,
                "type": "userinfo_obfuscation",
                "severity": "high",
                "detail": "URL contains '@' userinfo syntax, which can disguise the real destination host.",
            }
        )

    if host and _is_ip_host(host):
        has_strong = True
        findings.append(
            {
                "indicator": raw_url,
                "type": "ip_literal_url",
                "severity": "high",
                "detail": "URL uses a raw IP address instead of an official domain name.",
            }
        )

    if "xn--" in host:
        has_strong = True
        findings.append(
            {
                "indicator": raw_url,
                "type": "punycode_domain",
                "severity": "high",
                "detail": "Domain uses punycode ('xn--'), which can be used in lookalike homograph URLs.",
            }
        )

    is_shortener = host in _URL_SHORTENERS
    if is_shortener:
        findings.append(
            {
                "indicator": raw_url,
                "type": "url_shortener",
                "severity": "high" if has_explicit_http else "medium",
                "detail": f"Uses URL shortener '{host}', hiding the actual destination without visiting it.",
            }
        )
        if has_explicit_http or any(k in path_and_query for k in _SENSITIVE_DOMAIN_KEYWORDS):
            has_strong = True
        else:
            has_mild = True

    if any(parsed.path.lower().endswith(ext) for ext in _EXECUTABLE_EXTENSIONS):
        has_strong = True
        findings.append(
            {
                "indicator": raw_url,
                "type": "executable_download",
                "severity": "high",
                "detail": "URL points directly to an installer or executable file.",
            }
        )

    if tld in _SUSPICIOUS_TLDS:
        findings.append(
            {
                "indicator": host,
                "type": "high_risk_tld_pattern",
                "severity": "medium",
                "detail": f"Domain uses '.{tld}', which is frequently abused in transient campaigns (not proof of fraud on its own).",
            }
        )
        if has_explicit_http or any(k in host for k in _SENSITIVE_DOMAIN_KEYWORDS):
            has_strong = True
        else:
            has_mild = True

    _ACTION_LURE_PATH_TERMS = (
        "verify",
        "kyc",
        "login",
        "signin",
        "update",
        "claim",
        "refund",
        "suspend",
        "unlock",
        "password",
    )
    matched_host_keywords = [kw for kw in _SENSITIVE_DOMAIN_KEYWORDS if kw in host]
    matched_path_lure_keywords = [kw for kw in _ACTION_LURE_PATH_TERMS if kw in path_and_query]
    is_suspicious_keyword_context = bool(
        matched_path_lure_keywords
        or (
            matched_host_keywords
            and (has_explicit_http or "-" in host or len(host.split(".")) >= 4)
        )
    )
    matched_keywords = list(dict.fromkeys(matched_host_keywords + matched_path_lure_keywords))
    if is_suspicious_keyword_context and matched_keywords and not is_shortener:
        findings.append(
            {
                "indicator": raw_url,
                "type": "sensitive_keyword_in_url",
                "severity": "medium",
                "detail": (
                    f"Unverified URL contains sensitive institutional/action terms ({', '.join(matched_keywords[:4])}) "
                    "in a suspicious structure; ownership cannot be confirmed offline."
                ),
            }
        )
        if has_explicit_http or bool(matched_path_lure_keywords):
            has_strong = True
        else:
            has_mild = True

    if not findings:
        findings.append(
            {
                "indicator": raw_url,
                "type": "unverified_normal_url",
                "severity": "info",
                "detail": (
                    f"URL '{host}' has no structural red flags (HTTPS with standard domain structure); "
                    "not treated as suspicious offline, though live reputation lookup is unavailable."
                ),
            }
        )

    return findings, has_strong, has_mild


def _has_live_reputation_service() -> bool:
    return bool(
        os.getenv("VIRUSTOTAL_API_KEY")
        or os.getenv("GOOGLE_SAFE_BROWSING_API_KEY")
        or os.getenv("URLSCAN_API_KEY")
    )


def verify_message(text: str) -> Dict[str, Any]:
    """Extract and safely verify technical indicators in a message.

    Args:
        text: Input message string.

    Returns:
        JSON-compatible dictionary with indicators, findings, overall_status,
        summary, and limitations.
    """
    empty_indicators: Dict[str, List[str]] = {
        "urls": [],
        "domains": [],
        "phone_numbers": [],
        "email_addresses": [],
    }
    try:
        if not isinstance(text, str) or not text.strip():
            return {
                "indicators": empty_indicators,
                "findings": [],
                "overall_status": "UNABLE_TO_VERIFY",
                "summary": "No message content provided for technical verification.",
                "limitations": [
                    "Input text is empty, so no technical indicators could be extracted.",
                    "Live external URL/domain reputation verification is unavailable.",
                ],
                "error": "Input text must be a non-empty string.",
            }

        indicators = _extract_indicators(text)
        total_indicators = sum(len(v) for v in indicators.values())
        limitations: List[str] = [
            "Suspicious links are never automatically visited for safety.",
        ]
        if not _has_live_reputation_service():
            limitations.append(
                "Live reputation verification is unavailable (no external threat-intelligence API configured); "
                "results reflect offline syntactic and structural checks only."
            )
        else:
            limitations.append(
                "External reputation queries are disabled in offline verification mode; "
                "results reflect local structural analysis only."
            )

        transaction_context = analyze_transaction_notification(text)

        if total_indicators == 0:
            limitations.append(
                "No URLs, domain names, phone numbers, or email addresses were found in the message."
            )
            return {
                "indicators": indicators,
                "findings": [],
                "overall_status": "UNABLE_TO_VERIFY",
                "summary": (
                    "No technical indicators (URLs, domains, phone numbers, or email addresses) "
                    "were found to verify."
                ),
                "limitations": limitations,
                "transaction_context": transaction_context,
            }

        findings: List[Dict[str, str]] = []
        has_strong_flag = False
        has_mild_flag = False

        for url in indicators["urls"]:
            url_findings, strong, mild = _analyze_url(url)
            findings.extend(url_findings)
            has_strong_flag = has_strong_flag or strong
            has_mild_flag = has_mild_flag or mild

        claims_official = bool(_OFFICIAL_CLAIM_RE.search(text))
        for email in indicators["email_addresses"]:
            domain = email.split("@", 1)[1].lower()
            if domain in _FREE_WEBMAIL_DOMAINS and claims_official:
                has_strong_flag = True
                findings.append(
                    {
                        "indicator": email,
                        "type": "free_webmail_impersonation_mismatch",
                        "severity": "high",
                        "detail": (
                            f"Email uses free webmail provider '{domain}' while the message references "
                            "an official or institutional context."
                        ),
                    }
                )
            else:
                findings.append(
                    {
                        "indicator": email,
                        "type": "unverified_email_address",
                        "severity": "info",
                        "detail": (
                            f"Email address '{email}' extracted with no structural anomalies; "
                            "not treated as suspicious offline, though sender ownership is unverified."
                        ),
                    }
                )

        for phone in indicators["phone_numbers"]:
            findings.append(
                {
                    "indicator": phone,
                    "type": "unverified_phone_number",
                    "severity": "info",
                    "detail": (
                        f"Phone number '{phone}' extracted with no structural anomalies; "
                        "not treated as suspicious offline, though caller ownership is unverified."
                    ),
                }
            )

        if has_strong_flag:
            overall_status = "VERIFIED_SUSPICIOUS"
            summary = (
                "Technical indicators exhibit concrete high-risk structural patterns "
                "(such as insecure HTTP with sensitive keywords, URL shorteners, or obfuscation)."
            )
        elif has_mild_flag:
            overall_status = "POTENTIALLY_SUSPICIOUS"
            summary = (
                "Technical indicators show mild structural anomalies, and offline checks alone "
                "cannot confirm whether the domains or contacts are legitimate."
            )
        else:
            overall_status = "NO_SUSPICIOUS_EVIDENCE_FOUND"
            summary = (
                "Extracted technical indicators appear structurally normal and non-suspicious; "
                "live reputation verification was not performed."
            )

        return {
            "indicators": indicators,
            "findings": findings,
            "overall_status": overall_status,
            "summary": summary,
            "limitations": limitations,
            "transaction_context": transaction_context,
        }
    except Exception as exc:
        return {
            "indicators": empty_indicators,
            "findings": [],
            "overall_status": "UNABLE_TO_VERIFY",
            "summary": "Technical verification could not be completed due to an internal error.",
            "limitations": [
                "Live external URL/domain reputation verification is unavailable.",
            ],
            "error": str(exc),
        }
