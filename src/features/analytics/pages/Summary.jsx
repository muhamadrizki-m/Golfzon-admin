import { decimal, moneyShort, hourLabel } from "../formatters.js";
import { EmptyNote, KpiCard, RankList, InsightRow } from "../components/ReportElements.jsx";
import { AreaChart } from "../components/Charts.jsx";
import {
  REPORT_PERIODS,
  COMPARE_LABELS,
  reportRange,
  previousRange,
  percentChange,
  monthLabel,
} from "../periods.js";
import { useMemo, useState } from "react";
import DataState from "../../../components/common/DataState.jsx";
import { formatNumber, getJakartaToday } from "../../operational/utils/dateAndMoney.js";
import { useAnalyst } from "../data/analystApi.js";

export function SummaryTab({ options, source }) {
  // Daily/monthly/yearly reports open on today (WIB); the year list covers the data and this year.
  const today = getJakartaToday();
  const thisYear = Number(today.slice(0, 4));
  const firstYear = Math.min(Number((options.period?.date_from || today).slice(0, 4)), thisYear);
  const lastYear = Math.max(Number((options.period?.date_to || today).slice(0, 4)), thisYear);
  const years = Array.from({ length: lastYear - firstYear + 1 }, (_, index) => String(lastYear - index));
  const [reportPeriod, setReportPeriod] = useState("all");
  const [reportDay, setReportDay] = useState(today);
  const [reportMonth, setReportMonth] = useState(today.slice(0, 7));
  const [reportYear, setReportYear] = useState(String(thisYear));
  const outlets = useMemo(
    () => [...new Map((options.capacity || []).map((row) => [row.outlet_id, row.outlet_name]))],
    [options],
  );
  const [outletId, setOutletId] = useState("");
  const equipmentOptions = useMemo(
    () => [
      ...new Set(
        (options.capacity || [])
          .filter((row) => !outletId || row.outlet_id === outletId)
          .map((row) => row.equipment_type),
      ),
    ],
    [options, outletId],
  );
  const [equipmentType, setEquipmentType] = useState("");
  const currentEquipment = equipmentOptions.includes(equipmentType) ? equipmentType : "";
  const baseParams = { outlet_id: outletId, equipment_type: currentEquipment, source };
  const missingDate = (reportPeriod === "day" && !reportDay) || (reportPeriod === "month" && !reportMonth);
  const { data, error, loading, reload } = useAnalyst(
    "/summary",
    missingDate
      ? null
      : {
          ...baseParams,
          ...reportRange(reportPeriod, reportDay, reportMonth, reportYear),
        },
  );
  const previousPeriod = previousRange(reportPeriod, reportDay, reportMonth, reportYear);
  const comparison = useAnalyst("/summary", previousPeriod ? { ...baseParams, ...previousPeriod } : null);
  const previous = comparison.data;
  const hasData =
    data && (data.completed_bookings > 0 || data.cancelled_paid_count > 0 || data.no_show_paid_count > 0);

  const view = useMemo(() => {
    if (!data) return null;
    const days = Math.round((new Date(data.date_to) - new Date(data.date_from)) / 86400000) + 1;
    const monthSum = (month, field) =>
      data.monthly_bookings
        .filter((row) => row.month === month)
        .reduce((sum, row) => sum + (row[field] || 0), 0);
    const months = [...new Set(data.monthly_bookings.map((row) => row.month))].sort();
    // Every opening hour is on the axis (0 when empty), so a quiet day still draws a line.
    const hours = [
      ...new Set([...(options.prediction_hours || []), ...data.busy_hours.map((row) => row.start_hour)]),
    ].sort((a, b) => a - b);
    const hourTotals = hours.map((hour) => ({
      label: hourLabel(hour),
      value: data.busy_hours
        .filter((row) => row.start_hour === hour)
        .reduce((sum, row) => sum + row.total_bookings, 0),
    }));
    const revenueByEquipment = [...new Set(data.revenue_by_equipment.map((row) => row.equipment_type))]
      .map((name) => ({
        label: name,
        value: data.revenue_by_equipment
          .filter((row) => row.equipment_type === name)
          .reduce((sum, row) => sum + row.revenue_rp, 0),
      }))
      .filter((row) => row.value > 0)
      .sort((a, b) => b.value - a.value);
    const finished = data.finished_bookings ?? data.completed_bookings;
    return {
      days,
      finished,
      unplayed: data.completed_bookings - finished,
      finishedShare: data.completed_bookings ? (100 * finished) / data.completed_bookings : 0,
      // Monthly trend when the period covers 2+ full months, otherwise bookings per start hour.
      chart:
        months.length > 1
          ? {
              title: "Tren booking per bulan",
              meta: "Booking per bulan penuh dalam periode laporan",
              points: months.map((month) => ({
                label: monthLabel(month),
                value: monthSum(month, "total_bookings"),
              })),
            }
          : {
              title: "Booking per jam main",
              meta: "Jam main dari booking yang tercatat pada periode ini",
              points: hourTotals,
            },
      busiestHours: hourTotals
        .filter((row) => row.value > 0)
        .sort((a, b) => b.value - a.value)
        .slice(0, 5),
      revenueByEquipment,
    };
  }, [data, options]);

  const compareLabel = COMPARE_LABELS[reportPeriod];
  const periodText = data
    ? data.date_from === data.date_to
      ? data.date_from
      : `${data.date_from} s.d. ${data.date_to}`
    : "";

  return (
    <>
      <div className="report-toolbar">
        <div className="report-toolbar-group">
          <div aria-label="Periode laporan" className="segmented" role="group">
            {REPORT_PERIODS.map((item) => (
              <button
                aria-pressed={reportPeriod === item.value}
                key={item.value}
                onClick={() => setReportPeriod(item.value)}
                type="button"
              >
                {item.label}
              </button>
            ))}
          </div>
          {reportPeriod === "day" && (
            <input
              aria-label="Tanggal laporan"
              className="report-input"
              onChange={(event) => setReportDay(event.target.value)}
              required
              type="date"
              value={reportDay}
            />
          )}
          {reportPeriod === "month" && (
            <input
              aria-label="Bulan laporan"
              className="report-input"
              onChange={(event) => setReportMonth(event.target.value)}
              required
              type="month"
              value={reportMonth}
            />
          )}
          {reportPeriod === "year" && (
            <select
              aria-label="Tahun laporan"
              className="report-input"
              onChange={(event) => setReportYear(event.target.value)}
              value={reportYear}
            >
              {years.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>
          )}
        </div>
        <div className="report-toolbar-group">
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
          <select
            aria-label="Jenis alat"
            className="report-input"
            onChange={(event) => setEquipmentType(event.target.value)}
            value={currentEquipment}
          >
            <option value="">Semua alat</option>
            {equipmentOptions.map((name) => (
              <option key={name} value={name}>
                {name}
              </option>
            ))}
          </select>
        </div>
      </div>

      <DataState error={error} loading={loading && !data} onRetry={reload} />

      {missingDate && <p role="status">Pilih tanggal atau bulan laporan.</p>}
      {comparison.error && (
        <p role="status">
          Perbandingan belum tersedia.{" "}
          <button type="button" onClick={comparison.reload}>
            Coba lagi
          </button>
        </p>
      )}
      {data && view && (
        <div className={`report-body${loading ? " is-updating" : ""}`}>
          <p className="report-period">
            Periode <strong>{periodText}</strong> · berdasarkan <strong>tanggal bayar (WIB)</strong>. Jika
            tanggal bayar tidak tersedia, laporan memakai tanggal main.
            {loading && <span role="status"> · memperbarui…</span>}
          </p>

          <div className="kpi-grid">
            <KpiCard
              caption={
                data.estimated_booking_count
                  ? `${data.estimated_booking_count} booking memakai estimasi harga`
                  : "Nominal pembayaran tercatat"
              }
              change={percentChange(data.recorded_revenue_rp, previous?.recorded_revenue_rp)}
              compareLabel={compareLabel}
              icon="wallet"
              label="Total pendapatan"
              tone="violet"
              value={moneyShort(data.recorded_revenue_rp)}
            />
            <KpiCard
              caption={`Rata-rata ${decimal(data.completed_bookings / view.days, 0)} per hari, menurut tanggal bayar`}
              change={percentChange(data.completed_bookings, previous?.completed_bookings)}
              compareLabel={compareLabel}
              icon="calendar"
              label="Booking tercatat"
              tone="orange"
              value={formatNumber(data.completed_bookings)}
            />
            <KpiCard
              caption={
                !data.completed_bookings
                  ? "Belum ada sesi"
                  : view.unplayed > 0
                    ? `${formatNumber(view.unplayed)} booking belum selesai`
                    : "Seluruh booking tercatat sudah selesai"
              }
              icon="check"
              label="Selesai bermain"
              progress={view.finishedShare}
              tone="green"
              value={
                <>
                  {formatNumber(view.finished)}
                  <small>{decimal(view.finishedShare, 0)}%</small>
                </>
              }
            />
          </div>

          {data.no_show_paid_count > 0 && (
            <p className="report-period">
              Total pendapatan termasuk {moneyShort(data.no_show_revenue_rp)} dari{" "}
              {formatNumber(data.no_show_paid_count)} booking lunas tanpa check-in (no-show).
            </p>
          )}
          {data.cancelled_paid_count > 0 && (
            <p className="report-period">
              Total pendapatan termasuk {moneyShort(data.cancelled_revenue_rp)} dari{" "}
              {formatNumber(data.cancelled_paid_count)} booking yang dibatalkan tanpa pengembalian dana.
            </p>
          )}
          {!hasData ? (
            <div className="report-card">
              <EmptyNote>Belum ada booking tercatat pada periode ini. Coba pilih periode lain.</EmptyNote>
            </div>
          ) : (
            <>
              <div className="report-grid">
                <section aria-labelledby="report-trend-title" className="report-card">
                  <header className="report-card-head">
                    <h2 id="report-trend-title">{view.chart.title}</h2>
                    <span>{view.chart.meta}</span>
                  </header>
                  {view.chart.points.length > 1 ? (
                    <AreaChart label={view.chart.title} points={view.chart.points} unit="booking" />
                  ) : (
                    <EmptyNote>Belum cukup data untuk digambar pada periode ini.</EmptyNote>
                  )}
                </section>

                <section aria-labelledby="report-insight-title" className="report-card">
                  <header className="report-card-head">
                    <h2 id="report-insight-title">Sekilas</h2>
                    <span>Hal penting periode ini</span>
                  </header>
                  <ul className="insight-list">
                    <InsightRow
                      label="Booking tercatat per hari"
                      note={`dari ${formatNumber(view.days)} hari`}
                      value={decimal(data.completed_bookings / view.days, 0)}
                    />
                    <InsightRow
                      label="Rata-rata nilai booking"
                      value={
                        data.completed_bookings
                          ? moneyShort(
                              (data.recorded_revenue_rp -
                                (data.cancelled_revenue_rp ?? 0) -
                                (data.no_show_revenue_rp ?? 0)) /
                                data.completed_bookings,
                            )
                          : "–"
                      }
                    />
                    <InsightRow
                      label="Alat terpopuler"
                      note={
                        data.top_equipment
                          ? `${formatNumber(data.top_equipment.total_bookings)} booking`
                          : undefined
                      }
                      value={data.top_equipment?.equipment_type || "–"}
                    />
                    <InsightRow
                      label="Jam paling ramai"
                      note={
                        view.busiestHours[0]
                          ? `${formatNumber(view.busiestHours[0].value)} booking`
                          : undefined
                      }
                      value={view.busiestHours[0] ? `${view.busiestHours[0].label} WIB` : "–"}
                    />
                  </ul>
                </section>
              </div>

              <div className="report-grid report-grid--even">
                <section aria-labelledby="report-revenue-title" className="report-card">
                  <header className="report-card-head">
                    <h2 id="report-revenue-title">Pendapatan per jenis alat</h2>
                    <span>Porsi dari total pendapatan</span>
                  </header>
                  <RankList
                    emptyText="Belum ada pendapatan pada periode ini."
                    format={moneyShort}
                    rows={view.revenueByEquipment}
                  />
                </section>
                <section aria-labelledby="report-hours-title" className="report-card">
                  <header className="report-card-head">
                    <h2 id="report-hours-title">5 jam paling ramai</h2>
                    <span>Berdasarkan jam mulai main</span>
                  </header>
                  <RankList
                    emptyText="Belum ada data jam main."
                    format={(value) => `${formatNumber(value)} booking`}
                    rows={view.busiestHours.map((row) => ({ ...row, label: `${row.label} WIB` }))}
                  />
                </section>
              </div>
            </>
          )}
        </div>
      )}
    </>
  );
}
