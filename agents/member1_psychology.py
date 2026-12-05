"""Member 1: Psychological Intelligence Agent for KAVACH-AI.

Analyzes suspicious messages for six psychological manipulation techniques:
1. Fear
2. Urgency
3. Greed
4. False Authority
5. Social Pressure
6. Intimidation

Uses Gemini or Groq LLM when configured via environment variables and falls back
to a deterministic rule-based analyzer when no API key is present or on API failure.
"""

from __future__ import annotations

import json
import os
import re
from typing import Any, Dict, List, Optional, Tuple

try:
    from dotenv import load_dotenv

    load_dotenv()
except Exception:
    pass


VALID_CATEGORIES = (
    "Fear",
    "Urgency",
    "Greed",
    "False Authority",
    "Social Pressure",
    "Intimidation",
)

VALID_RISK_LEVELS = ("LOW", "MEDIUM", "HIGH")

_CATEGORY_CANONICAL_MAP = {cat.lower(): cat for cat in VALID_CATEGORIES}

# Each rule: (compiled_regex, category, explanation, confidence, requires_action_context)
_RAW_RULES: List[Tuple[str, str, str, float, bool]] = [
    # 1. Fear
    (
        r"\baccount\s+will\s+be\s+(?:blocked|suspended|frozen|closed|deactivated|terminated)\b",
        "Fear",
        "Creates fear of losing access to essential banking or account services.",
        0.95,
        False,
    ),
    (
        r"\belectricity\s+connection\s+will\s+be\s+disconnected\b",
        "Fear",
        "Threatens sudden loss of an essential utility to trigger panic and compliance.",
        0.94,
        False,
    ),
    (
        r"\b(?:power|meter|service|sim|card|connection)\s+will\s+be\s+(?:disconnected|deactivated|blocked|suspended|cut\s+off)\b",
        "Fear",
        "Uses threat of service disruption to induce anxiety and hasty action.",
        0.90,
        False,
    ),
    (
        r"\bparcel(?:\s+delivery)?\s+is\s+(?:on\s+hold|blocked)\b",
        "Fear",
        "Creates anxiety about losing or missing an expected package delivery.",
        0.74,
        False,
    ),
    (
        r"\b(?:shipment|package|delivery)\s+(?:failed|returned|held|stuck)\b",
        "Fear",
        "Uses fear of losing a delivery to nudge the recipient toward clicking or paying.",
        0.72,
        False,
    ),
    (
        r"\bunusual\s+(?:activity|login|transaction)\s+detected\b",
        "Fear",
        "Triggers alarm about unauthorized access or fraud on the user's account.",
        0.86,
        False,
    ),
    (
        r"\b(?:account|card)\s+(?:compromised|at\s+risk|under\s+threat|frozen|blocked|suspended)\b",
        "Fear",
        "Exploits fear of financial loss or account compromise.",
        0.85,
        False,
    ),
    # 2. Urgency
    (
        r"\bimmediately\b",
        "Urgency",
        "Pressures the recipient to act instantly without stopping to verify.",
        0.88,
        False,
    ),
    (
        r"\bright\s+now\b",
        "Urgency",
        "Demands immediate compliance to prevent critical reflection.",
        0.84,
        False,
    ),
    (
        r"\bwithin\s+\d+\s+(?:hours?|hrs?|minutes?|mins?)\b",
        "Urgency",
        "Imposes an artificial countdown deadline to force rushed decision-making.",
        0.88,
        False,
    ),
    (
        r"\b(?:act\s+fast|last\s+chance|final\s+notice|final\s+warning|limited\s+time|before\s+midnight|expires?\s+(?:today|tonight|soon))\b",
        "Urgency",
        "Uses artificial time scarcity to discourage independent verification.",
        0.87,
        False,
    ),
    (
        r"\burgent(?:ly)?\b",
        "Urgency",
        "Frames the situation as an emergency to heighten stress and speed up compliance.",
        0.80,
        False,
    ),
    (
        r"\b(?:today|tonight)\b",
        "Urgency",
        "Sets a same-day deadline that pressures the user into acting before checking official sources.",
        0.78,
        True,
    ),
    # 3. Greed
    (
        r"\bwon\s+a\s+lottery\b",
        "Greed",
        "Appeals to unexpected windfall desire to lower skepticism.",
        0.94,
        False,
    ),
    (
        r"\breceive\s+your\s+prize\b",
        "Greed",
        "Dangles a promised reward to motivate the recipient to pay or comply.",
        0.88,
        False,
    ),
    (
        r"\b(?:won|win|winner)\b[^.!?\n]{0,35}\b(?:lottery|jackpot|prize|reward|cash|gift)\b",
        "Greed",
        "Exploits excitement over an unearned financial prize or reward.",
        0.92,
        False,
    ),
    (
        r"\b(?:claim\s+your\s+(?:prize|reward|bonus|cashback|subsidy|refund)|cashback\s+reward|guaranteed\s+return|double\s+your\s+money)\b",
        "Greed",
        "Uses financial reward promises to entice hasty engagement.",
        0.86,
        False,
    ),
    (
        r"\b(?:pre-approved\s+(?:loan|credit)|earn\s+(?:rs\.?|inr|\$)?\s*\d[\d,]*\s*(?:daily|per\s+day|weekly))\b",
        "Greed",
        "Promises easy money or effortless credit to attract financially motivated victims.",
        0.84,
        False,
    ),
    # 4. False Authority
    (
        r"\b(?:reserve\s+bank(?:\s+of\s+india)?|rbi|income\s+tax\s+department|cyber\s+crime\s+(?:cell|police)|ministry\s+of\s+\w+|electricity\s+board|trai|customs\s+department)\b",
        "False Authority",
        "Invokes a government, regulatory, or utility authority to manufacture credibility.",
        0.90,
        False,
    ),
    (
        r"\b(?:official\s+customer\s+(?:care|support)|customer\s+care\s+executive|kyc\s+department|electricity\s+officer|senior\s+officer|bank\s+manager|director\s+speaking)\b",
        "False Authority",
        "Claims an official or authoritative role so the recipient complies without questioning.",
        0.85,
        False,
    ),
    # 5. Social Pressure
    (
        r"\b(?:everyone\s+is\s+(?:claiming|joining)|thousands\s+(?:have\s+joined|are\s+earning)|don'?t\s+miss\s+out|limited\s+spots\s+left|selected\s+among\s+top\s+users|exclusive\s+invitation|trusted\s+by\s+millions)\b",
        "Social Pressure",
        "Uses herd behavior or exclusivity cues to make the recipient feel pressured to participate.",
        0.80,
        False,
    ),
    (
        r"\bkeep\s+this\s+confidential\b",
        "Social Pressure",
        "Isolates the target from seeking advice from peers or colleagues.",
        0.82,
        False,
    ),
    # 6. Intimidation
    (
        r"\b(?:arrest\s+warrant|legal\s+action|police\s+case|fir\s+(?:will\s+be\s+)?(?:filed|registered)|court\s+notice|cyber\s+cell\s+complaint|prosecution|jail|blacklisted|seizure\s+of\s+assets)\b",
        "Intimidation",
        "Uses threats of legal punishment, arrest, or law-enforcement action to coerce compliance.",
        0.95,
        False,
    ),
    (
        r"\b(?:heavy\s+fine|penalty\s+charges|strict\s+action\s+will\s+be\s+taken)\b",
        "Intimidation",
        "Threatens severe penalties to frighten the recipient into immediate obedience.",
        0.86,
        False,
    ),
]

