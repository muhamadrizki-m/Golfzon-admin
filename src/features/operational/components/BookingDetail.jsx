import { bookingStatusLabels, paymentStatusLabels } from "../data/statusLabels.js";
import { formatDate, formatMoney, formatTime } from "../utils/dateAndMoney.js";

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
      <p className="detail-eyebrow">Rincian booking</p>
      <h2 id="booking-detail-title">{booking.id}</h2>
      <div className={`detail-payment detail-${booking.paymentStatus}`}>
        Pembayaran {paymentStatusLabels[booking.paymentStatus]?.toLowerCase() || booking.paymentStatus}
        {booking.paymentStatus === "expired" ? " · waktu QRIS habis" : ""}
      </div>

      <dl className="detail-list">
        <div><dt>Pelanggan</dt><dd>{booking.customerName}</dd></div>
        {booking.customerEmail && <div><dt>Email</dt><dd>{booking.customerEmail}</dd></div>}
        {booking.customerPhone && <div><dt>Telepon</dt><dd>{booking.customerPhone}</dd></div>}
        <div><dt>Lokasi</dt><dd>{booking.location}</dd></div>
        <div><dt>Ruang</dt><dd>{booking.room}</dd></div>
        <div><dt>Tanggal</dt><dd>{formatDate(booking.playDate)}</dd></div>
        <div><dt>Jam bermain</dt><dd>{booking.startTime}–{booking.endTime} WIB</dd></div>
        {booking.playersCount ? <div><dt>Pemain</dt><dd>{booking.playersCount} orang</dd></div> : null}
        <div><dt>Nominal</dt><dd>{formatMoney(booking.amount)}</dd></div>
        {booking.createdAt && <div><dt>Dipesan</dt><dd>{formatDate(booking.createdAt)} · {formatTime(booking.createdAt)} WIB</dd></div>}
        {booking.checkedInAt && <div><dt>Check-in</dt><dd>{formatDate(booking.checkedInAt)} · {formatTime(booking.checkedInAt)} WIB</dd></div>}
        <div>
          <dt>Status booking</dt>
          <dd>{bookingStatusLabels[booking.bookingStatus] || booking.bookingStatus}</dd>
        </div>
      </dl>

      <div className="booking-history">
        <h3>Riwayat status</h3>
        {!booking.history && <p className="detail-muted">Memuat riwayat…</p>}
        {booking.historyError && <p className="detail-muted">Riwayat gagal dimuat.</p>}
        {booking.history?.length === 0 && !booking.historyError && <p className="detail-muted">Belum ada riwayat.</p>}
        <ol>
          {(booking.history || []).map((item, index) => (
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
