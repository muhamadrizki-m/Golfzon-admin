import { decimal, money } from "../formatters.js";
import { Section, EmptyNote, SimpleTable } from "../components/ReportElements.jsx";
import { SERIES_COLORS, SEGMENT_COLORS, GroupedBars, SegmentMap, Donut } from "../components/Charts.jsx";
import { useMemo, useState } from "react";
import DataState from "../../../components/common/DataState.jsx";
import MetricCard from "../../../components/common/MetricCard.jsx";
import { formatNumber, getJakartaToday } from "../../operational/utils/dateAndMoney.js";
import { useAnalyst } from "../data/analystApi.js";

// ---------- Segmentasi pelanggan (clustering) ----------

const SEGMENT_ADVICE = {
  "Premium Loyal": "Pertahankan dengan program loyalitas dan prioritas booking.",
  "Budget Occasional": "Jalankan kampanye re-engagement dan promo jam sepi.",
  "High-Value Occasional": "Tawarkan paket premium atau bundling fasilitas agar lebih sering datang.",
};

const PROFILE_COLUMNS = [
  {
    key: "segment_name",
    label: "Segmen",
    render: (value) => (
      <span className="algo-segment-name">
        <i aria-hidden="true" style={{ background: SEGMENT_COLORS[value] }} />
        <strong>{value}</strong>
      </span>
    ),
  },
  { key: "n_customers", label: "Pelanggan", numeric: true, render: (value) => formatNumber(value) },
  { key: "total_bookings", label: "Total booking", numeric: true, render: (value) => formatNumber(value) },
  {
    key: "avg_bookings_per_customer",
    label: "Booking / pelanggan",
    numeric: true,
    render: (value) => decimal(value),
  },
  { key: "avg_spend_per_booking", label: "Belanja / booking", numeric: true, render: money },
  { key: "total_spend", label: "Total belanja", numeric: true, render: money },
  { key: "top_equipment", label: "Alat favorit" },
];

function SegmentCards({ profiles }) {
  const total = profiles.reduce((sum, row) => sum + row.n_customers, 0) || 1;
  return (
    <div className="algo-segment-cards">
      {profiles.map((profile) => (
        <article
          className="algo-segment-card"
          key={profile.segment_name}
          style={{ "--segment-color": SEGMENT_COLORS[profile.segment_name] || "#4a72bd" }}
        >
          <h3>
            <i aria-hidden="true" />
            {profile.segment_name}
          </h3>
          <p className="algo-segment-share">
            {decimal((profile.n_customers / total) * 100, 1)}% <span>dari pelanggan</span>
          </p>
          <div aria-hidden="true" className="algo-segment-bar">
            <span style={{ width: `${Math.max((profile.n_customers / total) * 100, 1.5)}%` }} />
          </div>
          <dl>
            <div>
              <dt>Pelanggan</dt>
              <dd>{formatNumber(profile.n_customers)}</dd>
            </div>
            <div>
              <dt>Booking / pelanggan</dt>
              <dd>{decimal(profile.avg_bookings_per_customer)}</dd>
            </div>
            <div>
              <dt>Belanja / booking</dt>
              <dd>{money(profile.avg_spend_per_booking)}</dd>
            </div>
            <div>
              <dt>Alat favorit</dt>
              <dd>{profile.top_equipment}</dd>
            </div>
          </dl>
          {SEGMENT_ADVICE[profile.segment_name] && (
            <p className="algo-advice">{SEGMENT_ADVICE[profile.segment_name]}</p>
          )}
        </article>
      ))}
    </div>
  );
}

const SEGMENT_WINDOWS = [
  { value: 6, label: "6 bulan terakhir" },
  { value: 12, label: "1 tahun terakhir" },
];

// Rolling window ending today (WIB): the last `months` months, inclusive of today.
function rollingWindow(months) {
  const today = getJakartaToday();
  const [year, month, day] = today.split("-").map(Number);
  const start = new Date(Date.UTC(year, month - 1 - months, day + 1));
  return { date_from: start.toISOString().slice(0, 10), date_to: today };
}

