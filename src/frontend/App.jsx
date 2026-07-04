import { BrowserRouter, Routes, Route } from "react-router-dom";
import Dashboard from "./pages/Dashboard";
import HealthCard from "./pages/HealthCard";
import AnomalyDrilldown from "./pages/AnomalyDrilldown";
import DecisionScreen from "./pages/DecisionScreen";
import ImprovementRoadmap from "./pages/ImprovementRoadmap";

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Dashboard />} />
        <Route path="/card/:id" element={<HealthCard />} />
        <Route path="/card/:id/anomalies" element={<AnomalyDrilldown />} />
        <Route path="/card/:id/decision" element={<DecisionScreen />} />
        <Route path="/card/:id/roadmap" element={<ImprovementRoadmap />} />
      </Routes>
    </BrowserRouter>
  );
}
