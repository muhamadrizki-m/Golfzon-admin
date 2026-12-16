import { useMemo, useState } from "react";
import DataState from "../../components/common/DataState.jsx";
import MetricCard from "../../components/common/MetricCard.jsx";
import { formatMoney, formatNumber, getJakartaToday, shiftIsoDate } from "../operational/utils/dateAndMoney.js";
import { useAnalyst } from "./data/analystApi.js";


const FEATURE_LABELS = {
  outlet_id: "Outlet",
  equipment_type: "Jenis alat",
  day_type: "Hari kerja / akhir pekan",
  slot_hour: "Jam main",
  day_of_week: "Hari dalam minggu",
  play_month: "Bulan main",
  hour_sin: "Jam (siklus sin)",
  hour_cos: "Jam (siklus cos)",
  dow_sin: "Hari (siklus sin)",
  dow_cos: "Hari (siklus cos)",
  total_bookings: "Total booking",
  total_duration: "Total durasi",
  total_spend: "Total belanja",
  avg_duration: "Rata-rata durasi",
  avg_spend_per_booking: "Rata-rata belanja per booking",
  equipment_diversity: "Ragam alat",
};

const decimal = (value, digits = 2) =>
  value === null || value === undefined || Number.isNaN(Number(value))
    ? "–"
    : Number(value).toLocaleString("id-ID", { maximumFractionDigits: digits, minimumFractionDigits: digits });
const money = (value) => (value === null || value === undefined ? "–" : formatMoney(Math.round(value)));
// Large rupiah amounts as "Rp 14,4 miliar" (as in the Streamlit dashboard).
const moneyShort = (value) => {
  if (value === null || value === undefined) return "–";
  if (Math.abs(value) >= 1e9) return `Rp ${decimal(value / 1e9, 1)} miliar`;
  if (Math.abs(value) >= 1e6) return `Rp ${decimal(value / 1e6, 1)} juta`;
  return money(value);
};
// "GradientBoosting" -> "Gradient Boosting" so long model names can wrap.
const modelName = (name = "") => name.replace(/([a-z])([A-Z])/g, "$1 $2");
const hourLabel = (hour) => `${String(hour).padStart(2, "0")}:00`;
const formatDayName = (isoDate) =>
  new Date(`${isoDate}T00:00:00+07:00`).toLocaleDateString("id-ID", { weekday: "long", day: "numeric", month: "long", timeZone: "Asia/Jakarta" });

function Gauge({ value, status }) {
  const pct = Math.max(0, Math.min(100, Number(value) || 0));
  const angle = Math.PI * (1 - pct / 100);
  const radius = 80;
  const end = { x: 100 + radius * Math.cos(angle), y: 100 - radius * Math.sin(angle) };
  const colors = { success: "#3f8a62", warning: "#d08a2c", danger: "#bb5a55" };
  return (
    <svg aria-label={`Keterisian ${decimal(pct, 0)}%`} className="algo-gauge" role="img" viewBox="0 0 200 130">
      <path d="M20 100 A80 80 0 0 1 180 100" fill="none" stroke="#eef0f4" strokeLinecap="round" strokeWidth="18" />
      {pct > 0 && (
        <path d={`M20 100 A80 80 0 0 1 ${end.x.toFixed(2)} ${end.y.toFixed(2)}`} fill="none" stroke={colors[statusTone(status)]} strokeLinecap="round" strokeWidth="18" />
      )}
      <text className="algo-gauge-value" textAnchor="middle" x="100" y="96">{decimal(pct, 0)}%</text>
      <text className="algo-axis" textAnchor="middle" x="20" y="126">0%</text>
      <text className="algo-axis" textAnchor="middle" x="180" y="126">100%</text>
    </svg>
  );
}

function statusTone(status = "") {
  const value = status.toLowerCase();
  if (value.includes("penuh") || value.includes("ramai")) return "danger";
  if (value.includes("sedang")) return "warning";
  return "success";
}

