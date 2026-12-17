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

export const bookingStageLabels = {
  pending: "Menunggu",
  confirmed: "Terkonfirmasi",
  checked_in: "Check in",
  completed: "Selesai",
  no_show: "No show",
  cancelled: "Dibatalkan",
};

function sessionTimes({ playDate, startTime, durationHours }) {
  const start = Date.parse(playDate + "T" + startTime + ":00+07:00");
  return { start, end: Number(durationHours) > 0 ? start + Number(durationHours) * 3600000 : NaN };
}

// The database sets booking_status = 'completed' at check-in (trigger
// complete_booking_after_checkin), so attendance decides Check in vs Selesai.
export function bookingStage(
  { bookingStatus, paymentStatus, checkedInAt, checkedOutAt, playDate, startTime, durationHours },
  now = Date.now(),
) {
  if (bookingStatus === "cancelled") return "cancelled";
  if (bookingStatus === "no_show") return "no_show";
  if (checkedOutAt) return "completed";
  if (checkedInAt) return "checked_in";
  if (bookingStatus === "completed") return "completed";
  if (paymentStatus === "paid")
    return now >= sessionTimes({ playDate, startTime, durationHours }).end ? "no_show" : "confirmed";
  return "pending";
}

// Why a confirmed booking cannot be checked in right now, or null when it can.
export function checkInBlocker(booking, today, now = Date.now()) {
  const { playDate } = booking;
  const { start, end } = sessionTimes(booking);
  if (now >= end) return "Sesi sudah berakhir.";
  if (now >= start && now < end) return null;
  if (now < start - 15 * 60000) return "Check-in dibuka 15 menit sebelum sesi dimulai.";
  if (playDate > today) return "Check-in bisa dilakukan pada tanggal main.";
  if (playDate < today) return "Tanggal main sudah lewat.";
  return null;
}
