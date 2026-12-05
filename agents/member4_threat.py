"""Member 4: Threat Assessment Agent for KAVACH-AI.

Synthesizes outputs from Member 1 (psychology), Member 2 (pattern similarity
and kill chain), and Member 3 (technical verification) using evidence quality
and uncertainty awareness rather than naive warning counts.
"""

from __future__ import annotations

from typing import Any, Dict, List, Optional

VALID_THREAT_LEVELS = (
    "HIGH RISK",
    "MEDIUM RISK",
    "LOW RISK",
    "INSUFFICIENT EVIDENCE",
)


def _is_usable_result(payload: Any) -> bool:
    return isinstance(payload, dict) and len(payload) > 0 and "error" not in payload


def _dedupe_preserve_order(items: List[str]) -> List[str]:
    seen = set()
    result: List[str] = []
    for item in items:
        cleaned = str(item).strip()
        if cleaned and cleaned not in seen:
            result.append(cleaned)
            seen.add(cleaned)
    return result


def assess_threat(
    psychology: Optional[Dict[str, Any]],
    intelligence: Optional[Dict[str, Any]],
    kill_chain: Optional[Dict[str, Any]],
    verification: Optional[Dict[str, Any]],
) -> Dict[str, Any]:
    """Combine outputs from Agents 1, 2, and 3 into an evidence-weighted threat assessment.

    Args:
        psychology: Output dictionary from analyze_message().
        intelligence: Output dictionary from find_similar_scams().
        kill_chain: Output dictionary from build_kill_chain().
        verification: Output dictionary from verify_message().

    Returns:
        JSON-compatible dictionary with risk_level, summary, supporting_evidence,
        confidence, uncertainties, and recommended_actions.
    """
    try:
        supporting_evidence: List[str] = []
        uncertainties: List[str] = []

        psych_ok = _is_usable_result(psychology)
        intel_ok = _is_usable_result(intelligence)
        kc_ok = _is_usable_result(kill_chain)
        ver_ok = _is_usable_result(verification)

        missing_modules: List[str] = []
        for name, flag, obj in (
            ("psychology", psych_ok, psychology),
            ("intelligence", intel_ok, intelligence),
            ("kill_chain", kc_ok, kill_chain),
            ("verification", ver_ok, verification),
        ):
            if not flag:
                reason = (
                    obj.get("error")
                    if isinstance(obj, dict) and "error" in obj
                    else "missing or empty output"
                )
                missing_modules.append(name)
                uncertainties.append(f"Agent '{name}' output unavailable ({reason}).")

        # Extract Psychological Evidence (Member 1)
        spans: List[Dict[str, Any]] = []
        psych_categories: List[str] = []
        strong_psych_spans: List[Dict[str, Any]] = []
        if psych_ok and isinstance(psychology, dict):
            raw_spans = psychology.get("manipulation_spans", [])
            if isinstance(raw_spans, list):
                for span in raw_spans:
                    if isinstance(span, dict) and span.get("text"):
                        spans.append(span)
                        cat = str(span.get("category", "")).strip()
                        if cat and cat not in psych_categories:
                            psych_categories.append(cat)
                        conf = float(span.get("confidence", 0.0))
                        if conf >= 0.80:
                            strong_psych_spans.append(span)
                        supporting_evidence.append(
                            f"Psychological ({cat}): \"{span['text']}\" (confidence {conf:.2f})"
                        )

        # Extract Kill-Chain Evidence (Member 2)
        detected_stages: List[Dict[str, Any]] = []
        possible_stages: List[Dict[str, Any]] = []
        unknown_stages: List[Dict[str, Any]] = []
        cred_possible_only = False
        cred_detected = False
        fin_detected = False
        hook_detected = False

        if kc_ok and isinstance(kill_chain, dict):
            raw_stages = kill_chain.get("stages", [])
            if isinstance(raw_stages, list):
                for stage_obj in raw_stages:
                    if not isinstance(stage_obj, dict):
                        continue
                    stage_name = str(stage_obj.get("stage", ""))
                    status = str(stage_obj.get("status", "UNKNOWN"))
                    evidence = [str(e) for e in stage_obj.get("evidence", []) if str(e).strip()]

                    if status == "DETECTED":
                        detected_stages.append(stage_obj)
                        if stage_name == "Hook":
                            hook_detected = True
                        elif stage_name == "Credential Theft":
                            cred_detected = True
                        elif stage_name == "Financial Exploitation":
                            fin_detected = True
                        if evidence:
                            supporting_evidence.append(
                                f"Kill Chain [{stage_name} - DETECTED]: "
                                + ", ".join(f'"{ev}"' for ev in evidence)
                            )
                    elif status == "POSSIBLE":
                        possible_stages.append(stage_obj)
                        if stage_name == "Credential Theft":
                            cred_possible_only = True
                            uncertainties.append(
                                "Suspicious verification/KYC prompt observed without explicit "
                                "requests for OTPs, passwords, or PINs; not treated as confirmed credential theft."
                            )
                        if evidence:
                            supporting_evidence.append(
                                f"Kill Chain [{stage_name} - POSSIBLE]: "
                                + ", ".join(f'"{ev}"' for ev in evidence)
                            )
                    elif status == "UNKNOWN":
                        unknown_stages.append(stage_obj)

        # Extract Pattern Similarity Evidence (Member 2) - corroborating context only
        meaningful_matches: List[Dict[str, Any]] = []
        top_similarity = 0.0
        if intel_ok and isinstance(intelligence, dict):
            raw_matches = intelligence.get("matches", [])
            threshold = float(intelligence.get("similarity_threshold", 0.25))
            if isinstance(raw_matches, list):
                for match in raw_matches:
                    if not isinstance(match, dict):
                        continue
                    score = float(match.get("similarity_score", 0.0))
                    top_similarity = max(top_similarity, score)
                    if score >= threshold:
                        meaningful_matches.append(match)
                        supporting_evidence.append(
                            f"Pattern Resemblance (non-conclusive): {match.get('category', 'Unknown')} "
                            f"template '{match.get('title', '')}' (similarity {score:.4f})"
                        )

        # Extract Technical Verification Evidence (Member 3)
        ver_status = "UNABLE_TO_VERIFY"
        high_tech_findings: List[Dict[str, Any]] = []
        medium_tech_findings: List[Dict[str, Any]] = []
        low_tech_findings: List[Dict[str, Any]] = []
        if ver_ok and isinstance(verification, dict):
            ver_status = str(verification.get("overall_status", "UNABLE_TO_VERIFY"))
            for finding in verification.get("findings", []):
                if not isinstance(finding, dict):
                    continue
                sev = str(finding.get("severity", "low")).lower()
                detail = str(finding.get("detail", "")).strip()
                indicator = str(finding.get("indicator", "")).strip()
                if sev == "high":
                    high_tech_findings.append(finding)
                    supporting_evidence.append(f"Technical Finding (high): {indicator} — {detail}")
                elif sev == "medium":
                    medium_tech_findings.append(finding)
                    supporting_evidence.append(f"Technical Finding (medium): {indicator} — {detail}")
                else:
                    low_tech_findings.append(finding)
            for lim in verification.get("limitations", []):
                uncertainties.append(str(lim))

        tx_ctx: Dict[str, Any] = {}
        if ver_ok and isinstance(verification, dict):
            raw_tx = verification.get("transaction_context")
            if isinstance(raw_tx, dict):
                tx_ctx = raw_tx

        tx_disqualifiers = [
            str(d) for d in tx_ctx.get("disqualifiers", []) if str(d).strip()
        ]
        is_benign_tx = bool(tx_ctx.get("is_benign_transaction")) and not tx_disqualifiers
        is_benign_informational = bool(tx_ctx.get("is_benign_informational")) and not tx_disqualifiers
        has_benign_context = is_benign_tx or is_benign_informational
        tx_category = str(tx_ctx.get("notification_category") or "none")
        is_ambiguous_bank_notice = tx_category == "ambiguous_bank_notice"
        sanitized_tx_details: Dict[str, Any] = {}
        raw_details = tx_ctx.get("details")
        if isinstance(raw_details, dict):
            sanitized_tx_details = {
                k: v
                for k, v in raw_details.items()
                if k in ("bank_name", "transaction_amount", "merchant_name", "transaction_date") and v
            }

        for dq in tx_disqualifiers:
            supporting_evidence.append(f"Suspicious Content Signal ({dq})")

        # Flag conflicting or missing evidence explicitly
        if (
            meaningful_matches
            and not spans
            and not detected_stages
            and not tx_disqualifiers
            and ver_status != "VERIFIED_SUSPICIOUS"
            and not is_benign_tx
        ):
            uncertainties.append(
                "Conflicting evidence: lexical pattern similarity exists, but no psychological "
                "manipulation, kill-chain attack stage, or suspicious technical indicator was found."
            )

        if (spans or detected_stages) and ver_status == "UNABLE_TO_VERIFY":
            uncertainties.append(
                "No URLs, phone numbers, or email addresses were present for independent technical verification."
            )

        # --- Evidence-Weighted Risk Classification ---
        possible_stage_names = [str(s.get("stage", "")) for s in possible_stages]
        isolated_ambiguous_hook = (
            possible_stage_names == ["Hook"]
            and not detected_stages
            and not spans
            and not meaningful_matches
            and not tx_disqualifiers
            and ver_status not in ("VERIFIED_SUSPICIOUS", "POTENTIALLY_SUSPICIOUS")
        )
        has_any_behavioral_or_tech_signal = bool(
            spans
            or detected_stages
            or (possible_stages and not isolated_ambiguous_hook)
            or ver_status in ("VERIFIED_SUSPICIOUS", "POTENTIALLY_SUSPICIOUS")
            or tx_disqualifiers
        )

        # 1. Insufficient Evidence when core modules are missing/unusable or only isolated ambiguity exists
        if (not psych_ok and not kc_ok) or (len(missing_modules) >= 3 and not detected_stages and not high_tech_findings):
            risk_level = "INSUFFICIENT EVIDENCE"
            confidence = 0.2
            summary = (
                "Insufficient agent evidence is available to determine whether the message is safe or malicious."
            )
        elif (
            isolated_ambiguous_hook
            or (
                is_ambiguous_bank_notice
                and not has_any_behavioral_or_tech_signal
                and not is_benign_tx
            )
            or (
                bool(unknown_stages)
                and not has_any_behavioral_or_tech_signal
                and not meaningful_matches
            )
        ):
            risk_level = "INSUFFICIENT EVIDENCE"
            confidence = 0.35
            summary = (
                "Message references a bank or alert without sufficient transaction details, manipulation "
                "cues, or verifiable technical indicators to determine risk safely."
                if is_ambiguous_bank_notice
                else "Message contains an isolated alert cue without supporting manipulation, "
                "scam pattern, or suspicious technical evidence to classify safely."
            )
        elif (
            meaningful_matches
            and not has_any_behavioral_or_tech_signal
            and not is_benign_tx
        ):
            # Similarity alone must never prove fraud or force HIGH RISK
            risk_level = "INSUFFICIENT EVIDENCE"
            confidence = 0.35
            summary = (
                "Only lexical similarity to known scam templates was observed without supporting "
                "manipulation, kill-chain, or technical evidence."
            )
        elif (
            (fin_detected and (hook_detected or bool(strong_psych_spans)))
            or (cred_detected and (fin_detected or hook_detected or bool(strong_psych_spans) or ver_status == "VERIFIED_SUSPICIOUS"))
            or (len(psych_categories) >= 2 and len(strong_psych_spans) >= 1 and (bool(detected_stages) or ver_status == "VERIFIED_SUSPICIOUS"))
            or (ver_status == "VERIFIED_SUSPICIOUS" and (bool(detected_stages) or bool(spans) or len(high_tech_findings) >= 2))
        ):
            risk_level = "HIGH RISK"
            base_conf = 0.78
            if detected_stages:
                base_conf += 0.06 * min(2, len(detected_stages))
            if ver_status == "VERIFIED_SUSPICIOUS":
                base_conf += 0.07
            if meaningful_matches:
                base_conf += 0.04
            if missing_modules:
                base_conf -= 0.08 * len(missing_modules)
            confidence = round(max(0.55, min(0.96, base_conf)), 2)

            if cred_possible_only and not cred_detected:
                summary = (
                    "High-risk social engineering indicators detected based on coercive manipulation "
                    "and confirmed threat/lure staging; the KYC prompt remains a suspicious request "
                    "rather than confirmed credential theft."
                )
            else:
                summary = (
                    "High-risk threat assessed from converging direct evidence across manipulation "
                    "tactics, confirmed kill-chain stages, and/or technical red flags."
                )
        elif (
            bool(spans)
            or bool(detected_stages)
            or bool(possible_stages)
            or bool(tx_disqualifiers)
            or ver_status in ("VERIFIED_SUSPICIOUS", "POTENTIALLY_SUSPICIOUS")
        ):
            risk_level = "MEDIUM RISK"
            base_conf = 0.55
            if detected_stages or strong_psych_spans:
                base_conf += 0.10
            if ver_status == "VERIFIED_SUSPICIOUS":
                base_conf += 0.10
            if missing_modules:
                base_conf -= 0.08
            confidence = round(max(0.35, min(0.78, base_conf)), 2)
            summary = (
                "Moderate or partial suspicious indicators were found, but direct evidence does not "
                "confirm a full multi-stage attack."
            )
        else:
            # Genuine vs Insufficient Context:
            # LOW RISK requires both zero threats AND sufficient benign notification context;
            # ordinary greetings / conversational chatter without context -> INSUFFICIENT EVIDENCE.
            if psych_ok and kc_ok:
                if has_benign_context:
                    risk_level = "LOW RISK"
                    base_conf = 0.85 if ver_status == "NO_SUSPICIOUS_EVIDENCE_FOUND" else 0.78
                    if is_benign_tx:
                        base_conf = min(0.94, base_conf + float(tx_ctx.get("confidence_boost", 0.06)))
                    confidence = round(
                        max(0.55, base_conf - (0.1 * len(missing_modules) if missing_modules else 0.0)),
                        2,
                    )
                    if is_benign_tx:
                        pos_inds = [str(p) for p in tx_ctx.get("positive_indicators", []) if str(p).strip()]
                        if pos_inds:
                            supporting_evidence.append(
                                "Routine transaction confirmation structure detected (" + ", ".join(pos_inds) + ")."
                            )
                        if tx_category == "routine_balance":
                            summary = (
                                "This message appears to be a routine bank balance notification. "
                                "No significant scam indicators were detected."
                            )
                        else:
                            summary = (
                                "This message appears to be a routine bank transaction notification. "
                                "No significant scam indicators were detected."
                            )
                    else:
                        supporting_evidence.append(
                            "Routine service/informational context observed with no psychological manipulation, "
                            "kill-chain stages, scam template matches, or suspicious technical red flags."
                        )
                        summary = (
                            "Low risk: the message shows routine informational context and no evidence "
                            "of manipulation, attack staging, or suspicious technical indicators."
                        )
                else:
                    risk_level = "INSUFFICIENT EVIDENCE"
                    confidence = 0.30
                    uncertainties.append(
                        "Message lacks identifiable scam indicators as well as routine transaction or service notification context."
                    )
                    summary = (
                        "This appears to be ordinary conversational text. "
                        "There is not enough information to perform a meaningful scam assessment."
                    )
            else:
                risk_level = "INSUFFICIENT EVIDENCE"
                confidence = 0.25
                summary = (
                    "Insufficient evidence to confirm safety or risk due to missing core analyses."
                )

        # Build tailored recommended actions
        recommended_actions: List[str] = []
        if risk_level == "HIGH RISK":
            recommended_actions.extend(
                [
                    "Do not click any links, install apps, share OTPs/PINs/passwords, or make payments requested in this message.",
                    "Verify the claim independently using an official app, website typed manually, or trusted customer care number.",
                ]
            )
        elif risk_level == "MEDIUM RISK":
            recommended_actions.extend(
                [
                    "Treat the message with caution and verify the request through an independent official channel before replying or paying.",
                    "Avoid sharing sensitive personal or financial details until the sender's identity is confirmed.",
                ]
            )
        elif risk_level == "LOW RISK":
            recommended_actions.append(
                "No scam indicators were found, but confirm any unexpected financial notice in your official service app."
            )
        else:
            recommended_actions.extend(
                [
                    "Run all analysis modules with complete message text before relying on an automated risk decision.",
                    "Independently verify the sender via official channels if the message requests action or information.",
                ]
            )

        if psych_ok and isinstance(psychology, dict):
            for step in psychology.get("verification_steps", []):
                if isinstance(step, str) and step.strip():
                    recommended_actions.append(step)

        is_confirmed_routine = risk_level == "LOW RISK" and is_benign_tx
        return {
            "risk_level": risk_level,
            "summary": summary,
            "supporting_evidence": _dedupe_preserve_order(supporting_evidence),
            "confidence": float(confidence),
            "uncertainties": _dedupe_preserve_order(uncertainties),
            "recommended_actions": _dedupe_preserve_order(recommended_actions),
            "is_routine_transaction": is_confirmed_routine,
            "notification_category": tx_category if is_confirmed_routine else "none",
            "transaction_details": sanitized_tx_details if is_confirmed_routine else {},
        }
    except Exception as exc:
        return {
            "risk_level": "INSUFFICIENT EVIDENCE",
            "summary": "Threat assessment could not be completed due to an internal error.",
            "supporting_evidence": [],
            "confidence": 0.0,
            "uncertainties": [f"Internal assessment error: {exc}"],
            "recommended_actions": [
                "Manually verify the message through official channels before taking any action."
            ],
            "error": str(exc),
        }
