import { fixedBookingOutlet } from "./data/bookingScope.js";
import { matchesSearch, pageView, statusView } from "./utils/listView.js";
import { useMemo, useState } from "react";
import DataState from "../../components/common/DataState.jsx";
import MetricCard from "../../components/common/MetricCard.jsx";
import PageHeader from "../../components/common/PageHeader.jsx";
import Pagination from "../../components/common/Pagination.jsx";
import StatusTabs from "../../components/common/StatusTabs.jsx";
import { downloadCsv } from "../../utils/exportCsv.js";
import BookingDetailDialog from "./components/BookingDetailDialog.jsx";
import PaymentFilters from "./components/PaymentFilters.jsx";
import TransactionDetailDialog from "./components/TransactionDetailDialog.jsx";
import TransactionsTable from "./components/TransactionsTable.jsx";
import { averagePayMinutes, paidBetween } from "./utils/payment.js";
import {
  fetchPaymentActivity,
  fetchBookingDetail,
  fetchPayments,
  uniqueLocations,
  useRangeData,
} from "./data/operationalApi.js";
import { paymentStatusLabels } from "./data/statusLabels.js";
import { formatNumber, getJakartaToday, percentChange, shiftIsoDate } from "./utils/dateAndMoney.js";

const STATUS_TABS = [
  { id: "all", label: "Semua", match: () => true },
  {
    id: "unpaid",
    label: "Menunggu",
    showCount: true,
    match: (transaction) => transaction.status === "unpaid",
  },
  { id: "paid", label: "Berhasil", match: (transaction) => transaction.status === "paid" },
  {
    id: "failed",
    label: "Kedaluwarsa / gagal",
    match: (transaction) => ["expired", "failed", "cancelled"].includes(transaction.status),
  },
];
const createdDate = (transaction) => transaction.createdAt.slice(0, 10);

const CSV_COLUMNS = [
  { label: "ID transaksi", value: (transaction) => transaction.id },
  { label: "Status", value: (transaction) => paymentStatusLabels[transaction.status] },
  { label: "Kode booking", value: (transaction) => transaction.bookingId },
  { label: "Pelanggan", value: (transaction) => transaction.customerName },
  { label: "Lokasi", value: (transaction) => transaction.location },
  { label: "Metode", value: (transaction) => transaction.method },
  { label: "Dibuat", value: (transaction) => transaction.createdAt },
  { label: "Dibayar", value: (transaction) => transaction.paidAt },
  { label: "Nominal", value: (transaction) => transaction.amount },
];

