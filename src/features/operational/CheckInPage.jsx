import { fixedBookingOutlet } from "./data/bookingScope.js";
import { matchesSearch, statusView } from "./utils/listView.js";
import { useEffect, useMemo, useState } from "react";
import DataState from "../../components/common/DataState.jsx";
import MetricCard from "../../components/common/MetricCard.jsx";
import StatusBadge from "../../components/common/StatusBadge.jsx";
import StatusTabs from "../../components/common/StatusTabs.jsx";
import BookingDetailDialog from "./components/BookingDetailDialog.jsx";
import { checkInBooking, checkOutBooking, fetchAttendance, useRangeData } from "./data/operationalApi.js";
import { bookingStage, bookingStageLabels, checkInBlocker } from "./data/statusLabels.js";
import { formatLongDate, formatNumber, getJakartaToday } from "./utils/dateAndMoney.js";

// The counter's view of today: who is still to arrive, who is playing, who is done.
// Include open sessions carried over from the previous day.
const REFRESH_MS = 60_000;

const TABS = [
  { id: "all", label: "Semua", match: () => true },
  {
    id: "waiting",
    label: "Belum check-in",
    showCount: true,
    match: (booking) => booking.stage === "confirmed",
  },
  {
    id: "playing",
    label: "Sedang main",
    showCount: true,
    match: (booking) => booking.stage === "checked_in",
  },
  { id: "done", label: "Selesai", match: (booking) => booking.stage === "completed" },
  {
    id: "other",
    label: "Belum bayar / batal",
    match: (booking) => ["pending", "no_show", "cancelled"].includes(booking.stage),
  },
];

const ACTIONS = {
  confirmed: { label: "Check in", run: checkInBooking, className: "primary-pill" },
  checked_in: { label: "Check out", run: checkOutBooking, className: "outline-pill" },
};

