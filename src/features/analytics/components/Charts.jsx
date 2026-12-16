import { decimal, money } from "../formatters.js";
import { useState } from "react";
import { formatNumber } from "../../operational/utils/dateAndMoney.js";

export function Gauge({ value, status }) {
  const pct = Math.max(0, Math.min(100, Number(value) || 0));
  const angle = Math.PI * (1 - pct / 100);
  const radius = 80;
  const end = { x: 100 + radius * Math.cos(angle), y: 100 - radius * Math.sin(angle) };
  const colors = { success: "#3f8a62", warning: "#d08a2c", danger: "#bb5a55" };
  return (
    <svg
      aria-label={`Keterisian ${decimal(pct, 0)}%`}
      className="algo-gauge"
      role="img"
      viewBox="0 0 200 130"
    >
      <path
        d="M20 100 A80 80 0 0 1 180 100"
        fill="none"
        stroke="#eef0f4"
        strokeLinecap="round"
        strokeWidth="18"
      />
      {pct > 0 && (
        <path
          d={`M20 100 A80 80 0 0 1 ${end.x.toFixed(2)} ${end.y.toFixed(2)}`}
          fill="none"
          stroke={colors[statusTone(status)]}
          strokeLinecap="round"
          strokeWidth="18"
        />
      )}
      <text className="algo-gauge-value" textAnchor="middle" x="100" y="96">
        {decimal(pct, 0)}%
      </text>
      <text className="algo-axis" textAnchor="middle" x="20" y="126">
        0%
      </text>
      <text className="algo-axis" textAnchor="middle" x="180" y="126">
        100%
      </text>
    </svg>
  );
}

export function statusTone(status = "") {
  const value = status.toLowerCase();
  if (value.includes("penuh") || value.includes("ramai")) return "danger";
  if (value.includes("sedang")) return "warning";
  return "success";
}

// ---------- Charts (plain SVG, no chart library) ----------

export const SERIES_COLORS = ["#4a72bd", "#3f8a62", "#a8701f", "#bb5a55", "#7a5ea8", "#737d8c"];
export const SEGMENT_COLORS = {
  "Premium Loyal": "#bb5a55",
  "Budget Occasional": "#4a72bd",
  "High-Value Occasional": "#a8701f",
};
const compact = (value) =>
  Math.abs(value) >= 1e9
    ? `${decimal(value / 1e9, 1)} M`
    : Math.abs(value) >= 1e6
      ? `${decimal(value / 1e6, 1)} jt`
      : formatNumber(Math.round(value));

export function Legend({ items }) {
  return (
    <div className="algo-legend">
      {items.map(({ label, color }) => (
        <span key={label}>
          <i style={{ background: color }} />
          {label}
        </span>
      ))}
    </div>
  );
}