_COMPILED_RULES = [
    (re.compile(pattern, re.IGNORECASE), category, explanation, confidence, needs_ctx)
    for pattern, category, explanation, confidence, needs_ctx in _RAW_RULES
]

_ACTION_OR_THREAT_CONTEXT_RE = re.compile(
    r"\b(?:pay|verify|click|claim|update|share|send|call|submit|blocked|disconnected|suspended|deactivated|warrant|fine)\b",
    re.IGNORECASE,
)

_PROTECTIVE_BOILERPLATE_RE = re.compile(
    r"\b(?:if\s+(?:you|u)\s+have\s+not\s+(?:done|initiated|authorized|made)|if\s+not\s+(?:done|initiated|authorized|made|you)(?:\s+by\s+you)?|if\s+unauthorized|not\s+recognized\s+by\s+you)\b",
    re.IGNORECASE,
)


def _locate_exact_substring(source_text: str, candidate: str) -> Optional[str]:
    """Return an exact substring from source_text matching candidate, or None."""
    if not candidate or not isinstance(candidate, str):
        return None
    cleaned = candidate.strip()
    if not cleaned:
        return None
    if cleaned in source_text:
        return cleaned
    idx = source_text.lower().find(cleaned.lower())
    if idx != -1:
        return source_text[idx : idx + len(cleaned)]
    return None


