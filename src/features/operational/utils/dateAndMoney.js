export function formatDate(dateValue) {
  if (!dateValue) return "Belum tersedia";
  const date = /^\d{4}-\d{2}-\d{2}$/.test(dateValue)
    ? new Date(dateValue + "T00:00:00+07:00")
    : new Date(dateValue);
  return new Intl.DateTimeFormat("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    timeZone: "Asia/Jakarta",
  }).format(date);
}

export function formatTime(dateValue) {
  if (!dateValue) return "Belum dibayar";
  return new Intl.DateTimeFormat("id-ID", {
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "Asia/Jakarta",
  }).format(new Date(dateValue));
}

export function formatMoney(amount) {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(amount);
}

export function isDateInRange(dateValue, from, to) {
  if (!dateValue) return false;
  return (!from || dateValue >= from) && (!to || dateValue <= to);
}