const formatDay = (iso) =>
  new Date(`${iso}T00:00:00`).toLocaleDateString("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });

export function SegmentsTab({ options, source }) {
  const outlets = useMemo(
    () => [...new Map((options.capacity || []).map((row) => [row.outlet_id, row.outlet_name]))],
    [options],
  );
  const [outletId, setOutletId] = useState("");
  const [windowMonths, setWindowMonths] = useState(12);
  const range = rollingWindow(windowMonths);
  const { data, error, loading, reload } = useAnalyst("/segments", { outlet_id: outletId, source, ...range });

  const mix = useMemo(() => {
    if (!data?.equipment_mix.length) return null;
    const segments = [...new Set(data.equipment_mix.map((row) => row.segment_name))];
    const equipment = [...new Set(data.equipment_mix.map((row) => row.equipment_type))];
    return {
      categories: segments,
      series: equipment.map((name, index) => ({
        label: name,
        color: SERIES_COLORS[index % SERIES_COLORS.length],
        values: segments.map(
          (segment) =>
            data.equipment_mix.find((row) => row.segment_name === segment && row.equipment_type === name)
              ?.share_pct || 0,
        ),
      })),
    };
  }, [data]);

  return (
    <>
      <div className="report-toolbar">
        <div aria-label="Periode segmentasi" className="segmented" role="group">
          {SEGMENT_WINDOWS.map((item) => (
            <button
              aria-pressed={windowMonths === item.value}
              key={item.value}
              onClick={() => setWindowMonths(item.value)}
              type="button"
            >
              {item.label}
            </button>
          ))}
        </div>
        <select
          aria-label="Outlet"
          className="report-input"
          onChange={(event) => setOutletId(event.target.value)}
          value={outletId}
        >
          <option value="">Semua outlet</option>
          {outlets.map(([id, name]) => (
            <option key={id} value={id}>
              {name}
            </option>
          ))}
        </select>
      </div>

      <p className="report-period">
        Periode{" "}
        <strong>
          {formatDay(range.date_from)} – {formatDay(range.date_to)}
        </strong>{" "}
        · pelanggan dengan booking selesai yang dibayar pada periode ini
        {loading && data && <span role="status"> · memperbarui…</span>}
      </p>

      <DataState error={error} loading={loading && !data} onRetry={reload} />

      {data && (
        <>
          <div className="metric-grid summary-grid algo-metrics">
            <MetricCard
              icon="calendar"
              label="Total pelanggan"
              note="pernah booking lunas"
              size="large"
              value={formatNumber(data.total_customers)}
            />
            <MetricCard
              icon="today"
              label="Jumlah segmen"
              note="kelompok pelanggan"
              size="large"
              value={formatNumber(data.total_segments)}
            />
            <MetricCard
              icon="cash"
              label="Pelanggan setia"
              note="segmen Premium Loyal"
              size="large"
              value={formatNumber(data.loyal_customers)}
            />
            <MetricCard
              icon="wallet"
              label="Rata-rata belanja"
              note="per booking"
              size="large"
              value={money(data.avg_spend_per_booking)}
            />
          </div>

          {data.profiles.length ? (
            <>
              <div className="algo-split algo-split--narrow-left">
                <Section id="algo-share-title" title="Porsi pelanggan per segmen">
                  <Donut rows={data.profiles} />
                </Section>
                <Section
                  id="algo-scatter-title"
                  meta="Seberapa sering datang vs. seberapa besar belanja"
                  title="Peta segmen"
                >
                  <SegmentMap label="Peta segmen pelanggan" profiles={data.profiles} />
                </Section>
              </div>
              <Section
                id="algo-segment-profile-title"
                meta="Dari booking lunas pada periode ini"
                title="Profil tiap segmen & rekomendasi tindakan"
              >
                <SegmentCards profiles={data.profiles} />
              </Section>
              <Section id="algo-segment-table-title" meta="Angka lengkap per segmen" title="Rincian segmen">
                <SimpleTable columns={PROFILE_COLUMNS} rows={data.profiles} />
              </Section>
              {mix && (
                <Section id="algo-mix-title" meta="Porsi booking (%)" title="Alat favorit per segmen">
                  <GroupedBars
                    categories={mix.categories}
                    format={(value) => `${decimal(value, 0)}%`}
                    labelFormat={(value) => `${decimal(value, 0)}%`}
                    label="Porsi alat per segmen"
                    series={mix.series}
                  />
                </Section>
              )}
            </>
          ) : (
            <Section id="algo-segment-empty-title" title="Segmen pelanggan">
              <EmptyNote>
                Belum ada booking yang lunas pada periode ini, jadi belum ada pelanggan yang bisa
                dikelompokkan. Coba pilih 1 tahun terakhir.
              </EmptyNote>
            </Section>
          )}
        </>
      )}
    </>
  );
}
