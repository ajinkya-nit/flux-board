import { Routes, Route } from "react-router-dom";
import { ReactFlowProvider } from "@xyflow/react";
import "./App.css";
import LandingPage from "./pages/LandingPage.jsx";
import Dashboard from "./pages/Dashboard.jsx";
import Workspace from "./pages/dashboard-pages/Workspace.jsx";
import CanvasPage from "./pages/CanvasPage.jsx";
import { useUserSync } from "./hooks/useUserSync.js";
import Activity from "./pages/dashboard-pages/Activity.jsx";
import Requests from "./pages/dashboard-pages/Requests.jsx";

import TemplatesPage from "./pages/TemplatesPage.jsx";

function App() {
  useUserSync();

  return (
    <div className="App">
      <Routes>
        <Route path="/templates" element={<TemplatesPage />} />
        <Route path="/" element={<LandingPage />} />
        <Route path="/dashboard" element={<Dashboard />}>
          <Route index element={<Workspace />} />
          <Route path="workspace" element={<Workspace />} />
          <Route path="activity" element={<Activity />} />
          <Route path="requests" element={<Requests />} />
        </Route>
        <Route path="/dashboard/canvas/new" element={<ReactFlowProvider><CanvasPage /></ReactFlowProvider>} />
        <Route path="/dashboard/canvas/:canvasId" element={<ReactFlowProvider><CanvasPage /></ReactFlowProvider>} />
      </Routes>
    </div>
  );
}

export default App;
