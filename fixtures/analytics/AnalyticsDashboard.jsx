import SimulationNotice from "../../src/components/common/SimulationNotice.jsx";
import ActivityPatterns from "./components/ActivityPatterns.jsx";
import CustomerSegments from "./components/CustomerSegments.jsx";
import MonthlyTrend from "./components/MonthlyTrend.jsx";
import OccupancyPrediction from "./components/OccupancyPrediction.jsx";

export default function AnalyticsDashboard() {
  return (
    <section className="page-content" aria-labelledby="analytics-title">
      <header className="page-heading">
        <div>
          <h1 id="analytics-title">Analitik</h1>
          <p>Tren, prediksi keterisian, dan segmentasi pelanggan.</p>
        </div>
        <span className="page-context">Jan 2025–Okt 2026 · contoh data</span>
      </header>

      <SimulationNotice>
        Hasil di halaman ini berasal dari data simulasi dan tidak boleh digunakan sebagai laporan operasional.
      </SimulationNotice>

      <div className="analytics-top-grid">
        <MonthlyTrend />
        <ActivityPatterns />
      </div>
      <OccupancyPrediction />
      <CustomerSegments />
    </section>
  );
}
