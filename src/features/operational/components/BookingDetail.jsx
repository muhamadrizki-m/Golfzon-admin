import { useState } from "react";
import StatusBadge from "../../../components/common/StatusBadge.jsx";
import { checkInBooking, checkOutBooking } from "../data/operationalApi.js";
import { bookingStageLabels, checkInBlocker, paymentStatusLabels } from "../data/statusLabels.js";
import { formatDate, formatMoney, formatTime, getJakartaToday } from "../utils/dateAndMoney.js";

// Check in a paid booking on its play date (before the session ends), and
// check it out when the session is over.
function AttendanceActions({ booking, onUpdated }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [confirming, setConfirming] = useState(false);

  let action = null;
  if (booking.stage === "confirmed") {
    action = { label: "Check in", run: checkInBooking, hint: checkInBlocker(booking, getJakartaToday()) };
  } else if (booking.stage === "checked_in") {
    action = { label: "Check out", run: checkOutBooking, hint: null };
  }
  if (!action) return null;

  async function submit() {
    setBusy(true);
    setError("");
    try {
      onUpdated(await action.run(booking.id));
      setConfirming(false);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="attendance-actions">
      {!confirming ? (
        <button
          className="primary-pill"
          disabled={Boolean(action.hint)}
          onClick={() => setConfirming(true)}
          type="button"
        >
          {action.label}
        </button>
      ) : (
        <div className="attendance-confirm">
          <span>
            {action.label} booking {booking.id} sekarang?
          </span>
          <button
            className="row-action-link"
            disabled={busy}
            onClick={() => setConfirming(false)}
            type="button"
          >
            Batal
          </button>
          <button className="primary-pill" disabled={busy} onClick={submit} type="button">
            {busy ? "Menyimpan…" : `Ya, ${action.label.toLowerCase()}`}
          </button>
        </div>
      )}
      {action.hint && <p className="attendance-hint">{action.hint}</p>}
      {error && (
        <p className="attendance-error" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}

export default function BookingDetail({ booking, onUpdated }) {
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
      <StatusBadge label={bookingStageLabels[booking.stage]} status={booking.stage} />
      {onUpdated && <AttendanceActions booking={booking} onUpdated={onUpdated} />}
      <div className={`detail-payment detail-${booking.paymentStatus}`}>
        Pembayaran {paymentStatusLabels[booking.paymentStatus]?.toLowerCase() || booking.paymentStatus}
        {booking.paymentStatus === "expired" ? " · waktu QRIS habis" : ""}
      </div>

      {booking.needsReview && (
        <p role="alert">
          Dana diterima untuk reservasi yang tidak aktif. Periksa transaksi di Midtrans sebelum
          menindaklanjuti.
        </p>
      )}
      <dl className="detail-list">
        <div>
          <dt>Pelanggan</dt>
          <dd>{booking.customerName}</dd>
        </div>
        {booking.customerEmail && (
          <div>
            <dt>Email</dt>
            <dd>{booking.customerEmail}</dd>
          </div>
        )}
        {booking.customerPhone && (
          <div>
            <dt>Telepon</dt>
            <dd>{booking.customerPhone}</dd>
          </div>
        )}
        <div>
          <dt>Lokasi</dt>
          <dd>{booking.location}</dd>
        </div>
        <div>
          <dt>Ruang</dt>
          <dd>{booking.room}</dd>
        </div>
        <div>
          <dt>Tanggal</dt>
          <dd>{formatDate(booking.playDate)}</dd>
        </div>
        <div>
          <dt>Jam bermain</dt>
          <dd>
            {booking.startTime}–{booking.endTime} WIB
          </dd>
        </div>
        {booking.playersCount ? (
          <div>
            <dt>Pemain</dt>
            <dd>{booking.playersCount} orang</dd>
          </div>
        ) : null}
        <div>
          <dt>Nominal</dt>
          <dd>{formatMoney(booking.amount)}</dd>
        </div>
        {booking.createdAt && (
          <div>
            <dt>Dipesan</dt>
            <dd>
              {formatDate(booking.createdAt)} · {formatTime(booking.createdAt)} WIB
            </dd>
          </div>
        )}
        {booking.checkedInAt && (
          <div>
            <dt>Check-in</dt>
            <dd>
              {formatDate(booking.checkedInAt)} · {formatTime(booking.checkedInAt)} WIB
            </dd>
          </div>
        )}
        {booking.checkedOutAt && (
          <div>
            <dt>Check-out</dt>
            <dd>
              {formatDate(booking.checkedOutAt)} · {formatTime(booking.checkedOutAt)} WIB
            </dd>
          </div>
        )}
      </dl>

      <div className="booking-history">
        <h3>Riwayat status</h3>
        {!booking.history && <p className="detail-muted">Memuat riwayat…</p>}
        {booking.historyError && <p className="detail-muted">Riwayat gagal dimuat.</p>}
        {booking.history?.length === 0 && !booking.historyError && (
          <p className="detail-muted">Belum ada riwayat.</p>
        )}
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
