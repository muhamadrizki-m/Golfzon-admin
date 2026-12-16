import { decimal, modelName } from "../formatters.js";
import { Section, SimpleTable } from "../components/ReportElements.jsx";
import MetricCard from "../../../components/common/MetricCard.jsx";

// ---------- Evaluasi model ----------

export function EvaluationTab({ modelResults }) {
  const regression = modelResults.regression;
  const best = regression.comparison[0];
  const maxRmse = Math.max(...regression.comparison.map((row) => row.cv_rmse));

  return (
    <>
      <div className="metric-grid summary-grid algo-metrics">
        <MetricCard
          icon="calendar"
          label="Model terpilih"
          note={regression.algorithm}
          size="large"
          value={<span className="algo-metric-text">{modelName(regression.selected_model)}</span>}
        />
        <MetricCard
          icon="timer"
          label="MAE (unit)"
          note="Rata-rata selisih prediksi"
          size="large"
          value={decimal(best.cv_mae, 3)}
        />
        <MetricCard
          icon="today"
          label="RMSE (unit)"
          note="Lebih kecil lebih baik"
          size="large"
          value={decimal(best.cv_rmse, 3)}
        />
        <MetricCard
          icon="cash"
          label="R²"
          note="Lebih besar lebih baik"
          size="large"
          value={decimal(best.cv_r2, 3)}
        />
      </div>

      <Section id="algo-comparison-title" meta={regression.validation} title="Perbandingan model regresi">
        <SimpleTable
          columns={[
            {
              key: "model",
              label: "Model",
              render: (value) => (
                <strong>
                  {modelName(value)}
                  {value === regression.selected_model && (
                    <span className="algo-pill tone-success algo-pill--inline">Dipakai</span>
                  )}
                </strong>
              ),
            },
            { key: "cv_mae", label: "MAE", numeric: true, render: (value) => decimal(value, 3) },
            {
              key: "cv_rmse",
              label: "RMSE",
              numeric: true,
              render: (value) => (
                <span className="algo-inline-bar">
                  <span style={{ width: `${(value / maxRmse) * 100}%` }} />
                  {decimal(value, 3)}
                </span>
              ),
            },
            { key: "cv_r2", label: "R²", numeric: true, render: (value) => decimal(value, 3) },
            {
              key: "best_params",
              label: "Parameter terbaik",
              render: (value) => <code className="algo-code">{value === "{}" ? "default" : value}</code>,
            },
          ]}
          highlight={(row) => row.model === regression.selected_model}
          rows={regression.comparison}
        />
        <p className="algo-text algo-muted">
          Metrik berasal dari cross-validation saat pelatihan dan diurutkan dari RMSE terkecil. Nilai ini
          bukan jaminan ketepatan untuk setiap prediksi.
        </p>
      </Section>
    </>
  );
}
