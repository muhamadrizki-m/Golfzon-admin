export const bookingStatusLabels = {
  completed: "Selesai",
  confirmed: "Terkonfirmasi",
  pending: "Menunggu",
  cancelled: "Dibatalkan",
  no_show: "Tidak hadir",
};

export const paymentStatusLabels = {
  paid: "Berhasil",
  unpaid: "Menunggu",
  expired: "Kedaluwarsa",
  failed: "Gagal",
  cancelled: "Dibatalkan",
};

// What the admin sees for a booking, from its status, payment and attendance:
// Menunggu = not paid yet, Terkonfirmasi = paid, Check in = checked in and still
// playing, Selesai = checked out (or completed), No show = paid but nobody checked
// in within NO_SHOW_GRACE_MINUTES of the start, Dibatalkan = cancelled.
const NO_SHOW_GRACE_MINUTES = 15;

export const bookingStageLabels = {
  pending: "Menunggu",
  confirmed: "Terkonfirmasi",
  checked_in: "Check in",
  completed: "Selesai",
  no_show: "No show",
  cancelled: "Dibatalkan",
};

// The server marks no-shows every 30 seconds; checking the clock here as well keeps
// the list right in between.
function pastNoShowDeadline(playDate, startTime, now) {
  if (!playDate || !startTime) return false;
  const start = Date.parse(`${playDate}T${startTime}:00+07:00`);
  return Number.isFinite(start) && now >= start + NO_SHOW_GRACE_MINUTES * 60_000;
}

// The database sets booking_status = 'completed' at check-in (trigger
// complete_booking_after_checkin), so attendance decides Check in vs Selesai.
export function bookingStage(
  { bookingStatus, paymentStatus, checkedInAt, checkedOutAt, playDate, startTime },
  now = Date.now(),
) {
  if (bookingStatus === "cancelled") return "cancelled";
  if (bookingStatus === "no_show") return "no_show";
  if (checkedOutAt) return "completed";
  if (checkedInAt) return "checked_in";
  if (bookingStatus === "completed") return "completed";
  if (paymentStatus === "paid") return pastNoShowDeadline(playDate, startTime, now) ? "no_show" : "confirmed";
  return "pending";
}

// Why a confirmed booking cannot be checked in right now, or null when it can.
export function checkInBlocker({ playDate }, today) {
  if (playDate > today) return "Check-in bisa dilakukan pada tanggal main.";
  if (playDate < today) return "Tanggal main sudah lewat.";
  return null;
}
