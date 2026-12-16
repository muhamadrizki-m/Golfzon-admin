const ICONS = {
  calendar: (
    <>
      <rect height="15" rx="2.5" width="17" x="3.5" y="5.5" />
      <path d="M3.5 10h17M8 3.5v4M16 3.5v4" />
    </>
  ),
  today: (
    <>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M12 7.5V12l3 2" />
    </>
  ),
  wallet: (
    <>
      <path d="M4 7.5A2.5 2.5 0 0 1 6.5 5H17v3" />
      <rect height="12" rx="2.5" width="17" x="3.5" y="7.5" />
      <path d="M15.5 13.5h2" />
    </>
  ),
  cash: (
    <>
      <rect height="11" rx="2" width="18" x="3" y="6.5" />
      <circle cx="12" cy="12" r="2.5" />
      <path d="M6.5 9.5v5M17.5 9.5v5" />
    </>
  ),
  timer: (
    <>
      <circle cx="12" cy="13" r="7.5" />
      <path d="M12 9.5V13l2.5 1.5M9.5 3.5h5" />
    </>
  ),
  chat: (
    <>
      <path d="M4.5 6.5a2 2 0 0 1 2-2h11a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H10l-4 3.5v-3.5h0a1.5 1.5 0 0 1-1.5-1.5z" />
      <path d="M8.5 9.5h7M8.5 12.5h4.5" />
    </>
  ),
  progress: (
    <>
      <path d="M20 12a8 8 0 1 1-2.34-5.66" />
      <path d="M20 4.5V9h-4.5" />
    </>
  ),
  check: (
    <>
      <circle cx="12" cy="12" r="8.5" />
      <path d="m8.5 12.2 2.4 2.4 4.8-4.9" />
    </>
  ),
  inbox: (
    <>
      <path d="M4 13.5 6.2 6a1.5 1.5 0 0 1 1.4-1h8.8a1.5 1.5 0 0 1 1.4 1L20 13.5V18a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 18z" />
      <path d="M4 13.5h4.5l1.5 2h4l1.5-2H20" />
    </>
  ),
};

function TrendArrow({ up }) {
  return (
    <svg aria-hidden="true" fill="none" viewBox="0 0 24 24">
      <path
        d={up ? "M12 19V5m0 0-5.5 5.5M12 5l5.5 5.5" : "M12 5v14m0 0-5.5-5.5M12 19l5.5-5.5"}
        stroke="currentColor"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="2.6"
      />
    </svg>
  );
}

/*
  trend: percentage change against the previous period (number) or null.
  higherIsBetter: false when a rise is bad news (e.g. unpaid amount), so the
  colour follows the meaning rather than the direction.
*/
export default function MetricCard({
  label,
  value,
  note,
  size,
  unit,
  prefix,
  icon,
  trend,
  trendLabel,
  higherIsBetter = true,
}) {
  const hasTrend = typeof trend === "number" && Number.isFinite(trend);
  const up = hasTrend && trend >= 0;
  const good = hasTrend && (trend === 0 || up === higherIsBetter);
  const trendText = hasTrend
    ? `${Math.abs(trend).toLocaleString("id-ID", { maximumFractionDigits: 1 })}%`
    : "";

  return (
    <article
      className={`metric-card${size === "large" ? " metric-card--large" : ""}${icon ? " metric-card--icon" : ""}`}
    >
      {icon && (
        <span aria-hidden="true" className="metric-icon">
          <svg
            fill="none"
            stroke="currentColor"
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth="1.8"
            viewBox="0 0 24 24"
          >
            {ICONS[icon]}
          </svg>
        </span>
      )}
      <div className="metric-body">
        <span className="metric-label">{label}</span>
        <div className="metric-line">
          <strong className="metric-value">
            {prefix && <span className="metric-prefix">{prefix}</span>}
            {value}
            {unit && <span className="metric-unit">{unit}</span>}
          </strong>
          {hasTrend && (
            <span className={`metric-trend ${good ? "is-good" : "is-bad"}`} title={trendLabel}>
              <TrendArrow up={up} />
              {trendText}
              {trendLabel && (
                <span className="visually-hidden">
                  {" "}
                  {up ? "naik" : "turun"} {trendLabel}
                </span>
              )}
            </span>
          )}
        </div>
        {note && <span className="metric-note">{note}</span>}
      </div>
    </article>
  );
}
