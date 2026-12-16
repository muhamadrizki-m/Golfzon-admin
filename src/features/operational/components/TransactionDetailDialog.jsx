import { useEffect, useRef } from "react";
import StatusBadge from "../../../components/common/StatusBadge.jsx";
import { paymentStatusLabels } from "../data/statusLabels.js";
import { formatDate, formatMoney, formatTime } from "../utils/dateAndMoney.js";

const formatDateTime = (value) => (value ? `${formatDate(value)} · ${formatTime(value)} WIB` : "—");

export default function TransactionDetailDialog({ transaction, onClose, onBooking }) {
  const dialogRef = useRef(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (transaction && !dialog.open) dialog.showModal();
    if (!transaction && dialog.open) dialog.close();
  }, [transaction]);

  return (
    <dialog
      aria-labelledby="transaction-detail-title"
      className="booking-detail-dialog"
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onClick={(event) => {
        if (event.target === dialogRef.current) onClose();
      }}
      ref={dialogRef}
    >
      {transaction && (
        <div className="booking-detail-dialog-body">
          <button
            aria-label="Tutup detail transaksi"
            className="dialog-close"
            onClick={onClose}
            type="button"
          >
            <svg aria-hidden="true" fill="none" viewBox="0 0 24 24">
              <path d="m7 7 10 10M17 7 7 17" stroke="currentColor" strokeLinecap="round" strokeWidth="2" />
            </svg>
          </button>
          <section className="booking-detail">
            <p className="detail-eyebrow">Transaksi {transaction.method}</p>
            <h2 id="transaction-detail-title">{transaction.id}</h2>
            <div className="detail-amount">
              <strong>{formatMoney(transaction.amount)}</strong>
              <StatusBadge label={paymentStatusLabels[transaction.status]} status={transaction.status} />
            </div>
            <dl className="detail-list">
              <div>
                <dt>Booking</dt>
                <dd>{transaction.bookingId}</dd>
              </div>
              {transaction.providerId && (
                <div>
                  <dt>ID Midtrans</dt>
                  <dd>{transaction.providerId}</dd>
                </div>
              )}
              <div>
                <dt>Pelanggan</dt>
                <dd>{transaction.customerName}</dd>
              </div>
              <div>
                <dt>Lokasi</dt>
                <dd>{transaction.location}</dd>
              </div>
              <div>
                <dt>Ruang</dt>
                <dd>{transaction.room}</dd>
              </div>
              <div>
                <dt>Metode</dt>
                <dd>{transaction.method}</dd>
              </div>
              <div>
                <dt>Dibuat</dt>
                <dd>{formatDateTime(transaction.createdAt)}</dd>
              </div>
              <div>
                <dt>Dibayar</dt>
                <dd>{formatDateTime(transaction.paidAt)}</dd>
              </div>
              {transaction.status !== "paid" && transaction.expiresAt && (
                <div>
                  <dt>Kedaluwarsa</dt>
                  <dd>{formatDateTime(transaction.expiresAt)}</dd>
                </div>
              )}
            </dl>
            <button className="detail-secondary-action" onClick={() => onBooking(transaction)} type="button">
              Lihat booking {transaction.bookingId}
            </button>
          </section>
        </div>
      )}
    </dialog>
  );
}
