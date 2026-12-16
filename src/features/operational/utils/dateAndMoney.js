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

export function getJakartaToday() {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Jakarta",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date());
  const part = (type) => parts.find((item) => item.type === type).value;
  return `${part("year")}-${part("month")}-${part("day")}`;
}

export function formatLongDate(dateValue) {
  return new Intl.DateTimeFormat("id-ID", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "Asia/Jakarta",
  }).format(new Date(`${dateValue}T00:00:00+07:00`));
}

export function getMonthOptions(year) {
  const formatter = new Intl.DateTimeFormat("id-ID", { month: "long", timeZone: "UTC" });
  return Array.from({ length: 12 }, (_, index) => ({
    value: String(index + 1).padStart(2, "0"),
    label: formatter.format(new Date(Date.UTC(year, index, 1))),
  }));
}

export function shiftIsoDate(isoDate, days) {
  const date = new Date(`${isoDate}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

// "20.11.2026", or "Hari ini" for today's date (Asia/Jakarta).
export function formatShortDate(dateValue) {
  if (!dateValue) return "—";
  const iso = dateValue.slice(0, 10);
  if (iso === getJakartaToday()) return "Hari ini";
  const [year, month, day] = iso.split("-");
  return `${day}.${month}.${year}`;
}

export function formatNumber(amount) {
  return new Intl.NumberFormat("id-ID").format(amount);
}

// Percentage change from previous to current; null when there is no base.
export function percentChange(current, previous) {
  if (!previous) return null;
  return ((current - previous) / previous) * 100;
}
