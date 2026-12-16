import { useEffect, useRef } from "react";
import { useBookingDetail } from "../data/operationalApi.js";
import BookingDetail from "./BookingDetail.jsx";

export default function BookingDetailDialog({ booking: selectedBooking, onClose, onChanged }) {
  const dialogRef = useRef(null);
  const [booking, setBooking] = useBookingDetail(selectedBooking);

  function handleUpdated(updated) {
    setBooking(updated);
    onChanged?.();
  }

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (selectedBooking && !dialog.open) dialog.showModal();
    if (!selectedBooking && dialog.open) dialog.close();
  }, [selectedBooking]);

  function handleBackdropClick(event) {
    if (event.target === dialogRef.current) onClose();
  }

  return (
    <dialog
      aria-labelledby="booking-detail-title"
      className="booking-detail-dialog"
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onClick={handleBackdropClick}
      ref={dialogRef}
    >
      {booking && (
        <div className="booking-detail-dialog-body">
          <button aria-label="Tutup detail booking" className="dialog-close" onClick={onClose} type="button">
            <svg aria-hidden="true" fill="none" viewBox="0 0 24 24">
              <path d="m7 7 10 10M17 7 7 17" stroke="currentColor" strokeLinecap="round" strokeWidth="2" />
            </svg>
          </button>
          <BookingDetail booking={booking} onUpdated={handleUpdated} />
        </div>
      )}
    </dialog>
  );
}
