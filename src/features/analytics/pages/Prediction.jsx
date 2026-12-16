import { decimal, money, hourLabel, formatDayName } from "../formatters.js";
import { Section, EmptyNote, SimpleTable } from "../components/ReportElements.jsx";
import { Gauge, statusTone, Legend } from "../components/Charts.jsx";
import { useMemo, useState } from "react";
import DataState from "../../../components/common/DataState.jsx";
import { getJakartaToday, shiftIsoDate } from "../../operational/utils/dateAndMoney.js";
import { useAnalyst } from "../data/analystApi.js";

// ---------- Prediksi keterisian (regression) ----------

export function PredictionTab({ options }) {
  const outlets = useMemo(() => {
    const byId = new Map();
    for (const row of options.capacity || []) {
      if ((options.prediction_outlet_ids || []).includes(row.outlet_id))
        byId.set(row.outlet_id, row.outlet_name);
    }
    return [...byId].map(([id, name]) => ({ id, name }));
  }, [options]);

  const today = getJakartaToday();
  const [outletId, setOutletId] = useState(outlets[0]?.id || "");
  const equipment = useMemo(
    () => [
      ...new Set(
        (options.capacity || []).filter((row) => row.outlet_id === outletId).map((row) => row.equipment_type),
      ),
    ],
    [options, outletId],
  );
  const [equipmentType, setEquipmentType] = useState(equipment[0] || "");
  const [playDate, setPlayDate] = useState(today);
  const hours = options.prediction_hours || [];
  const [startHour, setStartHour] = useState(hours.includes(18) ? 18 : hours[0]);

  const currentEquipment = equipment.includes(equipmentType) ? equipmentType : equipment[0];
  const params =
    outletId && currentEquipment && playDate && startHour !== undefined
      ? { outlet_id: outletId, equipment_type: currentEquipment, play_date: playDate, start_hour: startHour }
      : null;
  const { data, error, loading, reload } = useAnalyst("/predictions", params);

  if (!outlets.length) return <EmptyNote>Belum ada outlet yang didukung model prediksi.</EmptyNote>;

  return (
    <>
      <div className="algo-filters">
        <label className="filter-field">
          <span className="filter-label">Outlet</span>
          <select onChange={(event) => setOutletId(event.target.value)} value={outletId}>
            {outlets.map((outlet) => (
              <option key={outlet.id} value={outlet.id}>
                {outlet.name}
              </option>
            ))}
          </select>
        </label>
        <label className="filter-field">
          <span className="filter-label">Jenis alat</span>
          <select onChange={(event) => setEquipmentType(event.target.value)} value={currentEquipment}>
            {equipment.map((item) => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
          </select>
        </label>
        <label className="filter-field">
          <span className="filter-label">Tanggal main</span>
          <input
            max={shiftIsoDate(today, 365)}
            onChange={(event) => setPlayDate(event.target.value)}
            type="date"
            value={playDate}
          />
        </label>
        <label className="filter-field">
          <span className="filter-label">Jam main</span>
          <select onChange={(event) => setStartHour(Number(event.target.value))} value={startHour}>
            {hours.map((hour) => (
              <option key={hour} value={hour}>
                {hourLabel(hour)} WIB
              </option>
            ))}
          </select>
        </label>
      </div>

      <DataState error={error} loading={loading && !data} onRetry={reload} />

      {data && (
        <>
          <div className="algo-hero">
            <article className="algo-hero-card">
              <p className="algo-hero-context">
                Perkiraan untuk {currentEquipment}, {formatDayName(playDate)} pukul{" "}
                {hourLabel(data.slot.start_hour)}
              </p>
              <p className="algo-hero-value">
                {Math.round(data.slot.predicted_units)} dari {data.capacity} unit terpakai
              </p>
              <p className="algo-hero-sub">
                Tingkat keterisian sekitar {decimal(data.slot.occupancy_pct, 0)}%
              </p>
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
            {data.scheduled_units > 0 &&
              ` Saat ini ${data.scheduled_units} unit sudah terjadwal pada jam tersebut.`}
          </p>

          <Section
            id="algo-hourly-title"
            meta={`${formatDayName(playDate)}, ${hourLabel(hours[0])}–${hourLabel(hours[hours.length - 1])} · warna = status keterisian`}
            title="Perkiraan sepanjang hari"
          >
            {data.day.estimated_revenue_rp !== null && (
              <div className="algo-day-revenue">
                <span>Estimasi pendapatan sehari</span>
                <strong>{money(data.day.estimated_revenue_rp)}</strong>
                <small>{`${hours.length} slot × tarif median ${money(data.median_hourly_rate_rp)}/jam`}</small>
              </div>
            )}
            <div aria-label="Grafik prediksi keterisian per jam" className="algo-hourly" role="img">
              {data.day.hourly.map((row) => (
                <div
                  className={`algo-hour${row.start_hour === data.slot.start_hour ? " is-selected" : ""}`}
                  key={row.start_hour}
                  title={`${hourLabel(row.start_hour)}: ${decimal(row.predicted_units, 1)} unit (${decimal(row.occupancy_pct, 0)}%) · ${row.status}`}
                >
                  <span className="algo-hour-value">{decimal(row.predicted_units, 1)}</span>
                  <span className="algo-hour-track">
                    <span
                      className={`algo-hour-bar tone-${statusTone(row.status)}`}
                      style={{ height: `${Math.max(2, Math.min(100, row.occupancy_pct))}%` }}
                    />
                  </span>
                  <span className="algo-hour-label">{String(row.start_hour).padStart(2, "0")}</span>
                </div>
              ))}
            </div>
            <Legend
              items={[
                { label: "Sepi", color: "var(--tone-success)" },
                { label: "Sedang", color: "var(--tone-warning)" },
                { label: "Ramai / penuh", color: "var(--tone-danger)" },
                { label: "Jam yang dipilih", color: "#1c2434" },
              ]}
            />
            <details className="algo-details">
              <summary>Lihat tabel per jam</summary>
              <SimpleTable
                columns={[
                  { key: "start_hour", label: "Jam", render: (value) => `${hourLabel(value)} WIB` },
                  {
                    key: "predicted_units",
                    label: "Prediksi unit",
                    numeric: true,
                    render: (value) => decimal(value, 2),
                  },
                  {
                    key: "occupancy_pct",
                    label: "Keterisian",
                    numeric: true,
                    render: (value) => `${decimal(value, 1)}%`,
                  },
                  {
                    key: "status",
                    label: "Status",
                    render: (value) => <span className={`algo-pill tone-${statusTone(value)}`}>{value}</span>,
                  },
                  ...(data.median_hourly_rate_rp
                    ? [
                        {
                          key: "estimated_revenue_rp",
                          label: "Estimasi pendapatan",
                          numeric: true,
                          render: money,
                        },
                      ]
                    : []),
                ]}
                highlight={(row) => row.start_hour === data.slot.start_hour}
                rows={data.day.hourly}
              />
            </details>
          </Section>
        </>
      )}
    </>
  );
}
