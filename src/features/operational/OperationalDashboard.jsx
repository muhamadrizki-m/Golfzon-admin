import { useMemo, useState } from "react";
import MetricCard from "../../components/common/MetricCard.jsx";
import SimulationNotice from "../../components/common/SimulationNotice.jsx";
import BookingDetail from "./components/BookingDetail.jsx";
import BookingFilters from "./components/BookingFilters.jsx";
import BookingTable from "./components/BookingTable.jsx";
import TransactionsTable from "./components/TransactionsTable.jsx";
import {
  bookingRecords,
  initialDateRange,
  transactionRecords,
} from "./data/mockOperationalData.js";
import { formatMoney, isDateInRange } from "./utils/dateAndMoney.js";

const defaultFilters = {
  ...initialDateRange,
  search: "",
  location: "all",
  bookingStatus: "all",
  paymentStatus: "all",
};

function getTransactionReferenceDate(transaction) {
  if (transaction.status === "paid") return transaction.paidAt?.slice(0, 10);
  if (transaction.status === "expired") return transaction.expiresAt?.slice(0, 10);
  return transaction.createdAt?.slice(0, 10);
}

export default function OperationalDashboard() {
  const [filters, setFilters] = useState(defaultFilters);
  const [selectedId, setSelectedId] = useState("SIM-26043");

  const filteredBookings = useMemo(() => {
    const search = filters.search.trim().toLowerCase();
    return bookingRecords.filter((booking) => {
      const matchesDate = isDateInRange(booking.playDate, filters.from, filters.to);
      const matchesSearch = !search
        || booking.id.toLowerCase().includes(search)
        || booking.customerName.toLowerCase().includes(search);
      const matchesLocation = filters.location === "all" || booking.location === filters.location;
      const matchesBookingStatus = filters.bookingStatus === "all"
        || booking.bookingStatus === filters.bookingStatus;
      const matchesPaymentStatus = filters.paymentStatus === "all"
        || booking.paymentStatus === filters.paymentStatus;

      return matchesDate && matchesSearch && matchesLocation
        && matchesBookingStatus && matchesPaymentStatus;
    });
  }, [filters]);

  const filteredTransactions = useMemo(() => transactionRecords.filter((transaction) => {
    const referenceDate = getTransactionReferenceDate(transaction);
    return isDateInRange(referenceDate, filters.from, filters.to);
  }), [filters.from, filters.to]);

  const selectedBooking = filteredBookings.find((booking) => booking.id === selectedId)
    || filteredBookings[0]
    || null;
  const completedCount = filteredBookings.filter((booking) => booking.bookingStatus === "completed").length;
  const paidTotal = filteredTransactions
    .filter((transaction) => transaction.status === "paid")
    .reduce((total, transaction) => total + transaction.amount, 0);

  return (
    <section className="page-content" aria-labelledby="operational-title">
      <header className="page-heading">
        <div>
          <h1 id="operational-title">Operasional</h1>
          <p>Pantau booking dan pembayaran melalui website.</p>
        </div>
        <span className="page-context">Data contoh · belum terhubung ke API</span>
      </header>

      <SimulationNotice>
        Angka dan pelanggan pada halaman ini hanya contoh. Data operasional akan berasal dari API Golfzon-Services.
      </SimulationNotice>

      <BookingFilters filters={filters} onChange={setFilters} />

      <div className="metric-grid" aria-label="Ringkasan operasional simulasi">
        <MetricCard label="Booking dalam periode" value={filteredBookings.length} note="Tanggal bermain (play_date)" />
        <MetricCard label="Sesi selesai" value={completedCount} note="Status booking selesai" />
        <MetricCard label="Pembayaran diterima" value={formatMoney(paidTotal)} note="Waktu konfirmasi (paid_at)" />
      </div>

      <div className="operational-grid">
        <section className="booking-list-section" aria-labelledby="booking-list-title">
          <div className="section-heading">
            <div>
              <h2 id="booking-list-title">Jadwal bermain</h2>
              <p>Filter tanggal memakai tanggal sesi bermain.</p>
            </div>
            <span className="section-meta">{filteredBookings.length} contoh</span>
          </div>
          <BookingTable
            bookings={filteredBookings}
            onSelect={setSelectedId}
            selectedId={selectedBooking?.id}
          />
        </section>

        <BookingDetail booking={selectedBooking} />
      </div>

      <TransactionsTable transactions={filteredTransactions} />
      <p className="page-footnote">
        Booking difilter dengan play_date. Ringkasan pembayaran berhasil memakai paid_at; transaksi kedaluwarsa memakai expires_at sebagai acuan sementara.
      </p>
    </section>
  );
}
