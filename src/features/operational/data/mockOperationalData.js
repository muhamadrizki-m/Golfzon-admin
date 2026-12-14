export const initialDateRange = {
  from: "2026-10-01",
  to: "2026-10-31",
};

export const bookingRecords = [
  {
    id: "SIM-26041",
    customerName: "Nama simulasi 01",
    location: "Golfzon Wijaya",
    room: "GDR private room",
    playDate: "2026-10-14",
    startTime: "18:00",
    endTime: "19:00",
    bookingStatus: "completed",
    paymentStatus: "paid",
    history: [
      { time: "17:20", label: "Booking dibuat" },
      { time: "17:42", label: "Pembayaran QRIS berhasil" },
      { time: "19:04", label: "Sesi bermain selesai" },
    ],
  },
  {
    id: "SIM-26042",
    customerName: "Nama simulasi 02",
    location: "Golfzon Ritz-Carlton",
    room: "GDR open bay",
    playDate: "2026-10-14",
    startTime: "19:00",
    endTime: "20:00",
    bookingStatus: "pending",
    paymentStatus: "unpaid",
    history: [
      { time: "18:10", label: "Booking dibuat" },
      { time: "18:11", label: "Menunggu pembayaran QRIS" },
    ],
  },
  {
    id: "SIM-26043",
    customerName: "Nama simulasi 03",
    location: "Golfzon Wijaya",
    room: "GDR private room",
    playDate: "2026-10-15",
    startTime: "10:00",
    endTime: "11:00",
    bookingStatus: "cancelled",
    paymentStatus: "expired",
    history: [
      { time: "09:12", label: "Booking dibuat" },
      { time: "09:27", label: "Waktu pembayaran QRIS habis" },
    ],
  },
];

export const transactionRecords = [
  {
    id: "TRX-SIM-081",
    bookingId: "SIM-26041",
    amount: 1200000,
    method: "QRIS",
    status: "paid",
    paidAt: "2026-10-14T17:42:00+07:00",
    expiresAt: null,
    createdAt: "2026-10-14T17:20:00+07:00",
    source: "web",
  },
  {
    id: "TRX-SIM-082",
    bookingId: "SIM-26042",
    amount: 1200000,
    method: "QRIS",
    status: "unpaid",
    paidAt: null,
    expiresAt: null,
    createdAt: "2026-10-14T18:10:00+07:00",
    source: "web",
  },
  {
    id: "TRX-SIM-083",
    bookingId: "SIM-26043",
    amount: 1200000,
    method: "QRIS",
    status: "expired",
    paidAt: null,
    expiresAt: "2026-10-15T09:27:00+07:00",
    createdAt: "2026-10-15T09:12:00+07:00",
    source: "web",
  },
];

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