// Grouped bars: categories on the x axis, one bar per series.
// Grouped bars: categories on the x axis, one bar per series, with a light
// y axis. Values are printed above the bars when there are few of them.
export function GroupedBars({
  categories,
  series,
  format = compact,
  labelFormat = compact,
  height = 220,
  label,
}) {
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

// One bubble per segment: further right = visits more often, higher = spends more
// per booking, bigger = more customers. Easier to read than one dot per customer.
export function SegmentMap({ profiles, label }) {
  const width = 520;
  const height = 300;
  const pad = { left: 64, right: 24, top: 24, bottom: 40 };
  const niceCeil = (value) => {
    const step = 10 ** Math.floor(Math.log10(value || 1));
    return Math.ceil(value / step) * step;
  };
  const maxX = Math.max(
    2,
    Math.ceil(Math.max(...profiles.map((row) => row.avg_bookings_per_customer)) * 1.3),
  );
  const maxY = niceCeil(Math.max(...profiles.map((row) => row.avg_spend_per_booking)) * 1.25);
  const maxCustomers = Math.max(1, ...profiles.map((row) => row.n_customers));
  const x = (value) => pad.left + (value / maxX) * (width - pad.left - pad.right);
  const y = (value) => pad.top + (1 - value / maxY) * (height - pad.top - pad.bottom);
  const radius = (count) => 10 + Math.sqrt(count / maxCustomers) * 30;
  const bubbles = [...profiles].sort((left, right) => right.n_customers - left.n_customers);
  return (
    <figure className="algo-chart">
      <svg aria-label={label} className="algo-svg" role="img" viewBox={`0 0 ${width} ${height}`}>
        {[0, 0.5, 1].map((share) => (
          <g key={share}>
            <line
              className="algo-grid"
              x1={pad.left}
              x2={width - pad.right}
              y1={y(maxY * share)}
              y2={y(maxY * share)}
            />
            <text className="algo-axis" textAnchor="end" x={pad.left - 8} y={y(maxY * share) + 4}>
              {compact(maxY * share)}
            </text>
          </g>
        ))}
        {Array.from({ length: maxX + 1 }, (_, value) => (
          <text className="algo-axis" key={value} textAnchor="middle" x={x(value)} y={height - 18}>
            {value}×
          </text>
        ))}
        <text className="algo-axis" textAnchor="middle" x={(pad.left + width - pad.right) / 2} y={height - 2}>
          rata-rata booking per pelanggan →
        </text>
        <text
          className="algo-axis"
          textAnchor="middle"
          transform={`translate(14 ${(pad.top + height - pad.bottom) / 2}) rotate(-90)`}
        >
          belanja per booking →
        </text>
        {bubbles.map((row) => {
          const cx = x(row.avg_bookings_per_customer);
          const cy = y(row.avg_spend_per_booking);
          const r = radius(row.n_customers);
          const color = SEGMENT_COLORS[row.segment_name] || "#737d8c";
          const labelLeft = cx > width * 0.7;
          return (
            <g key={row.segment_name}>
              <title>{`${row.segment_name}: ${formatNumber(row.n_customers)} pelanggan, ${decimal(row.avg_bookings_per_customer)} booking/pelanggan, ${money(row.avg_spend_per_booking)}/booking`}</title>
              <circle cx={cx} cy={cy} fill={color} fillOpacity="0.22" r={r} stroke={color} strokeWidth="2" />
              <circle cx={cx} cy={cy} fill={color} r="3.5" />
              <text
                className="algo-bubble-label"
                textAnchor={labelLeft ? "end" : "start"}
                x={labelLeft ? cx - r - 6 : cx + r + 6}
                y={cy - 2}
              >
                {row.segment_name}
              </text>
              <text
                className="algo-bubble-sub"
                textAnchor={labelLeft ? "end" : "start"}
                x={labelLeft ? cx - r - 6 : cx + r + 6}
                y={cy + 13}
              >
                {formatNumber(row.n_customers)} pelanggan
              </text>
            </g>
          );
        })}
      </svg>
      <figcaption className="algo-caption">
        Makin ke kanan = makin sering datang · makin ke atas = belanja per booking makin besar · gelembung
        makin besar = pelanggan makin banyak.
      </figcaption>
    </figure>
  );
}

export function Donut({ rows }) {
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
          <path
            d={arc.path}
            fill={SEGMENT_COLORS[arc.segment_name] || "#737d8c"}
            key={arc.segment_name}
            stroke="#fff"
            strokeWidth="2"
          >
            <title>{`${arc.segment_name}: ${decimal(arc.share, 1)}%`}</title>
          </path>
        ))}
        <text className="algo-donut-total" textAnchor="middle" x="100" y="98">
          {formatNumber(total)}
        </text>
        <text className="algo-axis" textAnchor="middle" x="100" y="116">
          pelanggan
        </text>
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

// Smooth curve through the points (Catmull-Rom converted to cubic Béziers).
function smoothPath(coords) {
  if (coords.length < 2) return "";
  // Keep control points inside the data's own range so the curve never dips below 0.
  const ys = coords.map(([, y]) => y);
  const clampY = (value) => Math.min(Math.max(value, Math.min(...ys)), Math.max(...ys));
  let path = `M${coords[0][0]},${coords[0][1]}`;
  for (let index = 0; index < coords.length - 1; index += 1) {
    const [x0, y0] = coords[index - 1] || coords[index];
    const [x1, y1] = coords[index];
    const [x2, y2] = coords[index + 1];
    const [x3, y3] = coords[index + 2] || coords[index + 1];
    path += ` C${x1 + (x2 - x0) / 6},${clampY(y1 + (y2 - y0) / 6)} ${x2 - (x3 - x1) / 6},${clampY(y2 - (y3 - y1) / 6)} ${x2},${y2}`;
  }
  return path;
}

