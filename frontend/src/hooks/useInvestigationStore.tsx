import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { fetchHealth } from "../services/api";
import type {
  AgentStreamEvent,
  FullAnalysisResponse,
  HealthResponse,
  InvestigationSessionRecord,
  QuizValidationResult,
} from "../types/api";

export type BackendConnectionState = "checking" | "connected" | "disconnected";

interface InvestigationStoreContextValue {
  health: HealthResponse | null;
  connectionState: BackendConnectionState;
  healthError: string | null;
  refreshHealth: () => Promise<void>;
  sessionHistory: InvestigationSessionRecord[];
  activeRecord: InvestigationSessionRecord | null;
  recordInvestigation: (
    result: FullAnalysisResponse,
    sourceType: "text" | "screenshot",
    activityFeed?: AgentStreamEvent[]
  ) => InvestigationSessionRecord;
  selectInvestigation: (id: string) => void;
  clearActiveSelection: () => void;
  attachQuizResult: (recordId: string, validation: QuizValidationResult) => void;
  deleteSessionRecord: (id: string) => void;
  clearSessionHistory: () => void;
}

const InvestigationStoreContext = createContext<InvestigationStoreContextValue | undefined>(
  undefined
);

export function InvestigationProvider({ children }: { children: React.ReactNode }) {
  const [health, setHealth] = useState<HealthResponse | null>(null);
  const [connectionState, setConnectionState] = useState<BackendConnectionState>("checking");
  const [healthError, setHealthError] = useState<string | null>(null);

  const [sessionHistory, setSessionHistory] = useState<InvestigationSessionRecord[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);

  const refreshHealth = useCallback(async () => {
    setConnectionState((prev) => (prev === "connected" ? "connected" : "checking"));
    try {
      const data = await fetchHealth();
      setHealth(data);
      setConnectionState("connected");
      setHealthError(null);
    } catch (err) {
      setConnectionState("disconnected");
      setHealthError(err instanceof Error ? err.message : "Backend unreachable.");
    }
  }, []);

  useEffect(() => {
    void refreshHealth();
    const timer = window.setInterval(() => {
      void refreshHealth();
    }, 30000);
    return () => window.clearInterval(timer);
  }, [refreshHealth]);

  const recordInvestigation = useCallback(
    (
      result: FullAnalysisResponse,
      sourceType: "text" | "screenshot",
      activityFeed: AgentStreamEvent[] = []
    ) => {
      const id =
        typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
          ? crypto.randomUUID()
          : `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

      const record: InvestigationSessionRecord = {
        id,
        createdAt: new Date().toISOString(),
        sourceType,
        result,
        activityFeed,
      };

      setSessionHistory((prev) => [record, ...prev]);
      setActiveId(id);
      return record;
    },
    []
  );

  const selectInvestigation = useCallback((id: string) => {
    setActiveId(id);
  }, []);

  const clearActiveSelection = useCallback(() => {
    setActiveId(null);
  }, []);

  const attachQuizResult = useCallback((recordId: string, validation: QuizValidationResult) => {
    setSessionHistory((prev) =>
      prev.map((item) =>
        item.id === recordId ? { ...item, quizValidation: validation } : item
      )
    );
  }, []);

  const deleteSessionRecord = useCallback((id: string) => {
    setSessionHistory((prev) => {
      const filtered = prev.filter((item) => item.id !== id);
      setActiveId((current) => {
        if (current !== id) return current;
        return filtered.length > 0 ? filtered[0].id : null;
      });
      return filtered;
    });
  }, []);

  const clearSessionHistory = useCallback(() => {
    setSessionHistory([]);
    setActiveId(null);
  }, []);

  const activeRecord = useMemo(
    () => sessionHistory.find((item) => item.id === activeId) ?? null,
    [sessionHistory, activeId]
  );

  const value = useMemo<InvestigationStoreContextValue>(
    () => ({
      health,
      connectionState,
      healthError,
      refreshHealth,
      sessionHistory,
      activeRecord,
      recordInvestigation,
      selectInvestigation,
      clearActiveSelection,
      attachQuizResult,
      deleteSessionRecord,
      clearSessionHistory,
    }),
    [
      health,
      connectionState,
      healthError,
      refreshHealth,
      sessionHistory,
      activeRecord,
      recordInvestigation,
      selectInvestigation,
      clearActiveSelection,
      attachQuizResult,
      deleteSessionRecord,
      clearSessionHistory,
    ]
  );

  return (
    <InvestigationStoreContext.Provider value={value}>
      {children}
    </InvestigationStoreContext.Provider>
  );
}

export function useInvestigationStore(): InvestigationStoreContextValue {
  const ctx = useContext(InvestigationStoreContext);
  if (!ctx) {
    throw new Error("useInvestigationStore must be used inside InvestigationProvider.");
  }
  return ctx;
}
