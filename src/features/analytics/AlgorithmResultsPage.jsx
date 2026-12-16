import { PredictionTab } from "./pages/Prediction.jsx";
import { SegmentsTab } from "./pages/Segments.jsx";
import { SummaryTab } from "./pages/Summary.jsx";
import { EvaluationTab } from "./pages/Evaluation.jsx";
import DataState from "../../components/common/DataState.jsx";
import { useAnalyst } from "./data/analystApi.js";

// Analitik reads live database bookings only. The Analyst API still accepts
// source=dataset (historical CSV), but the panel no longer offers it.
const SOURCE = "live";

// Shared frame for every Analitik sub page: header and the two lookups
// (/options, /model-results) the pages build on.
function AnalystPage({ id, title, description, needsResults = false, hideHeader = false, children }) {
  // Evaluasi Model (IT) only needs the model results; the analytics pages only need options.
  const options = useAnalyst("/options", needsResults ? null : {});
  const results = useAnalyst("/model-results", needsResults ? {} : null);
  const data = needsResults ? results.data : options.data;
  const state = needsResults ? results : options;

  return (
    <section aria-labelledby={id} className="page-content list-page algo-page">
      {/* hideHeader keeps the title for screen readers only. */}
      <header className={hideHeader ? "visually-hidden" : "list-page-header"}>
        <div>
          <h1 id={id}>{title}</h1>
          {description && <p className="algo-page-description">{description}</p>}
        </div>
      </header>

      <DataState error={state.error} loading={state.loading && !data} onRetry={state.reload} />

      {data && (
        <div className="algo-body">
          {children({ options: options.data, modelResults: results.data, source: SOURCE })}
        </div>
      )}
    </section>
  );
}

export function AnalyticsSummaryPage() {
  return (
    <AnalystPage hideHeader id="analytics-summary-title" title="Ringkasan">
      {({ options, source }) => <SummaryTab options={options} source={source} />}
    </AnalystPage>
  );
}

export function PredictionPage() {
  return (
    <AnalystPage hideHeader id="analytics-prediction-title" title="Prediksi Keterisian">
      {({ options }) => <PredictionTab options={options} />}
    </AnalystPage>
  );
}

export function SegmentsPage() {
  return (
    <AnalystPage hideHeader id="analytics-segments-title" title="Segmentasi Pelanggan">
      {({ options, source }) => <SegmentsTab options={options} source={source} />}
    </AnalystPage>
  );
}

export function EvaluationPage() {
  return (
    <AnalystPage
      description="Hasil validasi model saat pelatihan dan perbandingan dengan algoritma lain."
      id="analytics-evaluation-title"
      needsResults
      title="Evaluasi Model"
    >
      {({ modelResults }) => <EvaluationTab modelResults={modelResults} />}
    </AnalystPage>
  );
}
