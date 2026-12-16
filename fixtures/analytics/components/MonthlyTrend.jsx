import { monthlyTrend } from "../data/mockAnalyticsData.js";

export default function MonthlyTrend() {
  return (
    <section className="analytics-section trend-section" aria-labelledby="monthly-trend-title">
      <div className="section-heading">
        <div>
          <h2 id="monthly-trend-title">Tren booking per bulan</h2>
          <p>Perbandingan contoh data historis.</p>
        </div>
        <span className="section-meta">Mar–Okt</span>
      </div>

      <div
        className="monthly-chart"
        role="img"
        aria-label="Grafik batang tren booking bulanan dari Maret sampai Oktober, data simulasi"
      >
        {monthlyTrend.map((item, index) => (
          <div className="month-bar-column" key={item.month}>
            <span className="month-bar-value">{item.bookings}</span>
            <div
              className={`month-bar ${index === monthlyTrend.length - 1 ? "month-bar-current" : ""}`}
              style={{ height: `${item.bookings}%` }}
            />
            <span className="month-bar-label">{item.month}</span>
          </div>
        ))}
      </div>
      <p className="chart-footnote">Nilai pada grafik adalah simulasi, bukan laporan operasional.</p>
    </section>
  );
}