function Section({ id, title, meta, children }) {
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

function EmptyNote({ children }) {
  return <p className="algo-empty">{children}</p>;
}

function SimpleTable({ columns, rows, highlight }) {
  return (
    <div className="table-scroll">
      <table className="data-table list-table algo-table">
        <thead>
          <tr>{columns.map((column) => <th className={column.numeric ? "is-numeric" : undefined} key={column.key} scope="col">{column.label}</th>)}</tr>
        </thead>
        <tbody>
          {rows.map((row, index) => (
            <tr className={highlight?.(row) ? "is-highlighted" : undefined} key={index}>
              {columns.map((column) => (
                <td className={column.numeric ? "is-numeric" : undefined} key={column.key}>
                  {column.render ? column.render(row[column.key], row) : row[column.key] ?? "–"}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function FeatureList({ features }) {
  return (
    <ul className="algo-features">
      {features.map((feature) => (
        <li key={feature}>
          <span>{FEATURE_LABELS[feature] || feature}</span>
          <code>{feature}</code>
        </li>
      ))}
    </ul>
  );
}

// ---------- Prediksi keterisian (regression) ----------

function PredictionTab({ options, modelResults }) {
  const outlets = useMemo(() => {
    const byId = new Map();
    for (const row of options.capacity || []) {
      if ((options.prediction_outlet_ids || []).includes(row.outlet_id)) byId.set(row.outlet_id, row.outlet_name);
    }
    return [...byId].map(([id, name]) => ({ id, name }));
  }, [options]);

  const today = getJakartaToday();
  const [outletId, setOutletId] = useState(outlets[0]?.id || "");
  const equipment = useMemo(
    () => [...new Set((options.capacity || []).filter((row) => row.outlet_id === outletId).map((row) => row.equipment_type))],
    [options, outletId],
  );
  const [equipmentType, setEquipmentType] = useState(equipment[0] || "");
  const [playDate, setPlayDate] = useState(today);
  const hours = options.prediction_hours || [];
  const [startHour, setStartHour] = useState(hours.includes(18) ? 18 : hours[0]);

  const currentEquipment = equipment.includes(equipmentType) ? equipmentType : equipment[0];
  const params = outletId && currentEquipment && playDate && startHour !== undefined
    ? { outlet_id: outletId, equipment_type: currentEquipment, play_date: playDate, start_hour: startHour }
    : null;
  const { data, error, loading, reload } = useAnalyst("/predictions", params);
  const regression = modelResults?.regression;

  if (!outlets.length) return <EmptyNote>Belum ada outlet yang didukung model prediksi.</EmptyNote>;

  return (
    <>
      <div className="algo-filters">
        <label className="filter-field">
          <span className="filter-label">Outlet</span>
          <select onChange={(event) => setOutletId(event.target.value)} value={outletId}>
            {outlets.map((outlet) => <option key={outlet.id} value={outlet.id}>{outlet.name}</option>)}
          </select>
        </label>
        <label className="filter-field">
          <span className="filter-label">Jenis alat</span>
          <select onChange={(event) => setEquipmentType(event.target.value)} value={currentEquipment}>
            {equipment.map((item) => <option key={item} value={item}>{item}</option>)}
          </select>
        </label>
        <label className="filter-field">
          <span className="filter-label">Tanggal main</span>
          <input max={shiftIsoDate(today, 365)} onChange={(event) => setPlayDate(event.target.value)} type="date" value={playDate} />
        </label>
        <label className="filter-field">
          <span className="filter-label">Jam main</span>
          <select onChange={(event) => setStartHour(Number(event.target.value))} value={startHour}>
            {hours.map((hour) => <option key={hour} value={hour}>{hourLabel(hour)} WIB</option>)}
          </select>
        </label>
      </div>

      <DataState error={error} loading={loading && !data} onRetry={reload} />

      {data && (
        <>
          <div className="algo-hero">
            <article className="algo-hero-card">
              <p className="algo-hero-context">
                Perkiraan untuk {currentEquipment}, {formatDayName(playDate)} pukul {hourLabel(data.slot.start_hour)}
              </p>
              <p className="algo-hero-value">
                {Math.round(data.slot.predicted_units)} dari {data.capacity} unit terpakai
              </p>
              <p className="algo-hero-sub">Tingkat keterisian sekitar {decimal(data.slot.occupancy_pct, 0)}%</p>
              <span className={`algo-pill tone-${statusTone(data.slot.status)}`}>{data.slot.status}</span>
              {data.slot.estimated_revenue_rp !== null && (
                <p className="algo-hero-sub">
                  Estimasi pendapatan slot ini: <strong>{money(data.slot.estimated_revenue_rp)}</strong>
                </p>
              )}
            </article>
            <article className="algo-hero-card algo-gauge-card">
              <Gauge status={data.slot.status} value={data.slot.occupancy_pct} />
            </article>
          </div>
          <p className="algo-note">
            Prediksi adalah perkiraan berbasis pola historis, bukan angka pasti.
            {data.scheduled_units > 0 && ` Saat ini ${data.scheduled_units} unit sudah terjadwal pada jam tersebut.`}
          </p>

          <Section id="algo-hourly-title" meta={`${formatDayName(playDate)}, ${hourLabel(hours[0])}–${hourLabel(hours[hours.length - 1])} · warna = status keterisian`} title="Perkiraan sepanjang hari">
            {data.day.estimated_revenue_rp !== null && (
              <div className="algo-day-revenue">
                <span>Estimasi pendapatan sehari</span>
                <strong>{money(data.day.estimated_revenue_rp)}</strong>
                <small>{`${hours.length} slot × tarif median ${money(data.median_hourly_rate_rp)}/jam`}</small>
              </div>
            )}
            <div aria-label="Grafik prediksi keterisian per jam" className="algo-hourly" role="img">
              {data.day.hourly.map((row) => (
                <div className={`algo-hour${row.start_hour === data.slot.start_hour ? " is-selected" : ""}`} key={row.start_hour} title={`${hourLabel(row.start_hour)}: ${decimal(row.predicted_units, 1)} unit (${decimal(row.occupancy_pct, 0)}%) · ${row.status}`}>
                  <span className="algo-hour-value">{decimal(row.predicted_units, 1)}</span>
                  <span className="algo-hour-track">
                    <span className={`algo-hour-bar tone-${statusTone(row.status)}`} style={{ height: `${Math.max(2, Math.min(100, row.occupancy_pct))}%` }} />
                  </span>
                  <span className="algo-hour-label">{String(row.start_hour).padStart(2, "0")}</span>
                </div>
              ))}
            </div>
            <Legend items={[
              { label: "Sepi", color: "var(--tone-success)" },
              { label: "Sedang", color: "var(--tone-warning)" },
              { label: "Ramai / penuh", color: "var(--tone-danger)" },
              { label: "Jam yang dipilih", color: "#1c2434" },
            ]} />
            <details className="algo-details">
              <summary>Lihat tabel per jam</summary>
            <SimpleTable
              columns={[
                { key: "start_hour", label: "Jam", render: (value) => `${hourLabel(value)} WIB` },
                { key: "predicted_units", label: "Prediksi unit", numeric: true, render: (value) => decimal(value, 2) },
                { key: "occupancy_pct", label: "Keterisian", numeric: true, render: (value) => `${decimal(value, 1)}%` },
                { key: "status", label: "Status", render: (value) => <span className={`algo-pill tone-${statusTone(value)}`}>{value}</span> },
                ...(data.median_hourly_rate_rp ? [{ key: "estimated_revenue_rp", label: "Estimasi pendapatan", numeric: true, render: money }] : []),
              ]}
              highlight={(row) => row.start_hour === data.slot.start_hour}
              rows={data.day.hourly}
            />
            </details>
          </Section>
        </>
      )}

      {regression && (
        <Section id="algo-regression-title" meta={regression.algorithm} title="Tentang model prediksi">
          <p className="algo-text">
            Model regresi <strong>{regression.algorithm}</strong> memperkirakan jumlah unit yang terpakai per jam berdasarkan {regression.features.length} fitur di bawah.
            Keterisian = prediksi unit ÷ kapasitas unit di master. Hasil validasi ada di tab Evaluasi model.
          </p>
          <FeatureList features={regression.features} />
        </Section>
      )}
    </>
  );
}

// ---------- Charts (plain SVG, no chart library) ----------

const SERIES_COLORS = ["#4a72bd", "#3f8a62", "#a8701f", "#bb5a55", "#7a5ea8", "#737d8c"];
const SEGMENT_COLORS = { "Premium Loyal": "#bb5a55", "Budget Occasional": "#4a72bd", "High-Value Occasional": "#a8701f" };
const DAY_LABELS = { weekday: "Hari kerja", weekend: "Akhir pekan" };
const compact = (value) =>
  Math.abs(value) >= 1e9 ? `${decimal(value / 1e9, 1)} M` : Math.abs(value) >= 1e6 ? `${decimal(value / 1e6, 1)} jt` : formatNumber(Math.round(value));

function Legend({ items }) {
  return (
    <div className="algo-legend">
      {items.map(({ label, color }) => (
        <span key={label}><i style={{ background: color }} />{label}</span>
      ))}
    </div>
  );
}

// Grouped bars: categories on the x axis, one bar per series.
// Grouped bars: categories on the x axis, one bar per series, with a light
// y axis. Values are printed above the bars when there are few of them.
function GroupedBars({ categories, series, format = compact, labelFormat = compact, height = 220, label }) {
  const max = Math.max(1, ...series.flatMap((item) => item.values));
  const showValues = categories.length * series.length <= 12;
  const ticks = [1, 0.5, 0];
  return (
    <figure className="algo-chart">
      <div className="algo-bars-frame" style={{ height }}>
        <div aria-hidden="true" className="algo-bars-axis">
          {ticks.map((share) => (
            <span key={share} style={{ bottom: `${share * 100}%` }}>
              <em>{format(max * share)}</em>
            </span>
          ))}
        </div>
        <div aria-label={label} className="algo-bars" role="img">
          {categories.map((category, index) => (
            <div className="algo-bar-group" key={category}>
              <div className="algo-bar-stack">
                {series.map((item) => (
                  <span
                    className="algo-bar"
                    key={item.label}
                    style={{ background: item.color, height: `${(item.values[index] / max) * 100}%` }}
                    title={`${category} · ${item.label}: ${format(item.values[index])}`}
                  >
                    {showValues && <b>{labelFormat(item.values[index])}</b>}
                  </span>
                ))}
              </div>
              <span className="algo-bar-label">{category}</span>
            </div>
          ))}
        </div>
      </div>
      {series.length > 1 && <Legend items={series} />}
    </figure>
  );
}

function LineChart({ points, series, label }) {
  const width = 440;
  const height = 230;
  const pad = { left: 44, right: 12, top: 10, bottom: 26 };
  const max = Math.max(1, ...series.flatMap((item) => item.values));
  const x = (index) => pad.left + (index / Math.max(1, points.length - 1)) * (width - pad.left - pad.right);
  const y = (value) => pad.top + (1 - value / max) * (height - pad.top - pad.bottom);
  const ticks = [0, 0.5, 1].map((share) => Math.round(max * share));
  const every = Math.ceil(points.length / 6);
  return (
    <figure className="algo-chart">
      <svg aria-label={label} className="algo-svg" role="img" viewBox={`0 0 ${width} ${height}`}>
        {ticks.map((tick) => (
          <g key={tick}>
            <line className="algo-grid" x1={pad.left} x2={width - pad.right} y1={y(tick)} y2={y(tick)} />
            <text className="algo-axis" textAnchor="end" x={pad.left - 6} y={y(tick) + 4}>{formatNumber(tick)}</text>
          </g>
        ))}
        {points.map((point, index) => index % every === 0 && (
          <text className="algo-axis" key={point} textAnchor="middle" x={x(index)} y={height - 6}>{point}</text>
        ))}
        {series.map((item) => (
          <polyline
            fill="none"
            key={item.label}
            points={item.values.map((value, index) => `${x(index)},${y(value)}`).join(" ")}
            stroke={item.color}
            strokeWidth="2"
          >
            <title>{item.label}</title>
          </polyline>
        ))}
      </svg>
      <Legend items={series} />
    </figure>
  );
}

function ScatterChart({ points, label }) {
  const width = 460;
  const height = 280;
  const pad = { left: 56, right: 12, top: 10, bottom: 30 };
  // Hide the top 2% spend outliers so the chart stays readable (as in Streamlit).
  const spends = points.map((point) => point.avg_spend_per_booking).sort((a, b) => a - b);
  const spendCap = spends[Math.floor(spends.length * 0.98)] || 1;
  const shown = points.filter((point) => point.avg_spend_per_booking <= spendCap);
  const maxBookings = Math.max(1, ...shown.map((point) => point.total_bookings));
  const x = (value) => pad.left + (value / maxBookings) * (width - pad.left - pad.right);
  const y = (value) => pad.top + (1 - value / spendCap) * (height - pad.top - pad.bottom);
  const segments = [...new Set(shown.map((point) => point.segment_name))];
  return (
    <figure className="algo-chart">
      <svg aria-label={label} className="algo-svg" role="img" viewBox={`0 0 ${width} ${height}`}>
        {[0, 0.5, 1].map((share) => (
          <g key={share}>
            <line className="algo-grid" x1={pad.left} x2={width - pad.right} y1={y(spendCap * share)} y2={y(spendCap * share)} />
            <text className="algo-axis" textAnchor="end" x={pad.left - 6} y={y(spendCap * share) + 4}>{compact(spendCap * share)}</text>
          </g>
        ))}
        {[0, 0.5, 1].map((share) => (
          <text className="algo-axis" key={share} textAnchor="middle" x={x(maxBookings * share)} y={height - 8}>{Math.round(maxBookings * share)}</text>
        ))}
        {shown.map((point, index) => (
          <circle
            cx={x(point.total_bookings)}
            cy={y(point.avg_spend_per_booking)}
            fill={SEGMENT_COLORS[point.segment_name] || "#737d8c"}
            key={index}
            opacity="0.45"
            r="2.6"
          />
        ))}
      </svg>
      <figcaption className="algo-caption">Sumbu X: jumlah booking per pelanggan · Sumbu Y: rata-rata belanja per booking. Setiap titik satu pelanggan.</figcaption>
      <Legend items={segments.map((name) => ({ label: name, color: SEGMENT_COLORS[name] || "#737d8c" }))} />
    </figure>
  );
}

function byDayType(rows, keyField, valueField) {
  const keys = [...new Set(rows.map((row) => row[keyField]))];
  const days = [...new Set(rows.map((row) => row.day_type))];
  return {
    categories: keys,
    series: days.map((day, index) => ({
      label: DAY_LABELS[day] || day,
      color: SERIES_COLORS[index],
      values: keys.map((key) => rows.find((row) => row[keyField] === key && row.day_type === day)?.[valueField] || 0),
    })),
  };
}

// ---------- Segmentasi pelanggan (clustering) ----------

const SEGMENT_ADVICE = {
  "Premium Loyal": "Pertahankan dengan program loyalitas dan prioritas booking.",
  "Budget Occasional": "Jalankan kampanye re-engagement dan promo jam sepi.",
  "High-Value Occasional": "Tawarkan paket premium atau bundling fasilitas agar lebih sering datang.",
};

const PROFILE_COLUMNS = [
  { key: "segment_name", label: "Segmen", render: (value) => <strong>{value}</strong> },
  { key: "cluster_kmeans", label: "Cluster", numeric: true },
  { key: "n_customers", label: "Pelanggan", numeric: true, render: (value) => formatNumber(value) },
  { key: "total_bookings", label: "Total booking", numeric: true, render: (value) => formatNumber(value) },
  { key: "avg_bookings_per_customer", label: "Booking / pelanggan", numeric: true, render: (value) => decimal(value) },
  { key: "avg_spend_per_booking", label: "Belanja / booking", numeric: true, render: money },
  { key: "total_spend", label: "Total belanja", numeric: true, render: money },
  { key: "top_equipment", label: "Alat favorit" },
];

function Donut({ rows }) {
  const total = rows.reduce((sum, row) => sum + row.n_customers, 0) || 1;
  let start = -Math.PI / 2;
  const arcs = rows.map((row) => {
    const sweep = (row.n_customers / total) * Math.PI * 2;
    const end = start + sweep;
    const point = (angle, r) => `${100 + r * Math.cos(angle)} ${100 + r * Math.sin(angle)}`;
    const large = sweep > Math.PI ? 1 : 0;
    const path = `M${point(start, 90)} A90 90 0 ${large} 1 ${point(end, 90)} L${point(end, 55)} A55 55 0 ${large} 0 ${point(start, 55)} Z`;
    start = end;
    return { ...row, path, share: (row.n_customers / total) * 100 };
  });
  return (
    <figure className="algo-chart algo-donut">
      <svg aria-label="Porsi pelanggan per segmen" className="algo-svg" role="img" viewBox="0 0 200 200">
        {arcs.map((arc) => (
          <path d={arc.path} fill={SEGMENT_COLORS[arc.segment_name] || "#737d8c"} key={arc.segment_name} stroke="#fff" strokeWidth="2">
            <title>{`${arc.segment_name}: ${decimal(arc.share, 1)}%`}</title>
          </path>
        ))}
        <text className="algo-donut-total" textAnchor="middle" x="100" y="98">{formatNumber(total)}</text>
        <text className="algo-axis" textAnchor="middle" x="100" y="116">pelanggan</text>
      </svg>
      <div className="algo-legend algo-legend--column">
        {arcs.map((arc) => (
          <span key={arc.segment_name}>
            <i style={{ background: SEGMENT_COLORS[arc.segment_name] || "#737d8c" }} />
            {arc.segment_name} <b>{decimal(arc.share, 1)}%</b>
          </span>
        ))}
      </div>
    </figure>
  );
}

function SegmentCards({ profiles }) {
  const total = profiles.reduce((sum, row) => sum + row.n_customers, 0) || 1;
  return (
    <div className="algo-segment-cards">
      {profiles.map((profile) => (
        <article className="algo-segment-card" key={profile.cluster_kmeans} style={{ borderTopColor: SEGMENT_COLORS[profile.segment_name] }}>
          <span className="algo-segment-cluster">Cluster {profile.cluster_kmeans}</span>
          <h3>{profile.segment_name}</h3>
          <p className="algo-segment-share">
            {decimal((profile.n_customers / total) * 100, 1)}% <span>pelanggan</span>
          </p>
          <dl>
            <div><dt>Pelanggan</dt><dd>{formatNumber(profile.n_customers)}</dd></div>
            <div><dt>Booking / pelanggan</dt><dd>{decimal(profile.avg_bookings_per_customer)}</dd></div>
            <div><dt>Belanja / booking</dt><dd>{money(profile.avg_spend_per_booking)}</dd></div>
            <div><dt>Alat favorit</dt><dd>{profile.top_equipment}</dd></div>
          </dl>
          {SEGMENT_ADVICE[profile.segment_name] && <p className="algo-advice">{SEGMENT_ADVICE[profile.segment_name]}</p>}
        </article>
      ))}
    </div>
  );
}

function SegmentsTab({ options, modelResults, source }) {
  const outlets = useMemo(() => [...new Map((options.capacity || []).map((row) => [row.outlet_id, row.outlet_name]))], [options]);
  const [outletId, setOutletId] = useState("");
  const { data, error, loading, reload } = useAnalyst("/segments", { outlet_id: outletId, source });
  const clustering = modelResults?.clustering;

  const mix = useMemo(() => {
    if (!data?.equipment_mix.length) return null;
    const segments = [...new Set(data.equipment_mix.map((row) => row.segment_name))];
    const equipment = [...new Set(data.equipment_mix.map((row) => row.equipment_type))];
    return {
      categories: segments,
      series: equipment.map((name, index) => ({
        label: name,
        color: SERIES_COLORS[index % SERIES_COLORS.length],
        values: segments.map((segment) => data.equipment_mix.find((row) => row.segment_name === segment && row.equipment_type === name)?.share_pct || 0),
      })),
    };
  }, [data]);

  return (
    <>
      <div className="algo-filters">
        <label className="filter-field">
          <span className="filter-label">Outlet</span>
          <select onChange={(event) => setOutletId(event.target.value)} value={outletId}>
            <option value="">Semua outlet</option>
            {outlets.map(([id, name]) => <option key={id} value={id}>{name}</option>)}
          </select>
        </label>
      </div>

      <DataState error={error} loading={loading && !data} onRetry={reload} />
      {loading && data && <p className="data-state" role="status">Memperbarui…</p>}

      {data && (
        <>
          <div className="metric-grid summary-grid algo-metrics">
            <MetricCard icon="calendar" label="Total pelanggan" note="pernah booking lunas" size="large" value={formatNumber(data.total_customers)} />
            <MetricCard icon="today" label="Jumlah segmen" note="kelompok pelanggan" size="large" value={formatNumber(data.total_segments)} />
            <MetricCard icon="cash" label="Pelanggan setia" note="segmen Premium Loyal" size="large" value={formatNumber(data.loyal_customers)} />
            <MetricCard icon="wallet" label="Rata-rata belanja" note="per booking" size="large" value={money(data.avg_spend_per_booking)} />
          </div>

          {data.profiles.length ? (
            <>
              <div className="algo-split algo-split--narrow-left">
                <Section id="algo-share-title" title="Porsi pelanggan per segmen">
                  <Donut rows={data.profiles} />
                </Section>
                <Section id="algo-scatter-title" meta={`${formatNumber(data.behavior_points.length)} pelanggan`} title="Peta pelanggan">
                  <ScatterChart label="Peta pelanggan per segmen" points={data.behavior_points} />
                </Section>
              </div>
              <Section id="algo-segment-profile-title" meta="Hasil K-Medoids pada booking lunas" title="Profil tiap segmen & rekomendasi tindakan">
                <SegmentCards profiles={data.profiles} />
                <SimpleTable columns={PROFILE_COLUMNS} rows={data.profiles} />
              </Section>
              {mix && (
                <Section id="algo-mix-title" meta="Porsi booking (%)" title="Alat favorit per segmen">
                  <GroupedBars categories={mix.categories} format={(value) => `${decimal(value, 0)}%`} labelFormat={(value) => `${decimal(value, 0)}%`} label="Porsi alat per segmen" series={mix.series} />
                </Section>
              )}
            </>
          ) : (
            <Section id="algo-segment-empty-title" title="Segmen pelanggan">
              <EmptyNote>Belum ada booking yang lunas di database, jadi belum ada pelanggan yang bisa dikelompokkan.</EmptyNote>
            </Section>
          )}
        </>
      )}

      {clustering && (
        <Section id="algo-clustering-title" meta={`${clustering.algorithm} + ${clustering.scaler}`} title="Tentang model segmentasi">
          <div className="algo-facts">
            <div><span>Algoritma</span><strong>{clustering.algorithm}</strong></div>
            <div><span>Jumlah cluster (k)</span><strong>{clustering.optimal_k}</strong></div>
            <div><span>Silhouette score</span><strong>{decimal(clustering.silhouette, 3)}</strong></div>
            <div><span>Porsi segmen minimum</span><strong>{decimal(clustering.min_segment_share * 100, 0)}%</strong></div>
            <div><span>Normalisasi</span><strong>{clustering.scaler}</strong></div>
            <div><span>Diekspor</span><strong>{new Date(clustering.exported_at).toLocaleString("id-ID", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Jakarta" })}</strong></div>
          </div>
          <p className="algo-text">
            Pelanggan dikelompokkan dari {clustering.features.length} fitur perilaku booking. Silhouette mendekati 1 berarti cluster terpisah dengan jelas.
            Pemetaan cluster: {Object.entries(clustering.cluster_to_segment).map(([id, name]) => `${id} = ${name}`).join(", ")}.
          </p>
          <FeatureList features={clustering.features} />
        </Section>
      )}
    </>
  );
}

// ---------- Ringkasan operasional ----------

const REPORT_PERIODS = [
  { value: "all", label: "Semua periode" },
  { value: "day", label: "Harian" },
  { value: "month", label: "Bulanan" },
  { value: "year", label: "Tahunan" },
];

function lastDayOfMonth(month) {
  const [year, monthNumber] = month.split("-").map(Number);
  return `${month}-${String(new Date(Date.UTC(year, monthNumber, 0)).getUTCDate()).padStart(2, "0")}`;
}

// Turns the report period picker into the date_from/date_to the API expects.
function reportRange(period, day, month, year) {
  if (period === "day" && day) return { date_from: day, date_to: day };
  if (period === "month" && month) return { date_from: `${month}-01`, date_to: lastDayOfMonth(month) };
  if (period === "year" && year) return { date_from: `${year}-01-01`, date_to: `${year}-12-31` };
  return {};
}

function SummaryTab({ options, source }) {
  // Daily/monthly/yearly reports open on today (WIB); the year list covers the data and this year.
  const today = new Date().toLocaleDateString("sv-SE", { timeZone: "Asia/Jakarta" });
  const thisYear = Number(today.slice(0, 4));
  const firstYear = Math.min(Number((options.period?.date_from || today).slice(0, 4)), thisYear);
  const lastYear = Math.max(Number((options.period?.date_to || today).slice(0, 4)), thisYear);
  const years = Array.from({ length: lastYear - firstYear + 1 }, (_, index) => String(lastYear - index));
  const [reportPeriod, setReportPeriod] = useState("all");
  const [reportDay, setReportDay] = useState(today);
  const [reportMonth, setReportMonth] = useState(today.slice(0, 7));
  const [reportYear, setReportYear] = useState(String(thisYear));
  const outlets = useMemo(() => [...new Map((options.capacity || []).map((row) => [row.outlet_id, row.outlet_name]))], [options]);
  const [outletId, setOutletId] = useState("");
  const equipmentOptions = useMemo(
    () => [...new Set((options.capacity || []).filter((row) => !outletId || row.outlet_id === outletId).map((row) => row.equipment_type))],
    [options, outletId],
  );
  const [equipmentType, setEquipmentType] = useState("");
  const currentEquipment = equipmentOptions.includes(equipmentType) ? equipmentType : "";
  const { data, error, loading, reload } = useAnalyst("/summary", {
    outlet_id: outletId,
    equipment_type: currentEquipment,
    source,
    ...reportRange(reportPeriod, reportDay, reportMonth, reportYear),
  });
  const hasData = data && data.completed_bookings > 0;

  const charts = useMemo(() => {
    if (!hasData) return null;
    const allMonths = [...new Set(data.monthly_bookings.map((row) => row.month))].sort();
    const monthTotal = (month) => data.monthly_bookings.filter((row) => row.month === month).reduce((sum, row) => sum + row.total_bookings, 0);
    const sortedTotals = allMonths.map(monthTotal).sort((a, b) => a - b);
    const median = sortedTotals[Math.floor(sortedTotals.length / 2)] || 0;
    // A last month far below the median is an incomplete month; leave it out.
    const months = [...allMonths];
    while (months.length > 1 && monthTotal(months[months.length - 1]) < median * 0.5) months.pop();
    const droppedMonths = allMonths.length - months.length;
    const outletNames = [...new Set(data.monthly_bookings.map((row) => row.outlet_name))];
    const days = Math.round((new Date(data.date_to) - new Date(data.date_from)) / 86400000) + 1;
    return {
      days,
      revenue: byDayType(data.revenue_by_equipment, "equipment_type", "revenue_rp"),
      busy: byDayType(data.busy_hours.map((row) => ({ ...row, hour: String(row.start_hour).padStart(2, "0") })), "hour", "total_bookings"),
      droppedMonths,
      trend: {
        points: months,
        series: outletNames.map((name, index) => ({
          label: name,
          color: SERIES_COLORS[index % SERIES_COLORS.length],
          values: months.map((month) => data.monthly_bookings.find((row) => row.month === month && row.outlet_name === name)?.total_bookings || 0),
        })),
      },
    };
  }, [data, hasData]);

  return (
    <>
      <div className="algo-filters">
        <label className="filter-field">
          <span className="filter-label">Outlet</span>
          <select onChange={(event) => setOutletId(event.target.value)} value={outletId}>
            <option value="">Semua outlet</option>
            {outlets.map(([id, name]) => <option key={id} value={id}>{name}</option>)}
          </select>
        </label>
        <label className="filter-field">
          <span className="filter-label">Jenis alat</span>
          <select onChange={(event) => setEquipmentType(event.target.value)} value={currentEquipment}>
            <option value="">Semua alat</option>
            {equipmentOptions.map((name) => <option key={name} value={name}>{name}</option>)}
          </select>
        </label>
        <label className="filter-field">
          <span className="filter-label">Laporan</span>
          <select onChange={(event) => setReportPeriod(event.target.value)} value={reportPeriod}>
            {REPORT_PERIODS.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}
          </select>
        </label>
        {reportPeriod === "day" && (
          <label className="filter-field">
            <span className="filter-label">Tanggal</span>
            <input onChange={(event) => setReportDay(event.target.value)} required type="date" value={reportDay} />
          </label>
        )}
        {reportPeriod === "month" && (
          <label className="filter-field">
            <span className="filter-label">Bulan</span>
            <input onChange={(event) => setReportMonth(event.target.value)} required type="month" value={reportMonth} />
          </label>
        )}
        {reportPeriod === "year" && (
          <label className="filter-field">
            <span className="filter-label">Tahun</span>
            <select onChange={(event) => setReportYear(event.target.value)} value={reportYear}>
              {years.map((item) => <option key={item} value={item}>{item}</option>)}
            </select>
          </label>
        )}
      </div>

      <DataState error={error} loading={loading && !data} onRetry={reload} />
      {loading && data && <p className="data-state" role="status">Memperbarui…</p>}

      {data && (
        <>
          <div className="metric-grid summary-grid algo-metrics">
            <MetricCard icon="calendar" label="Total booking" note="booking lunas" size="large" value={formatNumber(data.completed_bookings)} />
            <MetricCard
              icon="check"
              label="Sudah selesai"
              note={data.completed_bookings
                ? `${decimal((100 * (data.finished_bookings ?? data.completed_bookings)) / data.completed_bookings, 1)}% · ${formatNumber(data.completed_bookings - (data.finished_bookings ?? data.completed_bookings))} belum dimainkan`
                : "booking completed"}
              size="large"
              value={formatNumber(data.finished_bookings ?? data.completed_bookings)}
            />
            <MetricCard icon="wallet" label="Total pendapatan" note="dari booking lunas" size="large" value={moneyShort(data.recorded_revenue_rp)} />
            <MetricCard icon="today" label="Booking per hari" note={charts ? `dari ${formatNumber(charts.days)} hari` : "–"} size="large" value={charts ? decimal(data.completed_bookings / charts.days, 0) : "0"} />
            <MetricCard icon="cash" label="Alat terpopuler" note={data.top_equipment ? `${formatNumber(data.top_equipment.total_bookings)} booking` : undefined} size="large" value={<span className="algo-metric-text">{data.top_equipment?.equipment_type || "–"}</span>} />
          </div>

          {!hasData ? (
            <Section id="algo-summary-empty-title" meta={`${data.date_from} s.d. ${data.date_to}`} title="Rincian">
              <EmptyNote>Belum ada booking yang lunas di database pada periode ini.</EmptyNote>
            </Section>
          ) : (
            <>
              <div className="algo-split">
                <Section id="algo-revenue-title" meta="Rupiah" title="Pendapatan per jenis alat">
                  <GroupedBars categories={charts.revenue.categories} format={moneyShort} label="Pendapatan per jenis alat" series={charts.revenue.series} />
                </Section>
                <Section id="algo-trend-title" meta={charts.droppedMonths ? "Jumlah booking · bulan terakhir belum lengkap tidak ditampilkan" : "Jumlah booking"} title="Tren booking per bulan">
                  {charts.trend.points.length > 1
                    ? <LineChart label="Tren booking per bulan" points={charts.trend.points} series={charts.trend.series} />
                    : <EmptyNote>Tren per bulan butuh periode lebih dari satu bulan penuh. Pilih laporan Tahunan atau Semua periode.</EmptyNote>}
                </Section>
              </div>
              <Section id="algo-busy-title" meta="Jumlah booking per jam mulai" title="Jam paling ramai">
                <GroupedBars categories={charts.busy.categories} format={formatNumber} height={240} label="Jam paling ramai" series={charts.busy.series} />
              </Section>
              <p className="algo-text algo-muted">Menghitung booking yang sudah lunas (sudah dibayar maupun sudah dimainkan), periode {data.date_from} s.d. {data.date_to}.</p>
            </>
          )}
        </>
      )}
    </>
  );
}

// ---------- Evaluasi model ----------

function EvaluationTab({ modelResults }) {
  const regression = modelResults.regression;
  const best = regression.comparison[0];
  const maxRmse = Math.max(...regression.comparison.map((row) => row.cv_rmse));

  return (
    <>
      <div className="metric-grid summary-grid algo-metrics">
        <MetricCard icon="calendar" label="Model terpilih" note={regression.algorithm} size="large" value={<span className="algo-metric-text">{modelName(regression.selected_model)}</span>} />
        <MetricCard icon="timer" label="MAE (unit)" note="Rata-rata selisih prediksi" size="large" value={decimal(best.cv_mae, 3)} />
        <MetricCard icon="today" label="RMSE (unit)" note="Lebih kecil lebih baik" size="large" value={decimal(best.cv_rmse, 3)} />
        <MetricCard icon="cash" label="R²" note="Lebih besar lebih baik" size="large" value={decimal(best.cv_r2, 3)} />
      </div>

      <Section id="algo-comparison-title" meta={regression.validation} title="Perbandingan model regresi">
        <SimpleTable
          columns={[
            { key: "model", label: "Model", render: (value) => <strong>{modelName(value)}{value === regression.selected_model && <span className="algo-pill tone-success algo-pill--inline">Dipakai</span>}</strong> },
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
            { key: "best_params", label: "Parameter terbaik", render: (value) => <code className="algo-code">{value === "{}" ? "default" : value}</code> },
          ]}
          highlight={(row) => row.model === regression.selected_model}
          rows={regression.comparison}
        />
        <p className="algo-text algo-muted">
          Metrik berasal dari cross-validation saat pelatihan dan diurutkan dari RMSE terkecil. Nilai ini bukan jaminan ketepatan untuk setiap prediksi.
        </p>
      </Section>
    </>
  );
}

// Analitik reads live database bookings only. The Analyst API still accepts
// source=dataset (historical CSV), but the panel no longer offers it.
const SOURCE = "live";

// Shared frame for every Analitik sub page: header and the two lookups
// (/options, /model-results) the pages build on.
function AnalystPage({ id, title, description, needsResults = false, children }) {
  const options = useAnalyst("/options");
  const results = useAnalyst("/model-results");

  return (
    <section aria-labelledby={id} className="page-content list-page algo-page">
      <header className="list-page-header">
        <div>
          <h1 id={id}>{title}</h1>
          <p className="algo-page-description">{description}</p>
        </div>
      </header>

      <DataState error={options.error} loading={options.loading && !options.data} onRetry={options.reload} />
      {needsResults && !results.data && (
        <DataState error={results.error} loading={results.loading} onRetry={results.reload} />
      )}

      {options.data && (!needsResults || results.data) && (
        <div className="algo-body">
          {children({ options: options.data, modelResults: results.data, source: SOURCE })}
          {!needsResults && results.error && (
            <EmptyNote>Informasi model belum bisa dimuat ({results.error.message}). Data di atas tetap tampil.</EmptyNote>
          )}
        </div>
      )}
    </section>
  );
}

export function AnalyticsSummaryPage() {
  return (
    <AnalystPage description="Gambaran umum performa booking: pendapatan, tren, dan jam ramai." id="analytics-summary-title" title="Ringkasan">
      {({ options, source }) => <SummaryTab options={options} source={source} />}
    </AnalystPage>
  );
}

export function PredictionPage() {
  return (
    <AnalystPage description="Perkiraan jumlah unit yang terpakai per jam dari model regresi." id="analytics-prediction-title" title="Prediksi Keterisian">
      {({ options, modelResults }) => <PredictionTab modelResults={modelResults} options={options} />}
    </AnalystPage>
  );
}

export function SegmentsPage() {
  return (
    <AnalystPage description="Pelanggan dikelompokkan dengan K-Medoids berdasarkan pola booking dan belanja, lengkap dengan rekomendasi tindakan." id="analytics-segments-title" title="Segmentasi Pelanggan">
      {({ options, modelResults, source }) => <SegmentsTab modelResults={modelResults} options={options} source={source} />}
    </AnalystPage>
  );
}

export function EvaluationPage() {
  return (
    <AnalystPage description="Hasil validasi model saat pelatihan dan perbandingan dengan algoritma lain." id="analytics-evaluation-title" needsResults title="Evaluasi Model">
      {({ modelResults }) => <EvaluationTab modelResults={modelResults} />}
    </AnalystPage>
  );
}
