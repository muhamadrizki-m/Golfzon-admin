import { useMemo, useState } from "react";
import DataState from "../../components/common/DataState.jsx";
import MetricCard from "../../components/common/MetricCard.jsx";
import PageHeader from "../../components/common/PageHeader.jsx";
import Pagination from "../../components/common/Pagination.jsx";
import StatusTabs from "../../components/common/StatusTabs.jsx";
import { downloadCsv } from "../../utils/exportCsv.js";
import BookingDetailDialog from "./components/BookingDetailDialog.jsx";
import BookingFilters from "./components/BookingFilters.jsx";
import BookingTable from "./components/BookingTable.jsx";
import { fetchBookings, uniqueLocations, useRangeData } from "./data/operationalApi.js";
import { bookingStatusLabels, paymentStatusLabels } from "./data/statusLabels.js";
import { formatLongDate, formatNumber, getJakartaToday, percentChange, shiftIsoDate } from "./utils/dateAndMoney.js";

const PAGE_SIZE = 15;
const playKey = (booking) => `${booking.playDate} ${booking.startTime}`;

const STATUS_TABS = [
  { id: "awaiting", label: "Menunggu bayar", showCount: true, match: (booking) => booking.paymentStatus === "unpaid" },
  { id: "upcoming", label: "Akan datang", match: (booking) => booking.bookingStatus === "confirmed" },
  { id: "all", label: "Semua booking", match: () => true },
];

const CSV_COLUMNS = [
  { label: "Kode booking", value: (booking) => booking.id },
  { label: "Status booking", value: (booking) => bookingStatusLabels[booking.bookingStatus] },
  { label: "Status pembayaran", value: (booking) => paymentStatusLabels[booking.paymentStatus] },
  { label: "Dipesan", value: (booking) => booking.bookedOn },
  { label: "Tanggal main", value: (booking) => booking.playDate },
  { label: "Jam", value: (booking) => `${booking.startTime}-${booking.endTime}` },
  { label: "Pelanggan", value: (booking) => booking.customerName },
  { label: "Lokasi", value: (booking) => booking.location },
  { label: "Ruang", value: (booking) => booking.room },
  { label: "Nominal", value: (booking) => booking.amount },
];

function monthRange(today, offset) {
  const [year, month] = today.split("-").map(Number);
  const first = new Date(Date.UTC(year, month - 1 + offset, 1));
  const last = new Date(Date.UTC(first.getUTCFullYear(), first.getUTCMonth() + 1, 0));
  return { from: first.toISOString().slice(0, 10), to: last.toISOString().slice(0, 10) };
}

