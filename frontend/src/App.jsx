import { Routes, Route } from "react-router-dom";
import { ReactFlowProvider } from "@xyflow/react";
import "./App.css";
import LandingPage from "./pages/LandingPage.jsx";
import Dashboard from "./pages/Dashboard.jsx";
import Workspace from "./pages/dashboard-pages/Workspace.jsx";
import Recents from "./pages/dashboard-pages/Recents.jsx";
import Archived from "./pages/dashboard-pages/Archived.jsx";
import CanvasPage from "./pages/CanvasPage.jsx";
import { useUserSync } from "./hooks/useUserSync.js";
import Activity from "./pages/dashboard-pages/Activity.jsx";

function App() {
  useUserSync();

  return (
    <div className="App">
      <Routes>
        <Route path="/" element={<LandingPage />} />
        <Route path="/dashboard" element={<Dashboard />}>
          <Route index element={<Workspace />} />
          <Route path="workspace" element={<Workspace />} />
          <Route path="recents" element={<Recents />} />
          <Route path="archived" element={<Archived />} />
          <Route path="activity" element={<Activity />} />
        </Route>
        <Route path="/dashboard/canvas/new" element={<ReactFlowProvider><CanvasPage /></ReactFlowProvider>} />
        <Route path="/dashboard/canvas/:canvasId" element={<ReactFlowProvider><CanvasPage /></ReactFlowProvider>} />
      </Routes>
    </div>
  );
}

export default App;
