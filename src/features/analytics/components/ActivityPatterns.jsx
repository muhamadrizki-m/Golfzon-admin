import { busyHours, equipmentPopularity } from "../data/mockAnalyticsData.js";

function ComparisonBar({ label, value, range }) {
  return (
    <div className="comparison-row">
      <span>{label}</span>
      <div className="comparison-track" aria-hidden="true">
        <span style={{ width: `${value}%` }} />
      </div>
      <strong>{range}</strong>
    </div>
  );
}

export default function ActivityPatterns() {
  return (
    <section className="analytics-section activity-section" aria-labelledby="activity-pattern-title">
      <div>
        <h2 id="activity-pattern-title">Jam ramai</h2>
        <p>Perbandingan rata-rata hari kerja dan akhir pekan.</p>
        <div className="comparison-list">
          {busyHours.map((item) => (
            <ComparisonBar key={item.label} {...item} />
          ))}
        </div>
      </div>

      <div className="equipment-section">
        <h2>Frekuensi booking per jenis alat</h2>
        <p>Bukan jumlah stok inventaris.</p>
        <div className="comparison-list">
          {equipmentPopularity.map((item) => (
            <ComparisonBar key={item.label} label={item.label} range={item.count} value={item.width} />
          ))}
        </div>
      </div>
    </section>
  );
}
