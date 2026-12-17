import { fixedBookingOutlet } from "./data/bookingScope.js";
import { matchesSearch, pageView, statusView } from "./utils/listView.js";
import { useEffect, useMemo, useState } from "react";
import DataState from "../../components/common/DataState.jsx";
import MetricCard from "../../components/common/MetricCard.jsx";
import PageHeader from "../../components/common/PageHeader.jsx";
import Pagination from "../../components/common/Pagination.jsx";
import StatusTabs from "../../components/common/StatusTabs.jsx";
import { downloadCsv } from "../../utils/exportCsv.js";
import BookingDetailDialog from "./components/BookingDetailDialog.jsx";
import BookingFilters from "./components/BookingFilters.jsx";
import BookingTable from "./components/BookingTable.jsx";
import {
  fetchBookings,
  fetchBookingsByCreated,
  fetchBookingSummary,
  useRangeData,
} from "./data/operationalApi.js";
import { bookingStageLabels } from "./data/statusLabels.js";
import { formatNumber, getJakartaToday, percentChange, shiftIsoDate } from "./utils/dateAndMoney.js";

const playKey = (booking) => `${booking.playDate} ${booking.startTime}`;

// Booking stages (see bookingStage): Menunggu → Terkonfirmasi → Check in → Selesai.
const STATUS_TABS = [
  { id: "all", label: "Semua", match: () => true },
  { id: "pending", label: "Menunggu", showCount: true, match: (booking) => booking.stage === "pending" },
  {
    id: "confirmed",
    label: "Terkonfirmasi",
    showCount: true,
    match: (booking) => booking.stage === "confirmed",
  },
  {
    id: "checked_in",
    label: "Check in",
    showCount: true,
    match: (booking) => booking.stage === "checked_in",
  },
  { id: "completed", label: "Selesai", match: (booking) => booking.stage === "completed" },
  { id: "no_show", label: "No show", match: (booking) => booking.stage === "no_show" },
  { id: "cancelled", label: "Dibatalkan", match: (booking) => booking.stage === "cancelled" },
];

const CSV_COLUMNS = [
  { label: "Kode booking", value: (booking) => booking.id },
  { label: "Status booking", value: (booking) => bookingStageLabels[booking.stage] },
  { label: "Dipesan", value: (booking) => booking.bookedOn },
  { label: "Tanggal main", value: (booking) => booking.playDate },
  { label: "Jam", value: (booking) => `${booking.startTime}-${booking.endTime}` },
  { label: "Pelanggan", value: (booking) => booking.customerName },
  { label: "Lokasi", value: (booking) => booking.location },
  { label: "Ruang", value: (booking) => booking.room },
];

function monthRange(today, offset) {
  const [year, month] = today.split("-").map(Number);
  const first = new Date(Date.UTC(year, month - 1 + offset, 1));
  const last = new Date(Date.UTC(first.getUTCFullYear(), first.getUTCMonth() + 1, 0));
  return { from: first.toISOString().slice(0, 10), to: last.toISOString().slice(0, 10) };
}

