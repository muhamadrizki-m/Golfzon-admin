import { useState } from "react";
import AdminLayout from "./components/layout/AdminLayout.jsx";
import AnalyticsDashboard from "./features/analytics/AnalyticsDashboard.jsx";
import OperationalDashboard from "./features/operational/OperationalDashboard.jsx";

export default function App() {
  const [activePage, setActivePage] = useState("operasional");

  return (
    <AdminLayout activePage={activePage} onNavigate={setActivePage}>
      {activePage === "operasional" ? (
        <OperationalDashboard />
      ) : (
        <AnalyticsDashboard />
      )}
    </AdminLayout>
  );
}
