"""Integration entrypoint for the complete KAVACH-AI five-agent pipeline."""

from __future__ import annotations

from typing import Any, Callable, Dict, Optional

from agents.member5_cognitive import validate_answer
from modules.supervisor import Supervisor

_SUPERVISOR = Supervisor()


def run_full_analysis(message: str) -> Dict[str, Any]:
    """Execute all five KAVACH-AI agents via the Supervisor and return unified output.

    Args:
        message: Raw user-submitted message to inspect.

    Returns:
        JSON-compatible dictionary containing:
            - original_message
            - psychology
            - intelligence
            - kill_chain
            - verification
            - threat_assessment
            - cognitive_protection
            - agent_status
    """
    try:
        return _SUPERVISOR.run(message)
    except Exception as exc:
        return {
            "original_message": message if isinstance(message, str) else "",
            "psychology": {},
            "intelligence": {},
            "kill_chain": {},
            "verification": {},
            "threat_assessment": {},
            "cognitive_protection": {},
            "agent_status": {
                "supervisor": {"status": "FAILED", "error": str(exc)},
            },
        }


def stream_full_analysis(
    message: str,
    on_event: Optional[Callable[[Dict[str, Any]], None]] = None,
) -> Dict[str, Any]:
    """Execute the five-agent pipeline while emitting real-time lifecycle events."""
    try:
        return _SUPERVISOR.run(message, on_event=on_event)
    except Exception as exc:
        fallback = {
            "original_message": message if isinstance(message, str) else "",
            "psychology": {},
            "intelligence": {},
            "kill_chain": {},
            "verification": {},
            "threat_assessment": {},
            "cognitive_protection": {},
            "agent_status": {
                "supervisor": {"status": "FAILED", "error": str(exc)},
            },
        }
        if on_event is not None:
            try:
                on_event(
                    {
                        "event": "pipeline_failed",
                        "step": "supervisor",
                        "actor": "SUPERVISOR",
                        "message": str(exc),
                        "status": "FAILED",
                        "result": fallback,
                    }
                )
            except Exception:
                pass
        return fallback


__all__ = [
    "run_full_analysis",
    "stream_full_analysis",
    "validate_answer",
]