function AttendanceCell({ booking, onDone }) {
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const action = ACTIONS[booking.stage];

  const reason = booking.stage === "confirmed" ? checkInBlocker(booking, getJakartaToday()) : null;
  if (reason) return <span className="cell-muted">{reason}</span>;
  if (!action) return <span className="cell-muted">—</span>;

  async function submit() {
    setBusy(true);
    setError("");
    try {
      await action.run(booking.id);
      setConfirming(false);
      onDone();
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="checkin-action">
      {confirming ? (
        <>
          <button
            className="row-action-link"
            disabled={busy}
            onClick={() => setConfirming(false)}
            type="button"
          >
            Batal
          </button>
          <button className={action.className} disabled={busy} onClick={submit} type="button">
            {busy ? "Menyimpan…" : `Ya, ${action.label.toLowerCase()}`}
          </button>
        </>
      ) : (
        <button
          aria-label={`${action.label} booking ${booking.id}`}
          className={action.className}
          onClick={() => setConfirming(true)}
          type="button"
        >
          {action.label}
        </button>
      )}
      {error && (
        <span className="attendance-error" role="alert">
          {error}
        </span>
      )}
    </div>
  );
}

export default function CheckInPage({ user }) {
  const today = getJakartaToday();
  const { rows: sourceRows, total, loading, error, reload } = useRangeData(fetchAttendance, today, today);
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);
  const rows = useMemo(
    () => sourceRows.map((booking) => ({ ...booking, stage: bookingStage(booking, now) })),
    [sourceRows, now],
  );
  const [tab, setTab] = useState("all");
  const [search, setSearch] = useState("");
  const [detailBooking, setDetailBooking] = useState(null);

  // Refresh every minute so new payments and no-shows show up without a reload.
  useEffect(() => {
    const timer = setInterval(reload, REFRESH_MS);
    return () => clearInterval(timer);
  }, [reload]);

  const bookings = useMemo(() => {
    const query = search.trim().toLowerCase();
    return rows
      .filter((booking) => matchesSearch(query, booking.id, booking.customerName))
      .sort((first, second) => first.startTime.localeCompare(second.startTime));
  }, [rows, search]);

  const count = (stage) => rows.filter((booking) => booking.stage === stage).length;
  const { tabs, visible } = statusView(bookings, TABS, tab);

  return (
    <section className="page-content list-page" aria-labelledby="checkin-title">
      {total > rows.length && (
        <p role="alert">
          Daftar terpotong. Tampil {rows.length} dari {total} booking.
        </p>
      )}
      <h1 className="visually-hidden" id="checkin-title">
        Check-in
      </h1>

      <DataState error={error} loading={loading && !rows.length} onRetry={reload} />

      <div className="metric-grid summary-grid" aria-label="Ringkasan check-in hari ini">
        <MetricCard
          icon="today"
          label="Belum check-in"
          note="sudah bayar, belum datang"
          size="large"
          value={formatNumber(count("confirmed"))}
        />
        <MetricCard
          icon="progress"
          label="Sedang main"
          note="sudah check-in"
          size="large"
          value={formatNumber(count("checked_in"))}
        />
        <MetricCard
          icon="check"
          label="Selesai"
          note="sudah check-out"
          size="large"
          value={formatNumber(count("completed"))}
        />
      </div>

      <section className="list-section list-section--card" aria-labelledby="checkin-list-title">
        <div className="list-section-heading">
          <h2 id="checkin-list-title">Booking hari ini</h2>
          <span>
            {fixedBookingOutlet(user) ?? "Semua outlet"} ·{formatLongDate(today)} · check-in mulai 15 menit
            sebelum sesi hingga sebelum sesi berakhir
          </span>
        </div>

        <div className="checkin-toolbar">
          <StatusTabs label="Status check-in" onChange={setTab} tabs={tabs} value={tab} />
          <input
            aria-label="Cari kode booking atau pelanggan"
            autoComplete="off"
            className="checkin-search"
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Cari kode booking atau nama"
            type="search"
            value={search}
          />
        </div>

        {visible.length === 0 ? (
          <div className="empty-state">
            <strong>{rows.length ? "Tidak ada booking di tab ini" : "Belum ada booking hari ini"}</strong>
            <p>
              {rows.length
                ? "Pilih tab lain atau ubah pencarian."
                : "Booking yang main hari ini akan muncul di sini."}
            </p>
          </div>
        ) : (
          <div className="table-scroll">
            <table className="data-table list-table checkin-table">
              <thead>
                <tr>
                  <th scope="col">Jam</th>
                  <th scope="col">Kode booking</th>
                  <th scope="col">Pelanggan</th>
                  <th scope="col">Lokasi &amp; ruangan</th>
                  <th scope="col">Status</th>
                  <th scope="col">Check-in / out</th>
                  <th scope="col">
                    <span className="visually-hidden">Detail</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {visible.map((booking) => (
                  <tr key={booking.id}>
                    <td className="cell-strong">
                      {booking.startTime}–{booking.endTime}
                    </td>
                    <td className="cell-muted">{booking.id}</td>
                    <td>{booking.customerName}</td>
                    <td className="amount-cell">
                      <span>{booking.location?.replace(/^Golfzon\s+/i, "")}</span>
                      <span className="amount-sub">{booking.room}</span>
                    </td>
                    <td>
                      <StatusBadge label={bookingStageLabels[booking.stage]} status={booking.stage} />
                    </td>
                    <td>
                      <AttendanceCell booking={booking} onDone={reload} />
                    </td>
                    <td>
                      <button
                        aria-label={`Lihat detail booking ${booking.id}`}
                        className="row-action-link"
                        onClick={() => setDetailBooking(booking)}
                        type="button"
                      >
                        Lihat detail
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <BookingDetailDialog
        booking={detailBooking}
        onChanged={reload}
        onClose={() => setDetailBooking(null)}
      />
    </section>
  );
}
