import { occupancyExample } from "../data/mockAnalyticsData.js";

export default function OccupancyPrediction() {
  const fill = Math.min(
    100,
    (occupancyExample.predictedUnits / occupancyExample.masterCapacityExample) * 100,
  );

  return (
    <section className="occupancy-section" aria-labelledby="occupancy-title">
      <div className="occupancy-main">
        <div className="section-heading">
          <div>
            <h2 id="occupancy-title">Prediksi keterisian</h2>
            <p>Contoh hasil model untuk parameter ilustrasi.</p>
          </div>
          <span className="section-meta">Simulasi</span>
        </div>
        <p className="prediction-parameters">
          {occupancyExample.facilityType} <span>·</span> {occupancyExample.dayType} <span>·</span>{" "}
          {occupancyExample.time} WIB
        </p>
        <p className="prediction-value">
          {occupancyExample.predictedUnits} <span>unit terpakai</span>
        </p>
        <div
          className="prediction-track"
          role="img"
          aria-label={`Contoh prediksi ${occupancyExample.predictedUnits} dari kapasitas master ilustratif ${occupancyExample.masterCapacityExample} unit`}
        >
          <span style={{ width: `${fill}%` }} />
        </div>
        <p className="chart-footnote">
          Pembanding kapasitas master ilustratif: {occupancyExample.masterCapacityExample} unit.
        </p>
      </div>
      <aside className="capacity-note">
        <h3>Catatan kapasitas</h3>
        <p>
          Kapasitas master bukan stok perangkat. Contoh ini belum memperhitungkan maintenance dan tidak
          menunjukkan unit siap pakai.
        </p>
      </aside>
    </section>
  );
}