def _deduplicate_overlapping_spans(
    source_text: str, spans: List[Dict[str, Any]]
) -> List[Dict[str, Any]]:
    """Remove overlapping or duplicate spans, keeping higher-confidence/longer ones."""
    positioned: List[Tuple[int, int, Dict[str, Any]]] = []
    lower_text = source_text.lower()
    for span in spans:
        phrase = span["text"]
        start = lower_text.find(phrase.lower())
        if start == -1:
            continue
        end = start + len(phrase)
        positioned.append((start, end, span))

    # Prefer higher confidence, then longer match
    positioned.sort(key=lambda item: (-item[2]["confidence"], -(item[1] - item[0]), item[0]))

    kept: List[Tuple[int, int, Dict[str, Any]]] = []
    for start, end, span in positioned:
        overlaps = any(not (end <= k_start or start >= k_end) for k_start, k_end, _ in kept)
        if not overlaps:
            kept.append((start, end, span))

    kept.sort(key=lambda item: item[0])
    return [item[2] for item in kept]


def _calibrate_risk_level(spans: List[Dict[str, Any]]) -> str:
    """Calibrate LOW/MEDIUM/HIGH risk level from detected manipulation evidence."""
    if not spans:
        return "LOW"

    max_conf = max(span["confidence"] for span in spans)
    categories = {span["category"] for span in spans}

    if len(categories) >= 2 and max_conf >= 0.75:
        return "HIGH"
    if max_conf >= 0.90 and (
        len(spans) >= 2 or bool(categories & {"Fear", "Greed", "Intimidation"})
    ):
        return "HIGH"
    if max_conf >= 0.45:
        return "MEDIUM"
    return "LOW"


def _build_summary(spans: List[Dict[str, Any]], risk_level: str) -> str:
    """Generate a concise psychological summary grounded in the detected categories."""
    if not spans:
        return (
            "No overt psychological manipulation techniques were detected. "
            "The message appears informational, though routine verification is still advised."
        )

    ordered_categories: List[str] = []
    for span in spans:
        if span["category"] not in ordered_categories:
            ordered_categories.append(span["category"])

    if len(ordered_categories) == 1:
        cat_text = ordered_categories[0].lower()
    elif len(ordered_categories) == 2:
        cat_text = f"{ordered_categories[0].lower()} and {ordered_categories[1].lower()}"
    else:
        cat_text = (
            ", ".join(c.lower() for c in ordered_categories[:-1])
            + f", and {ordered_categories[-1].lower()}"
        )

    if risk_level == "HIGH":
        return (
            f"The message uses {cat_text} to pressure the recipient into acting quickly "
            "without verifying through official channels."
        )
    return (
        f"The message shows signs of {cat_text} that could influence the recipient "
        "to act before verifying details."
    )


def _generate_verification_steps(text: str, spans: List[Dict[str, Any]]) -> List[str]:
    """Produce context-aware verification recommendations."""
    lower = text.lower()
    steps: List[str] = []

    if any(word in lower for word in ("bank", "kyc", "account", "upi", "card")):
        steps.append(
            "Verify directly through your official bank application, netbanking portal, "
            "or the helpline number printed on the back of your card."
        )
    if any(word in lower for word in ("electricity", "power", "bill", "meter", "utility")):
        steps.append(
            "Check your bill status on your official electricity provider's app or website "
            "instead of paying through numbers or links in the message."
        )
    if any(word in lower for word in ("parcel", "delivery", "courier", "package", "shipment")):
        steps.append(
            "Track your shipment using the official courier website or merchant order page "
            "rather than paying unexpected redelivery fees."
        )
    if any(word in lower for word in ("lottery", "prize", "won", "jackpot", "reward", "subsidy")):
        steps.append(
            "Never pay an upfront processing fee or tax to claim a prize, lottery, or subsidy; "
            "verify any legitimate award through an independent official portal."
        )
    if any(word in lower for word in ("police", "warrant", "arrest", "cyber", "court", "tax")):
        steps.append(
            "Do not transfer money to resolve alleged legal or police notices; verify independently "
            "via official government helplines such as the national cybercrime portal."
        )

    if not steps:
        if spans:
            steps.append(
                "Independently verify the sender using an official website, app, or trusted "
                "phone directory before clicking links, sharing details, or sending money."
            )
        else:
            steps.append(
                "Confirm the details in your official service app or account statement if you "
                "did not expect this notification."
            )

    if spans:
        steps.append(
            "Do not share OTPs, PINs, passwords, or KYC documents in response to unsolicited messages."
        )

    return steps


def _is_inside_protective_clause(text: str, match_start: int) -> bool:
    """Return True when an urgency cue appears solely inside standard anti-fraud boilerplate."""
    preceding = text[max(0, match_start - 90) : match_start]
    return bool(_PROTECTIVE_BOILERPLATE_RE.search(preceding))