export function AreaChart({ points, label, format = formatNumber, unit }) {
  const [active, setActive] = useState(null);
  const width = 640;
  const height = 250;
  const pad = { left: 46, right: 16, top: 30, bottom: 28 };
  // Small counts get a 0–4 scale so the five axis labels stay whole numbers.
  const peak = Math.max(0, ...points.map((point) => point.value));
  const max = peak <= 4 ? 4 : peak * 1.1;
  const step = (width - pad.left - pad.right) / Math.max(1, points.length - 1);
  const x = (index) => pad.left + index * step;
  const y = (value) => pad.top + (1 - value / max) * (height - pad.top - pad.bottom);
  const coords = points.map((point, index) => [x(index), y(point.value)]);
  const line = smoothPath(coords);
  const area = `${line} L${x(points.length - 1)},${height - pad.bottom} L${x(0)},${height - pad.bottom} Z`;
  const ticks = [0, 0.25, 0.5, 0.75, 1].map((share) => max * share);
  const every = Math.ceil(points.length / 9);
  const shown = active ?? null;

  return (
    <figure className="area-chart">
      <svg
        aria-label={label}
        onMouseLeave={() => setActive(null)}
        role="img"
        viewBox={`0 0 ${width} ${height}`}
      >
        <defs>
          <linearGradient id="area-fill" x1="0" x2="0" y1="0" y2="1">
            <stop offset="0%" stopColor="#2fbf71" stopOpacity="0.28" />
            <stop offset="100%" stopColor="#2fbf71" stopOpacity="0.02" />
          </linearGradient>
        </defs>
        {ticks.map((tick) => (
          <g key={tick}>
            <line className="area-grid" x1={pad.left} x2={width - pad.right} y1={y(tick)} y2={y(tick)} />
            <text className="area-axis" textAnchor="end" x={pad.left - 8} y={y(tick) + 4}>
              {compact(tick)}
            </text>
          </g>
        ))}
        {points.map(
          (point, index) =>
            index % every === 0 && (
              <text className="area-axis" key={point.label} textAnchor="middle" x={x(index)} y={height - 8}>
                {point.label}
              </text>
            ),
        )}
        <path d={area} fill="url(#area-fill)" />
        <path d={line} fill="none" stroke="#2fbf71" strokeLinecap="round" strokeWidth="2.5" />
        {shown !== null && (
          <g className="area-focus">
            <line
              strokeDasharray="4 4"
              x1={x(shown)}
              x2={x(shown)}
              y1={y(points[shown].value)}
              y2={height - pad.bottom}
            />
            <circle cx={x(shown)} cy={y(points[shown].value)} r="5" />
            <g
              transform={`translate(${Math.min(Math.max(x(shown), pad.left + 50), width - pad.right - 50)}, ${Math.max(y(points[shown].value) - 16, 14)})`}
            >
              <rect height="24" rx="6" width="100" x="-50" y="-18" />
              <text textAnchor="middle" y="-2">
                {format(points[shown].value)}
                {unit ? ` ${unit}` : ""}
              </text>
            </g>
          </g>
        )}
        {points.map((point, index) => (
          <rect
            fill="transparent"
            height={height - pad.top - pad.bottom}
            key={point.label}
            onFocus={() => setActive(index)}
            onMouseEnter={() => setActive(index)}
            width={step || width}
            x={x(index) - step / 2}
            y={pad.top}
          >
            <title>{`${point.label}: ${format(point.value)}${unit ? ` ${unit}` : ""}`}</title>
          </rect>
        ))}
      </svg>
    </figure>
  );
}
