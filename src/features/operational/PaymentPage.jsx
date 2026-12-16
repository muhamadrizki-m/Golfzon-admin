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
import { fetchBookingDetail, fetchPayments, uniqueLocations, useRangeData } from "./data/operationalApi.js";
import { paymentStatusLabels } from "./data/statusLabels.js";
import { formatNumber, getJakartaToday, percentChange, shiftIsoDate } from "./utils/dateAndMoney.js";

const PAGE_SIZE = 15;
const STATUS_TABS = [
  { id: "unpaid", label: "Menunggu", showCount: true, match: (transaction) => transaction.status === "unpaid" },
  { id: "paid", label: "Berhasil", match: (transaction) => transaction.status === "paid" },
  { id: "all", label: "Semua transaksi", match: () => true },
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

export default function PaymentPage() {
  const today = getJakartaToday();
  const presets = useMemo(() => [
    { label: "30 hari terakhir", range: () => ({ from: shiftIsoDate(today, -29), to: today }) },
    { label: "90 hari terakhir", range: () => ({ from: shiftIsoDate(today, -89), to: today }) },
    { label: "60 hari terakhir", range: () => ({ from: shiftIsoDate(today, -59), to: today }) },
    { label: "6 bulan terakhir", range: () => ({ from: shiftIsoDate(today, -182), to: today }) },
  ], [today]);

  const [filters, setFilters] = useState(() => ({
    from: shiftIsoDate(today, -89),
    to: today,
    search: "",
    location: "all",
    status: "all",
  }));
  const [tab, setTab] = useState("all");
  const [page, setPage] = useState(1);
  const [sortDirection, setSortDirection] = useState("desc");
  const [detailTransaction, setDetailTransaction] = useState(null);
  const [detailBooking, setDetailBooking] = useState(null);
  const [bookingError, setBookingError] = useState("");
  // Payments created in the last year; the date filter works inside this window.
  const windowStart = shiftIsoDate(today, -365);
  const { rows: allTransactionRecords, loading, error, reload } = useRangeData(fetchPayments, windowStart, today);
  const locations = useMemo(() => uniqueLocations(allTransactionRecords), [allTransactionRecords]);

  const filteredTransactions = useMemo(() => {
    const search = filters.search.trim().toLowerCase();
    return allTransactionRecords.filter((transaction) => {
      const date = createdDate(transaction);
      const matchesPeriod = (!filters.from || date >= filters.from) && (!filters.to || date <= filters.to);
      const matchesSearch = !search
        || transaction.id.toLowerCase().includes(search)
        || transaction.bookingId.toLowerCase().includes(search)
        || transaction.customerName.toLowerCase().includes(search);
      const matchesLocation = filters.location === "all" || transaction.location === filters.location;
      const matchesStatus = filters.status === "all" || transaction.status === filters.status;
      return matchesPeriod && matchesSearch && matchesLocation && matchesStatus;
    });
  }, [allTransactionRecords, filters]);

  const tabs = STATUS_TABS.map((item) => ({
    ...item,
    count: item.showCount ? filteredTransactions.filter(item.match).length : undefined,
  }));
  const activeTab = STATUS_TABS.find((item) => item.id === tab) || STATUS_TABS[2];
  const tabTransactions = filteredTransactions
    .filter(activeTab.match)
    .sort((first, second) => (sortDirection === "asc" ? 1 : -1)
      * `${first.createdAt}${first.id}`.localeCompare(`${second.createdAt}${second.id}`));
  const pageCount = Math.max(1, Math.ceil(tabTransactions.length / PAGE_SIZE));
  const currentPage = Math.min(page, pageCount);
  const pageTransactions = tabTransactions.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);

  const awaitingAmount = allTransactionRecords
    .filter((transaction) => transaction.status === "unpaid")
    .reduce((total, transaction) => total + transaction.amount, 0);
  const last30Start = shiftIsoDate(today, -29);
  const receivedLast30 = allTransactionRecords
    .filter((transaction) => transaction.status === "paid" && transaction.paidAt.slice(0, 10) >= last30Start)
    .reduce((total, transaction) => total + transaction.amount, 0);
  const prev30Start = shiftIsoDate(today, -59);
  const paidBetween = (from, to) => allTransactionRecords.filter((transaction) => {
    if (transaction.status !== "paid") return false;
    const paidDay = transaction.paidAt.slice(0, 10);
    return paidDay >= from && paidDay <= to;
  });
  const sumAmount = (list) => list.reduce((total, transaction) => total + transaction.amount, 0);
  const averagePayMinutes = (list) => (list.length
    ? list.reduce((total, transaction) => total + (new Date(transaction.paidAt) - new Date(transaction.createdAt)) / 60000, 0) / list.length
    : 0);
  const paidLast30 = paidBetween(last30Start, today);
  const paidPrev30 = paidBetween(prev30Start, shiftIsoDate(last30Start, -1));
  const receivedTrend = percentChange(sumAmount(paidLast30), sumAmount(paidPrev30));
  const paidDurations = allTransactionRecords
    .filter((transaction) => transaction.status === "paid")
    .map((transaction) => (new Date(transaction.paidAt) - new Date(transaction.createdAt)) / 60000);
  const averageMinutes = paidDurations.length
    ? Math.round(paidDurations.reduce((total, minutes) => total + minutes, 0) / paidDurations.length)
    : 0;
  const payTimeTrend = percentChange(averagePayMinutes(paidLast30), averagePayMinutes(paidPrev30));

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

      <DataState error={error} loading={loading && !allTransactionRecords.length} onRetry={reload} />
      {bookingError && <p className="data-state data-state--error" role="alert">{bookingError}</p>}

      <div className="metric-grid summary-grid" aria-label="Ringkasan pembayaran">
        <MetricCard icon="wallet" label="Menunggu pembayaran" prefix="Rp" size="large" value={formatNumber(awaitingAmount)} />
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
          label="Rata-rata waktu bayar"
          size="large"
          trend={payTimeTrend}
          trendLabel="30 hari terakhir dibanding 30 hari sebelumnya"
          unit="menit"
          value={averageMinutes}
        />
      </div>

      <section className="list-section list-section--card" aria-labelledby="transactions-title">
        <h2 className="visually-hidden" id="transactions-title">Transaksi website</h2>
        <PaymentFilters filters={filters} locations={locations} max={today} min={windowStart} onChange={updateFilters} presets={presets} />
        <StatusTabs label="Status pembayaran" onChange={changeTab} tabs={tabs} value={tab} />
        <TransactionsTable
          onDetail={setDetailTransaction}
          onSort={() => setSortDirection((current) => (current === "asc" ? "desc" : "asc"))}
          sortDirection={sortDirection}
          transactions={pageTransactions}
        />
        <Pagination label="Halaman daftar transaksi" onChange={setPage} page={currentPage} pageCount={pageCount} />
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
