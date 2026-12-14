import { bookingStatusLabels, paymentStatusLabels } from "../data/mockOperationalData.js";
import { formatDate } from "../utils/dateAndMoney.js";

export default function BookingDetail({ booking }) {
  if (!booking) {
    return (
      <aside className="booking-detail empty-detail">
        <p>Pilih booking untuk melihat rincian.</p>
      </aside>
    );
  }

  return (
    <aside className="booking-detail" aria-labelledby="booking-detail-title">
      <p className="detail-eyebrow">Rincian · data contoh</p>
      <h2 id="booking-detail-title">{booking.id}</h2>
      <div className={`detail-payment detail-${booking.paymentStatus}`}>
        Pembayaran {paymentStatusLabels[booking.paymentStatus]?.toLowerCase() || booking.paymentStatus}
        {booking.paymentStatus === "expired" ? " · waktu QRIS habis" : ""}
      </div>

      <dl className="detail-list">
        <div><dt>Pelanggan</dt><dd>{booking.customerName}</dd></div>
        <div><dt>Lokasi</dt><dd>{booking.location}</dd></div>
        <div><dt>Ruang</dt><dd>{booking.room}</dd></div>
        <div><dt>Tanggal</dt><dd>{formatDate(booking.playDate)}</dd></div>
        <div><dt>Jam bermain</dt><dd>{booking.startTime}–{booking.endTime} WIB</dd></div>
        <div>
          <dt>Status booking</dt>
          <dd>{bookingStatusLabels[booking.bookingStatus] || booking.bookingStatus}</dd>
        </div>
      </dl>

      <div className="booking-history">
        <h3>Riwayat status</h3>
        <ol>
          {booking.history.map((item, index) => (
            <li key={`${booking.id}-${item.time}-${index}`}>
              <time>{item.time}</time>
              <span>{item.label}</span>
            </li>
          ))}
        </ol>
      </div>
    </aside>
  );
}