export default function PaymentPage({ user }) {
  const today = getJakartaToday();
  const presets = useMemo(
    () => [
      { label: "30 hari terakhir", range: () => ({ from: shiftIsoDate(today, -29), to: today }) },
      { label: "90 hari terakhir", range: () => ({ from: shiftIsoDate(today, -89), to: today }) },
      { label: "60 hari terakhir", range: () => ({ from: shiftIsoDate(today, -59), to: today }) },
      { label: "6 bulan terakhir", range: () => ({ from: shiftIsoDate(today, -182), to: today }) },
    ],
    [today],
  );

  const [filters, setFilters] = useState(() => ({
    from: shiftIsoDate(today, -89),
    to: today,
    search: "",
    location: "all",
  }));
  const [tab, setTab] = useState("all");
  const [page, setPage] = useState(1);
  const [sortDirection, setSortDirection] = useState("desc");
  const [detailTransaction, setDetailTransaction] = useState(null);
  const [detailBooking, setDetailBooking] = useState(null);
  const [bookingError, setBookingError] = useState("");
  // The date filter picks a window inside the last year; the list loads only that
  // window. The cards use the last 60 days (30 days compared with the 30 before).
  const windowStart = shiftIsoDate(today, -365);
  const list = useRangeData(fetchPayments, filters.from || windowStart, filters.to || today);
  const recent = useRangeData(fetchPaymentActivity, shiftIsoDate(today, -59), today);
  const allTransactionRecords = recent.rows;
  const { loading, error } = list;
  const reload = () => {
    list.reload();
    recent.reload();
  };
  const locations = useMemo(() => uniqueLocations([...list.rows, ...recent.rows]), [list.rows, recent.rows]);
  const truncated = list.total > list.rows.length;

  const filteredTransactions = useMemo(() => {
    const search = filters.search.trim().toLowerCase();
    return list.rows.filter((transaction) => {
      const date = createdDate(transaction);
      const matchesPeriod = (!filters.from || date >= filters.from) && (!filters.to || date <= filters.to);
      const found = matchesSearch(search, transaction.id, transaction.bookingId, transaction.customerName);
      const matchesLocation = filters.location === "all" || transaction.location === filters.location;
      return matchesPeriod && found && matchesLocation;
    });
  }, [list.rows, filters]);

  const { tabs, visible } = statusView(filteredTransactions, STATUS_TABS, tab);
  const tabTransactions = visible.sort(
    (first, second) =>
      (sortDirection === "asc" ? 1 : -1) *
      `${first.createdAt}${first.id}`.localeCompare(`${second.createdAt}${second.id}`),
  );
  const { pageCount, currentPage, items: pageTransactions } = pageView(tabTransactions, page);

  const awaitingAmount = allTransactionRecords
    .filter((transaction) => transaction.status === "unpaid")
    .reduce((total, transaction) => total + transaction.amount, 0);
  const last30Start = shiftIsoDate(today, -29);
  const prev30Start = shiftIsoDate(today, -59);
  const sumAmount = (list) => list.reduce((total, transaction) => total + transaction.amount, 0);
  const paidLast30 = paidBetween(allTransactionRecords, last30Start, today);
  const paidPrev30 = paidBetween(allTransactionRecords, prev30Start, shiftIsoDate(last30Start, -1));
  const receivedLast30 = sumAmount(paidLast30);
  const receivedTrend = percentChange(receivedLast30, sumAmount(paidPrev30));
  const currentMinutes = averagePayMinutes(paidLast30);
  const averageMinutes = currentMinutes == null ? "–" : Math.round(currentMinutes);
  const payTimeTrend = percentChange(currentMinutes, averagePayMinutes(paidPrev30));

  function updateFilters(update) {
    setFilters(update);
    setPage(1);
  }

  function changeTab(nextTab) {
    setTab(nextTab);
    setPage(1);
  }

  function exportTransactions() {
    const rows = tabTransactions;
    downloadCsv(`transaksi-golfzon-${today}.csv`, CSV_COLUMNS, rows);
  }

  async function openBooking(transaction) {
    setDetailTransaction(null);
    setBookingError("");
    try {
      setDetailBooking(await fetchBookingDetail(transaction.bookingId));
    } catch (loadError) {
      setBookingError(`Booking ${transaction.bookingId} gagal dimuat: ${loadError.message}`);
    }
  }

  return (
    <section className="page-content list-page" aria-labelledby="payment-title">
      <PageHeader
        actionLabel="Ekspor transaksi"
        id="payment-title"
        onAction={exportTransactions}
        title="Payment"
      />

      <DataState error={error} loading={loading && !list.rows.length} onRetry={reload} />
      {bookingError && (
        <p className="data-state data-state--error" role="alert">
          {bookingError}
        </p>
      )}

      <DataState error={recent.error} loading={recent.loading} onRetry={recent.reload} />
      {!recent.error && !recent.loading && (
        <div className="metric-grid summary-grid" aria-label="Ringkasan pembayaran">
          <MetricCard
            icon="wallet"
            label="Menunggu pembayaran"
            prefix="Rp"
            size="large"
            value={formatNumber(awaitingAmount)}
          />
          <MetricCard
            icon="cash"
            label="Diterima 30 hari terakhir"
            prefix="Rp"
            size="large"
            trend={receivedTrend}
            trendLabel="Dibanding 30 hari sebelumnya"
            value={formatNumber(receivedLast30)}
          />
          <MetricCard
            higherIsBetter={false}
            icon="timer"
            label="Waktu bayar 30 hari terakhir"
            size="large"
            trend={payTimeTrend}
            trendLabel="30 hari terakhir dibanding 30 hari sebelumnya"
            unit="menit"
            value={averageMinutes}
          />
        </div>
      )}

      <section className="list-section list-section--card" aria-labelledby="transactions-title">
        <h2 className="visually-hidden" id="transactions-title">
          Transaksi website
        </h2>
        <PaymentFilters
          filters={filters}
          fixedOutlet={fixedBookingOutlet(user)}
          locations={locations}
          max={today}
          min={windowStart}
          onChange={updateFilters}
          presets={presets}
        />
        {truncated && (
          <p className="list-truncated" role="status">
            Rentang ini berisi {formatNumber(list.total)} transaksi; yang ditampilkan{" "}
            {formatNumber(list.rows.length)} terbaru. Persempit tanggal untuk melihat sisanya.
          </p>
        )}
        <StatusTabs label="Status pembayaran" onChange={changeTab} tabs={tabs} value={tab} />
        <TransactionsTable
          onDetail={setDetailTransaction}
          onSort={() => setSortDirection((current) => (current === "asc" ? "desc" : "asc"))}
          sortDirection={sortDirection}
          transactions={pageTransactions}
        />
        <Pagination
          label="Halaman daftar transaksi"
          onChange={setPage}
          page={currentPage}
          pageCount={pageCount}
        />
      </section>

      <TransactionDetailDialog
        onBooking={openBooking}
        onClose={() => setDetailTransaction(null)}
        transaction={detailTransaction}
      />
      <BookingDetailDialog booking={detailBooking} onClose={() => setDetailBooking(null)} />
    </section>
  );
}
