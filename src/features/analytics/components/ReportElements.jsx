import { decimal } from "../formatters.js";

export function Section({ id, title, meta, children }) {
  return (
    <section aria-labelledby={id} className="list-section list-section--card algo-section">
      <div className="list-section-heading">
        <h2 id={id}>{title}</h2>
        {meta && <span>{meta}</span>}
      </div>
      {children}
    </section>
  );
}

export function EmptyNote({ children }) {
  return <p className="algo-empty">{children}</p>;
}

export function SimpleTable({ columns, rows, highlight }) {
  return (
    <div className="table-scroll">
      <table className="data-table list-table algo-table">
        <thead>
          <tr>
            {columns.map((column) => (
              <th className={column.numeric ? "is-numeric" : undefined} key={column.key} scope="col">
                {column.label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, index) => (
            <tr className={highlight?.(row) ? "is-highlighted" : undefined} key={index}>
              {columns.map((column) => (
                <td className={column.numeric ? "is-numeric" : undefined} key={column.key}>
                  {column.render ? column.render(row[column.key], row) : (row[column.key] ?? "–")}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

const KPI_ICONS = {
  wallet: (
    <path d="M4 7.5A2.5 2.5 0 0 1 6.5 5H18v3M4 7.5V17a2 2 0 0 0 2 2h13a1 1 0 0 0 1-1v-9a1 1 0 0 0-1-1H6.5A2.5 2.5 0 0 1 4 7.5Zm12 6h.01" />
  ),
  calendar: (
    <path d="M7 3v3m10-3v3M4 9h16M5 5h14a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1Z" />
  ),
  check: <path d="m8.5 12.5 2.5 2.5 5-5.5M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18Z" />,
};

export function KpiCard({ tone, icon, label, value, change, compareLabel, caption, progress }) {
  const hasChange = typeof change === "number" && Number.isFinite(change);
  const changeText = hasChange ? `${change >= 0 ? "+" : "−"}${decimal(Math.abs(change), 1)}%` : null;
  return (
    <article className="kpi-card">
      <header className="kpi-head">
        <span aria-hidden="true" className={`kpi-icon kpi-icon--${tone}`}>
          <svg
            fill="none"
            stroke="currentColor"
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth="1.8"
            viewBox="0 0 24 24"
          >
            {KPI_ICONS[icon]}
          </svg>
        </span>
        <span className="kpi-label">{label}</span>
      </header>
      <div className="kpi-main">
        <strong className="kpi-value">{value}</strong>
        {hasChange && <span className={`kpi-badge ${change >= 0 ? "is-up" : "is-down"}`}>{changeText}</span>}
      </div>
      {typeof progress === "number" && (
        <span aria-hidden="true" className="kpi-progress">
          <i style={{ width: `${Math.min(100, Math.max(0, progress))}%` }} />
        </span>
      )}
      <p className="kpi-caption">
        {hasChange
          ? `${change >= 0 ? "Naik" : "Turun"} ${decimal(Math.abs(change), 1)}% dibanding ${compareLabel}`
          : caption}
      </p>
    </article>
  );
}

export function RankList({ rows, format, emptyText }) {
  if (!rows.length) return <EmptyNote>{emptyText}</EmptyNote>;
  const max = Math.max(1, ...rows.map((row) => row.value));
  const total = rows.reduce((sum, row) => sum + row.value, 0) || 1;
  return (
    <ol className="rank-list">
      {rows.map((row) => (
        <li key={row.label}>
          <div className="rank-row">
            <span className="rank-name">{row.label}</span>
            <span className="rank-value">
              {format(row.value)}
              <em>{decimal((100 * row.value) / total, 0)}%</em>
            </span>
          </div>
          <span aria-hidden="true" className="rank-bar">
            <i style={{ width: `${(row.value / max) * 100}%` }} />
          </span>
        </li>
      ))}
    </ol>
  );
}

export function InsightRow({ label, value, note }) {
  return (
    <li className="insight-row">
      <span className="insight-label">{label}</span>
      <span className="insight-value">
        {value}
        {note && <em>{note}</em>}
      </span>
    </li>
  );
}
