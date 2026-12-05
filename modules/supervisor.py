"""Supervisor orchestrating all five KAVACH-AI specialist agents."""

from __future__ import annotations

from datetime import datetime, timezone
from typing import Any, Callable, Dict, Optional, Tuple

from agents import (
    member1_psychology,
    member2_intelligence,
    member3_verification,
    member4_threat,
    member5_cognitive,
)

EventCallback = Callable[[Dict[str, Any]], None]


class Supervisor:
    """Coordinates sequential execution and failure tracking across Agents 1-5."""

    EXECUTION_ORDER = (
        "input_validation",
        "psychology",
        "intelligence",
        "kill_chain",
        "verification",
        "threat_assessment",
        "cognitive_protection",
    )

    def _emit(
        self,
        on_event: Optional[EventCallback],
        event_type: str,
        step: str,
        actor: str,
        message: str,
        status: str,
        extra: Optional[Dict[str, Any]] = None,
    ) -> None:
        """Emit a real execution lifecycle event when an event listener is attached."""
        if on_event is None:
            return
        payload: Dict[str, Any] = {
            "event": event_type,
            "step": step,
            "actor": actor,
            "message": message,
            "status": status,
            "timestamp": datetime.now(timezone.utc).isoformat(),
        }
        if extra:
            payload.update(extra)
        try:
            on_event(payload)
        except Exception:
            # Event listener issues must never abort the investigation pipeline.
            pass

    def _run_step(
        self,
        step_name: str,
        actor: str,
        start_message: str,
        complete_message: str,
        fn: Callable[..., Any],
        on_event: Optional[EventCallback],
        *args: Any,
    ) -> Tuple[Dict[str, Any], Dict[str, Any]]:
        """Execute one specialist agent safely without fabricating results on error."""
        self._emit(on_event, "agent_started", step_name, actor, start_message, "RUNNING")
        try:
            output = fn(*args)
            if not isinstance(output, dict):
                err = f"Agent '{step_name}' returned non-dict output ({type(output).__name__})."
                self._emit(on_event, "agent_failed", step_name, actor, err, "FAILED")
                return {}, {"status": "FAILED", "error": err}
            if "error" in output and output["error"]:
                err = str(output["error"])
                self._emit(on_event, "agent_failed", step_name, actor, err, "FAILED")
                return output, {"status": "FAILED", "error": err}
            self._emit(on_event, "agent_completed", step_name, actor, complete_message, "SUCCESS")
            return output, {"status": "SUCCESS", "error": None}
        except Exception as exc:
            err = str(exc)
            self._emit(on_event, "agent_failed", step_name, actor, err, "FAILED")
            return {}, {"status": "FAILED", "error": err}

    def run(
        self,
        message: Any,
        on_event: Optional[EventCallback] = None,
    ) -> Dict[str, Any]:
        """Execute the full five-agent pipeline in the defined order.

        Order:
            1. Validate input.
            2. Agent 1: analyze_message(text)
            3. Agent 2: find_similar_scams(text)
            4. Agent 2: build_kill_chain(text)
            5. Agent 3: verify_message(text)
            6. Agent 4: assess_threat(psychology, intelligence, kill_chain, verification)
            7. Agent 5: generate_quiz(message, threat_assessment, psychology, intelligence, verification)
        """
        agent_status: Dict[str, Dict[str, Any]] = {}

        # 1. Validate input
        self._emit(
            on_event,
            "pipeline_started",
            "input_validation",
            "SUPERVISOR",
            "Investigation initialized. Validating submitted message.",
            "RUNNING",
        )

        if not isinstance(message, str) or not message.strip():
            validation_error = "Input message must be a non-empty string."
            agent_status["input_validation"] = {
                "status": "FAILED",
                "error": validation_error,
            }
            self._emit(
                on_event,
                "agent_failed",
                "input_validation",
                "SUPERVISOR",
                validation_error,
                "FAILED",
            )
            for skipped_key in ("psychology", "intelligence", "kill_chain", "verification"):
                agent_status[skipped_key] = {
                    "status": "SKIPPED",
                    "error": "Skipped due to invalid or empty input.",
                }
                self._emit(
                    on_event,
                    "agent_skipped",
                    skipped_key,
                    "SUPERVISOR",
                    f"Skipped {skipped_key} due to invalid or empty input.",
                    "SKIPPED",
                )

            psychology: Dict[str, Any] = {}
            intelligence: Dict[str, Any] = {}
            kill_chain: Dict[str, Any] = {}
            verification: Dict[str, Any] = {}

            threat_assessment, threat_status = self._run_step(
                "threat_assessment",
                "AGENT 04 — THREAT ASSESSMENT",
                "Correlating available evidence and reporting missing input.",
                "Threat assessment completed with insufficient evidence status.",
                member4_threat.assess_threat,
                on_event,
                None,
                None,
                None,
                None,
            )
            agent_status["threat_assessment"] = threat_status

            cognitive_protection, quiz_status = self._run_step(
                "cognitive_protection",
                "AGENT 05 — COGNITIVE PROTECTION",
                "Preparing cognitive protection challenge.",
                "Awareness challenge prepared.",
                member5_cognitive.generate_quiz,
                on_event,
                "",
                threat_assessment or None,
                None,
                None,
                None,
            )
            agent_status["cognitive_protection"] = quiz_status

            final_result = {
                "original_message": message if isinstance(message, str) else "",
                "psychology": psychology,
                "intelligence": intelligence,
                "kill_chain": kill_chain,
                "verification": verification,
                "threat_assessment": threat_assessment,
                "cognitive_protection": cognitive_protection,
                "agent_status": agent_status,
            }
            self._emit(
                on_event,
                "pipeline_completed",
                "complete",
                "INVESTIGATION COMPLETE",
                "Investigation completed with insufficient input evidence.",
                "SUCCESS",
                {"result": final_result},
            )
            return final_result

        text = message
        agent_status["input_validation"] = {"status": "SUCCESS", "error": None}
        self._emit(
            on_event,
            "agent_completed",
            "input_validation",
            "SUPERVISOR",
            "Input validated. Dispatching analytical agents.",
            "SUCCESS",
        )

        # 2. Agent 1: Psychological Intelligence
        psychology, psych_status = self._run_step(
            "psychology",
            "AGENT 01 — PSYCHOLOGICAL INTELLIGENCE",
            "Examining language for urgency, fear, greed, false authority, social pressure, and intimidation.",
            "Psychological manipulation analysis completed.",
            member1_psychology.analyze_message,
            on_event,
            text,
        )
        agent_status["psychology"] = psych_status

        # 3. Agent 2: Scam Similarity Intelligence
        intelligence, intel_status = self._run_step(
            "intelligence",
            "AGENT 02 — SCAM INTELLIGENCE",
            "Comparing message characteristics against known scam signatures.",
            "Scam pattern similarity comparison completed.",
            member2_intelligence.find_similar_scams,
            on_event,
            text,
        )
        agent_status["intelligence"] = intel_status

        # 4. Agent 2: Kill-Chain Analysis
        kill_chain, kc_status = self._run_step(
            "kill_chain",
            "AGENT 02 — SCAM INTELLIGENCE",
            "Evaluating evidence across Hook, Trust Building, Credential Theft, and Financial Exploitation.",
            "Four-stage kill-chain mapping completed.",
            member2_intelligence.build_kill_chain,
            on_event,
            text,
        )
        agent_status["kill_chain"] = kc_status

        # 5. Agent 3: Technical Verification
        verification, ver_status = self._run_step(
            "verification",
            "AGENT 03 — EVIDENCE VERIFICATION",
            "Extracting and examining URLs, domains, phone numbers, emails, and technical indicators.",
            "Technical evidence verification completed.",
            member3_verification.verify_message,
            on_event,
            text,
        )
        agent_status["verification"] = ver_status

        self._emit(
            on_event,
            "supervisor_correlating",
            "supervisor_correlation",
            "SUPERVISOR",
            "Analytical evidence received. Coordinating threat assessment.",
            "RUNNING",
        )

        # Pass explicit error marker to Agent 4 when an upstream agent failed with empty dict
        def _for_downstream(
            payload: Dict[str, Any], status_entry: Dict[str, Any]
        ) -> Optional[Dict[str, Any]]:
            if payload:
                return payload
            if status_entry.get("status") == "FAILED":
                return {"error": status_entry.get("error") or "Agent execution failed."}
            return None

        # 6. Agent 4: Threat Assessment
        threat_assessment, threat_status = self._run_step(
            "threat_assessment",
            "AGENT 04 — THREAT ASSESSMENT",
            "Correlating psychological signals, scam intelligence, and verification evidence.",
            "Threat assessment synthesized.",
            member4_threat.assess_threat,
            on_event,
            _for_downstream(psychology, psych_status),
            _for_downstream(intelligence, intel_status),
            _for_downstream(kill_chain, kc_status),
            _for_downstream(verification, ver_status),
        )
        agent_status["threat_assessment"] = threat_status

        # 7. Agent 5: Cognitive Protection
        cognitive_protection, quiz_status = self._run_step(
            "cognitive_protection",
            "AGENT 05 — COGNITIVE PROTECTION",
            "Preparing a scenario-based awareness assessment grounded in findings.",
            "Cognitive protection quiz prepared.",
            member5_cognitive.generate_quiz,
            on_event,
            text,
            threat_assessment or None,
            psychology or None,
            intelligence or None,
            verification or None,
        )
        agent_status["cognitive_protection"] = quiz_status

        final_result = {
            "original_message": text,
            "psychology": psychology,
            "intelligence": intelligence,
            "kill_chain": kill_chain,
            "verification": verification,
            "threat_assessment": threat_assessment,
            "cognitive_protection": cognitive_protection,
            "agent_status": agent_status,
        }
        self._emit(
            on_event,
            "pipeline_completed",
            "complete",
            "INVESTIGATION COMPLETE",
            "Threat intelligence report generated successfully.",
            "SUCCESS",
            {"result": final_result},
        )
        return final_result