export default function BookingPage({ user }) {
  const today = getJakartaToday();
  const currentYear = Number(today.slice(0, 4));
  const presets = useMemo(
    () => [
      { label: "Hari ini", range: () => ({ from: today, to: today }) },
      { label: "Bulan ini", range: () => monthRange(today, 0) },
      { label: "7 hari terakhir", range: () => ({ from: shiftIsoDate(today, -6), to: today }) },
      { label: "Bulan lalu", range: () => monthRange(today, -1) },
    ],
    [today],
  );

  const [filters, setFilters] = useState(() => ({
    ...monthRange(today, 0),
    search: "",
    location: "all",
    dateBy: "play",
  }));
  const [tab, setTab] = useState("all");
  const [page, setPage] = useState(1);
  const [sortDirection, setSortDirection] = useState("desc");
  const [detailBooking, setDetailBooking] = useState(null);

  // The list only loads the chosen date range; the cards come from exact server counts.
  const listFrom = filters.from || `${currentYear}-01-01`;
  const listTo = filters.to || `${currentYear}-12-31`;
  const list = useRangeData(
    filters.dateBy === "created" ? fetchBookingsByCreated : fetchBookings,
    listFrom,
    listTo,
  );
  const [summary, setSummary] = useState(null);
  const [summaryAttempt, setSummaryAttempt] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    fetchBookingSummary(controller.signal)
      .then(setSummary)
      .catch(() => {});
    return () => controller.abort();
  }, [summaryAttempt]);
  const { loading, error } = list;
  const reload = () => {
    list.reload();
    setSummaryAttempt((value) => value + 1);
  };
  const locations = summary?.outlets || [];

  const filteredBookings = useMemo(() => {
    const search = filters.search.trim().toLowerCase();
    return list.rows.filter((booking) => {
      const found = matchesSearch(search, booking.id, booking.customerName);
      const matchesLocation = filters.location === "all" || booking.location === filters.location;
      return found && matchesLocation;
    });
  }, [filters, list.rows]);
  const truncated = list.total > list.rows.length;

  const { tabs, visible } = statusView(filteredBookings, STATUS_TABS, tab);
  const tabBookings = visible.sort(
    (first, second) => (sortDirection === "asc" ? 1 : -1) * playKey(first).localeCompare(playKey(second)),
  );
  const { pageCount, currentPage, items: pageBookings } = pageView(tabBookings, page);

  // Today against the same weekday last week.
  const todayTrend = summary ? percentChange(summary.today, summary.same_day_last_week) : null;

  function updateFilters(update) {
    setFilters(update);
    setPage(1);
  }

  function changeTab(nextTab) {
    setTab(nextTab);
    setPage(1);
  }

  function exportBookings() {
    const rows = tabBookings;
    downloadCsv(`booking-golfzon-${today}.csv`, CSV_COLUMNS, rows);
  }

  return (
    <section className="page-content list-page" aria-labelledby="booking-title">
      <PageHeader actionLabel="Ekspor booking" id="booking-title" onAction={exportBookings} title="Booking" />

      <DataState error={error} loading={loading && !list.rows.length} onRetry={reload} />

      <div className="metric-grid summary-grid summary-grid--two" aria-label="Ringkasan booking">
        <MetricCard
          icon="today"
          label="Booking hari ini"
          size="large"
          note={
            summary
              ? `${formatNumber(summary.today_waiting)} belum check-in · ${formatNumber(summary.today_playing)} sedang main · ${formatNumber(summary.today_done)} selesai`
              : undefined
          }
          trend={todayTrend}
          trendLabel="Dibanding hari yang sama minggu lalu"
          value={summary ? formatNumber(summary.today) : "–"}
        />
        <MetricCard
          icon="progress"
          label="Akan datang"
          note="sudah dibayar, main mulai besok"
          size="large"
          value={summary ? formatNumber(summary.upcoming) : "–"}
        />
      </div>

      <section className="list-section list-section--card" aria-labelledby="booking-list-title">
        <div className="list-section-heading">
          <h2 id="booking-list-title">Daftar booking</h2>
          <span>
            {list.total ? `${formatNumber(list.total)} booking · ` : ""}
            menurut {filters.dateBy === "created" ? "tanggal pesan" : "tanggal main"}
          </span>
        </div>
        <BookingFilters
          filters={filters}
          fixedOutlet={fixedBookingOutlet(user)}
          locations={locations}
          onChange={updateFilters}
          presets={presets}
          year={currentYear}
        />
        {truncated && (
          <p className="list-truncated" role="status">
            Rentang ini berisi {formatNumber(list.total)} booking; yang ditampilkan{" "}
            {formatNumber(list.rows.length)} terbaru. Persempit tanggal untuk melihat sisanya.
          </p>
        )}
        <StatusTabs label="Status booking" onChange={changeTab} tabs={tabs} value={tab} />
        <BookingTable
          bookings={pageBookings}
          onDetail={setDetailBooking}
          onSort={() => setSortDirection((current) => (current === "asc" ? "desc" : "asc"))}
          sortDirection={sortDirection}
        />
        <Pagination
          label="Halaman daftar booking"
          onChange={setPage}
          page={currentPage}
          pageCount={pageCount}
        />
      </section>

      <BookingDetailDialog
        booking={detailBooking}
        onChanged={reload}
        onClose={() => setDetailBooking(null)}
      />
    </section>
  );
}
