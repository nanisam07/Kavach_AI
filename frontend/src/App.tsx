import { AnimatePresence, MotionConfig } from "framer-motion";
import { Toaster } from "react-hot-toast";
import { BrowserRouter, Navigate, Route, Routes, useLocation } from "react-router-dom";
import { AppShell } from "./components/layout/AppShell";
import { InvestigationProvider } from "./hooks/useInvestigationStore";
import { AgentIntelligencePage } from "./pages/AgentIntelligencePage";
import { CognitiveProtectionPage } from "./pages/CognitiveProtectionPage";
import { HistoryPage } from "./pages/HistoryPage";
import { InvestigationPage } from "./pages/InvestigationPage";
import { OverviewPage } from "./pages/OverviewPage";
import { SettingsPage } from "./pages/SettingsPage";
import { ThreatIntelligencePage } from "./pages/ThreatIntelligencePage";

function AnimatedRoutes() {
  const location = useLocation();
  return (
    <AnimatePresence mode="wait">
      <Routes location={location} key={location.pathname}>
        <Route path="/" element={<OverviewPage />} />
        <Route path="/investigate" element={<InvestigationPage />} />
        <Route path="/history" element={<HistoryPage />} />
        <Route path="/agent-intelligence" element={<AgentIntelligencePage />} />
        <Route path="/intelligence" element={<ThreatIntelligencePage />} />
        <Route path="/cognitive" element={<CognitiveProtectionPage />} />
        <Route path="/architecture" element={<Navigate to="/agent-intelligence" replace />} />
        <Route path="/settings" element={<SettingsPage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </AnimatePresence>
  );
}

export function App() {
  return (
    <MotionConfig reducedMotion="user">
      <InvestigationProvider>
        <BrowserRouter>
          <AppShell>
            <AnimatedRoutes />
          </AppShell>
          <Toaster
            position="bottom-right"
            toastOptions={{
              style: {
                background: "#FFFFFF",
                color: "#172033",
                border: "1px solid #E8EAF0",
                boxShadow: "0 8px 24px rgba(16, 24, 40, 0.08)",
                fontSize: "13px",
              },
            }}
          />
        </BrowserRouter>
      </InvestigationProvider>
    </MotionConfig>
  );
}

export default App;