def _deterministic_analyze(text: str) -> Dict[str, Any]:
    """Rule-based deterministic psychological manipulation analysis."""
    has_action_context = bool(_ACTION_OR_THREAT_CONTEXT_RE.search(text))
    raw_spans: List[Dict[str, Any]] = []

    for regex, category, explanation, confidence, requires_ctx in _COMPILED_RULES:
        if requires_ctx and not has_action_context:
            continue
        for match in regex.finditer(text):
            if category == "Urgency" and _is_inside_protective_clause(text, match.start()):
                continue
            exact_phrase = match.group(0)
            if not exact_phrase or exact_phrase not in text:
                continue
            raw_spans.append(
                {
                    "text": exact_phrase,
                    "category": category,
                    "explanation": explanation,
                    "confidence": round(float(confidence), 2),
                }
            )

    spans = _deduplicate_overlapping_spans(text, raw_spans)
    risk_level = _calibrate_risk_level(spans)
    summary = _build_summary(spans, risk_level)
    verification_steps = _generate_verification_steps(text, spans)

    return {
        "risk_level": risk_level,
        "summary": summary,
        "manipulation_spans": spans,
        "verification_steps": verification_steps,
    }


def _build_llm_prompt(text: str) -> str:
    """Construct strict JSON extraction prompt for Gemini or Groq."""
    return (
        "You are a psychological manipulation analyst for KAVACH-AI.\n"
        "Analyze the following message ONLY for these six techniques:\n"
        "Fear, Urgency, Greed, False Authority, Social Pressure, Intimidation.\n\n"
        "Strict rules:\n"
        "1. Every item in manipulation_spans MUST have 'text' copied verbatim from the input message. "
        "Do NOT paraphrase or fabricate phrases.\n"
        "2. 'category' MUST be one of: Fear, Urgency, Greed, False Authority, Social Pressure, Intimidation.\n"
        "3. 'confidence' MUST be a float between 0 and 1.\n"
        "4. 'risk_level' MUST be LOW, MEDIUM, or HIGH, reflecting the actual evidence. "
        "Benign informational messages must be LOW with an empty manipulation_spans array.\n"
        "5. Respond with ONLY valid JSON matching:\n"
        '{"risk_level":"LOW|MEDIUM|HIGH","summary":"...","manipulation_spans":'
        '[{"text":"exact substring","category":"...","explanation":"...","confidence":0.9}],'
        '"verification_steps":["..."]}\n\n'
        f"Message:\n{text}"
    )


def _extract_json_object(raw_response: str) -> Optional[Dict[str, Any]]:
    """Parse JSON from raw LLM text, stripping optional markdown code fences."""
    cleaned = raw_response.strip()
    if cleaned.startswith("```"):
        cleaned = re.sub(r"^```(?:json)?\s*", "", cleaned)
        cleaned = re.sub(r"\s*```$", "", cleaned)
    try:
        parsed = json.loads(cleaned)
        return parsed if isinstance(parsed, dict) else None
    except json.JSONDecodeError:
        match = re.search(r"\{.*\}", cleaned, re.DOTALL)
        if not match:
            return None
        try:
            parsed = json.loads(match.group(0))
            return parsed if isinstance(parsed, dict) else None
        except json.JSONDecodeError:
            return None


def _sanitize_llm_output(text: str, raw_dict: Dict[str, Any]) -> Optional[Dict[str, Any]]:
    """Verify LLM output structure, enforce exact verbatim substrings, and clamp scores."""
    raw_spans = raw_dict.get("manipulation_spans")
    if not isinstance(raw_spans, list):
        return None

    validated_spans: List[Dict[str, Any]] = []
    for item in raw_spans:
        if not isinstance(item, dict):
            continue
        exact_phrase = _locate_exact_substring(text, item.get("text", ""))
        if not exact_phrase:
            continue

        raw_cat = str(item.get("category", "")).strip().lower()
        canonical_cat = _CATEGORY_CANONICAL_MAP.get(raw_cat)
        if not canonical_cat:
            continue

        try:
            conf = float(item.get("confidence", 0.5))
        except (TypeError, ValueError):
            conf = 0.5
        conf = round(max(0.0, min(1.0, conf)), 2)

        explanation = str(item.get("explanation", "")).strip()
        if not explanation:
            explanation = f"Uses {canonical_cat.lower()} framing to influence user judgment."

        validated_spans.append(
            {
                "text": exact_phrase,
                "category": canonical_cat,
                "explanation": explanation,
                "confidence": conf,
            }
        )

    validated_spans = _deduplicate_overlapping_spans(text, validated_spans)

    raw_risk = str(raw_dict.get("risk_level", "")).strip().upper()
    if raw_risk not in VALID_RISK_LEVELS:
        risk_level = _calibrate_risk_level(validated_spans)
    elif not validated_spans:
        risk_level = "LOW"
    else:
        risk_level = raw_risk

    summary = str(raw_dict.get("summary", "")).strip() or _build_summary(
        validated_spans, risk_level
    )

    raw_steps = raw_dict.get("verification_steps")
    if isinstance(raw_steps, list):
        verification_steps = [str(step).strip() for step in raw_steps if str(step).strip()]
    else:
        verification_steps = []
    if not verification_steps:
        verification_steps = _generate_verification_steps(text, validated_spans)

    return {
        "risk_level": risk_level,
        "summary": summary,
        "manipulation_spans": validated_spans,
        "verification_steps": verification_steps,
    }