export default function BookingPage() {
  const today = getJakartaToday();
  const currentYear = Number(today.slice(0, 4));
  const presets = useMemo(() => [
    { label: "Hari ini", range: () => ({ from: today, to: today }) },
    { label: "Bulan ini", range: () => monthRange(today, 0) },
    { label: "7 hari terakhir", range: () => ({ from: shiftIsoDate(today, -6), to: today }) },
    { label: "Bulan lalu", range: () => monthRange(today, -1) },
  ], [today]);

  const [filters, setFilters] = useState(() => ({
    ...monthRange(today, 0),
    search: "",
    location: "all",
    bookingStatus: "all",
  }));
  const [tab, setTab] = useState("all");
  const [page, setPage] = useState(1);
  const [sortDirection, setSortDirection] = useState("desc");
  const [detailBooking, setDetailBooking] = useState(null);

  const { rows: yearBookings, loading, error, reload } = useRangeData(
    fetchBookings,
    `${currentYear}-01-01`,
    `${currentYear}-12-31`,
  );
  const locations = useMemo(() => uniqueLocations(yearBookings), [yearBookings]);
  const todayBookings = useMemo(
    () => yearBookings.filter((booking) => booking.playDate === today)
      .sort((first, second) => playKey(first).localeCompare(playKey(second))),
    [today, yearBookings],
  );

  const filteredBookings = useMemo(() => {
    const search = filters.search.trim().toLowerCase();
    return yearBookings.filter((booking) => {
      const matchesPeriod = (!filters.from || booking.playDate >= filters.from)
        && (!filters.to || booking.playDate <= filters.to);
      const matchesSearch = !search
        || booking.id.toLowerCase().includes(search)
        || booking.customerName.toLowerCase().includes(search);
      const matchesLocation = filters.location === "all" || booking.location === filters.location;
      const matchesStatus = filters.bookingStatus === "all" || booking.bookingStatus === filters.bookingStatus;
      return matchesPeriod && matchesSearch && matchesLocation && matchesStatus;
    });
  }, [filters, yearBookings]);

  const tabs = STATUS_TABS.map((item) => ({
    ...item,
    count: item.showCount ? filteredBookings.filter(item.match).length : undefined,
  }));
  const activeTab = STATUS_TABS.find((item) => item.id === tab) || STATUS_TABS[2];
  const tabBookings = filteredBookings
    .filter(activeTab.match)
    .sort((first, second) => (sortDirection === "asc" ? 1 : -1) * playKey(first).localeCompare(playKey(second)));
  const pageCount = Math.max(1, Math.ceil(tabBookings.length / PAGE_SIZE));
  const currentPage = Math.min(page, pageCount);
  const pageBookings = tabBookings.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);

  const thisMonth = monthRange(today, 0);
  const lastMonth = monthRange(today, -1);
  const countBetween = (from, to) => yearBookings
    .filter((booking) => booking.playDate >= from && booking.playDate <= to).length;
  // Month to date against the same days of last month, so a half-finished
  // month is not compared with a full one.
  const dayOfMonth = Number(today.slice(8, 10));
  const lastMonthSameDay = shiftIsoDate(lastMonth.from, Math.min(dayOfMonth, Number(lastMonth.to.slice(8, 10))) - 1);
  const monthTrend = percentChange(countBetween(thisMonth.from, today), countBetween(lastMonth.from, lastMonthSameDay));
  const weekAgo = shiftIsoDate(today, -7);
  const todayTrend = percentChange(todayBookings.length, countBetween(weekAgo, weekAgo));

  const awaitingAmount = yearBookings
    .filter((booking) => booking.paymentStatus === "unpaid")
    .reduce((total, booking) => total + booking.amount, 0);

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
      <PageHeader
        actionLabel="Ekspor booking"
        id="booking-title"
        onAction={exportBookings}
        title="Booking"
      />

      <DataState error={error} loading={loading && !yearBookings.length} onRetry={reload} />

      <div className="metric-grid summary-grid" aria-label={`Ringkasan booking ${currentYear}`}>
        <MetricCard
          icon="calendar"
          label={`Total booking ${currentYear}`}
          size="large"
          trend={monthTrend}
          trendLabel="Booking bulan ini dibanding periode yang sama bulan lalu"
          value={formatNumber(yearBookings.length)}
        />
        <MetricCard
          icon="today"
          label="Booking hari ini"
          size="large"
          trend={todayTrend}
          trendLabel="Dibanding hari yang sama minggu lalu"
          value={formatNumber(todayBookings.length)}
        />
        <MetricCard icon="wallet" label="Menunggu pembayaran" prefix="Rp" size="large" value={formatNumber(awaitingAmount)} />
      </div>

      <section className="list-section list-section--card" aria-labelledby="booking-today-title">
        <div className="list-section-heading">
          <h2 id="booking-today-title">Booking hari ini</h2>
          <span>{formatLongDate(today)}</span>
        </div>
        <BookingTable
          bookings={todayBookings}
          emptyText="Belum ada sesi bermain yang dijadwalkan untuk hari ini."
          emptyTitle="Tidak ada booking hari ini"
          onDetail={setDetailBooking}
        />
      </section>

      <section className="list-section list-section--card" aria-labelledby="booking-list-title">
        <h2 className="visually-hidden" id="booking-list-title">Daftar booking {currentYear}</h2>
        <BookingFilters filters={filters} locations={locations} onChange={updateFilters} presets={presets} year={currentYear} />
        <StatusTabs label="Status booking" onChange={changeTab} tabs={tabs} value={tab} />
        <BookingTable
          bookings={pageBookings}
          onDetail={setDetailBooking}
          onSort={() => setSortDirection((current) => (current === "asc" ? "desc" : "asc"))}
          sortDirection={sortDirection}
        />
        <Pagination label="Halaman daftar booking" onChange={setPage} page={currentPage} pageCount={pageCount} />
      </section>

      <BookingDetailDialog booking={detailBooking} onClose={() => setDetailBooking(null)} />
    </section>
  );
}
