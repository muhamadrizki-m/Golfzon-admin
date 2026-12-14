import { customerSegments } from "../data/mockAnalyticsData.js";

export default function CustomerSegments() {
  return (
    <section className="analytics-section segments-section" aria-labelledby="segments-title">
      <div className="section-heading">
        <div>
          <h2 id="segments-title">Segmentasi pelanggan</h2>
          <p>Contoh profil hasil K-Means.</p>
        </div>
        <span className="section-meta">customer_segments.csv</span>
      </div>

      <div className="segment-list">
        {customerSegments.map((segment) => (
          <div className="segment-row" key={segment.name}>
            <span>{segment.name}</span>
            <div className="comparison-track" aria-hidden="true">
              <span style={{ width: `${segment.width}%` }} />
            </div>
            <strong>{segment.count}*</strong>
          </div>
        ))}
      </div>
      <p className="chart-footnote">* Jumlah adalah contoh visual, bukan hasil evaluasi final.</p>
    </section>
  );
}