def _call_gemini(prompt: str, api_key: str) -> Optional[str]:
    """Call Gemini API if google-genai or google-generativeai is available."""
    try:
        from google import genai

        client = genai.Client(api_key=api_key)
        model_name = os.getenv("GEMINI_MODEL", "gemini-2.0-flash")
        response = client.models.generate_content(model=model_name, contents=prompt)
        return getattr(response, "text", None)
    except Exception:
        pass

    try:
        import requests

        model_name = os.getenv("GEMINI_MODEL", "gemini-2.0-flash")
        url = (
            f"https://generativelanguage.googleapis.com/v1beta/models/"
            f"{model_name}:generateContent?key={api_key}"
        )
        resp = requests.post(
            url,
            json={"contents": [{"parts": [{"text": prompt}]}]},
            timeout=10,
        )
        resp.raise_for_status()
        data = resp.json()
        return data["candidates"][0]["content"]["parts"][0]["text"]
    except Exception:
        return None


def _call_groq(prompt: str, api_key: str) -> Optional[str]:
    """Call Groq OpenAI-compatible chat completions endpoint."""
    try:
        import requests

        model_name = os.getenv("GROQ_MODEL", "llama-3.1-8b-instant")
        resp = requests.post(
            "https://api.groq.com/openai/v1/chat/completions",
            headers={
                "Authorization": f"Bearer {api_key}",
                "Content-Type": "application/json",
            },
            json={
                "model": model_name,
                "messages": [{"role": "user", "content": prompt}],
                "temperature": 0.1,
            },
            timeout=10,
        )
        resp.raise_for_status()
        data = resp.json()
        return data["choices"][0]["message"]["content"]
    except Exception:
        return None


def _try_llm_analysis(text: str) -> Optional[Dict[str, Any]]:
    """Attempt LLM-based psychological analysis via Gemini or Groq if keys exist."""
    gemini_key = os.getenv("GEMINI_API_KEY") or os.getenv("GOOGLE_API_KEY")
    groq_key = os.getenv("GROQ_API_KEY")

    if not gemini_key and not groq_key:
        return None

    prompt = _build_llm_prompt(text)
    raw_text: Optional[str] = None

    if gemini_key:
        raw_text = _call_gemini(prompt, gemini_key)
    if not raw_text and groq_key:
        raw_text = _call_groq(prompt, groq_key)
    if not raw_text:
        return None

    parsed = _extract_json_object(raw_text)
    if not parsed:
        return None

    return _sanitize_llm_output(text, parsed)


def analyze_message(text: str) -> Dict[str, Any]:
    """Analyze a message for psychological manipulation techniques.

    Args:
        text: Input message string to analyze.

    Returns:
        JSON-compatible dictionary containing risk_level, summary,
        manipulation_spans, and verification_steps.
    """
    try:
        if not isinstance(text, str) or not text.strip():
            return {
                "risk_level": "LOW",
                "summary": "No message content provided for psychological analysis.",
                "manipulation_spans": [],
                "verification_steps": [
                    "Provide a non-empty message to analyze for manipulation indicators."
                ],
                "error": "Input text must be a non-empty string.",
            }

        llm_result = _try_llm_analysis(text)
        if llm_result is not None:
            return llm_result

        return _deterministic_analyze(text)
    except Exception as exc:
        return {
            "risk_level": "LOW",
            "summary": "Unable to complete psychological analysis due to an internal error.",
            "manipulation_spans": [],
            "verification_steps": [
                "Verify the message manually through official service channels."
            ],
            "error": str(exc),
        }
