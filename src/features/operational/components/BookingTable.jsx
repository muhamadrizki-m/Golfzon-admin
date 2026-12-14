import { bookingStatusLabels, paymentStatusLabels } from "../data/mockOperationalData.js";
import { formatDate } from "../utils/dateAndMoney.js";

export default function BookingTable({ bookings, selectedId, onSelect }) {
  if (bookings.length === 0) {
    return (
      <div className="empty-state">
        <strong>Tidak ada booking yang cocok</strong>
        <p>Ubah rentang tanggal atau filter untuk melihat data contoh lainnya.</p>
      </div>
    );
  }

  return (
    <div className="table-scroll">
      <table className="data-table booking-table">
        <thead>
          <tr>
            <th scope="col">Booking</th>
            <th scope="col">Pelanggan</th>
            <th scope="col">Lokasi</th>
            <th scope="col">Tanggal</th>
            <th scope="col">Jam bermain</th>
            <th scope="col">Pembayaran</th>
          </tr>
        </thead>
        <tbody>
          {bookings.map((booking) => (
            <tr className={selectedId === booking.id ? "selected-row" : ""} key={booking.id}>
              <td>
                <button
                  aria-label={`Tampilkan detail booking ${booking.id}`}
                  aria-pressed={selectedId === booking.id}
                  className="booking-select"
                  onClick={() => onSelect(booking.id)}
                  type="button"
                >
                  {booking.id}
                </button>
                <span className="table-secondary">
                  {bookingStatusLabels[booking.bookingStatus] || booking.bookingStatus}
                </span>
              </td>
              <td>{booking.customerName}</td>
              <td>{booking.location}</td>
              <td>{formatDate(booking.playDate)}</td>
              <td>{booking.startTime}–{booking.endTime} WIB</td>
              <td>
                <span className={`status-label status-${booking.paymentStatus}`}>
                  {paymentStatusLabels[booking.paymentStatus] || booking.paymentStatus}
                </span>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
