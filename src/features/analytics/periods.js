import { shiftIsoDate } from "../operational/utils/dateAndMoney.js";

// ---------- Ringkasan operasional ----------

export const REPORT_PERIODS = [
  { value: "all", label: "Semua" },
  { value: "day", label: "Harian" },
  { value: "month", label: "Bulanan" },
  { value: "year", label: "Tahunan" },
];
export const COMPARE_LABELS = { day: "hari sebelumnya", month: "bulan sebelumnya", year: "tahun sebelumnya" };
const MONTH_SHORT = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"];

function lastDayOfMonth(month) {
  const [year, monthNumber] = month.split("-").map(Number);
  return `${month}-${String(new Date(Date.UTC(year, monthNumber, 0)).getUTCDate()).padStart(2, "0")}`;
}

function shiftMonth(month, delta) {
  const [year, monthNumber] = month.split("-").map(Number);
  const shifted = new Date(Date.UTC(year, monthNumber - 1 + delta, 1));
  return `${shifted.getUTCFullYear()}-${String(shifted.getUTCMonth() + 1).padStart(2, "0")}`;
}

// Turns the report period picker into the date_from/date_to the API expects.
export function reportRange(period, day, month, year) {
  if (period === "day" && day) return { date_from: day, date_to: day };
  if (period === "month" && month) return { date_from: `${month}-01`, date_to: lastDayOfMonth(month) };
  if (period === "year" && year) return { date_from: `${year}-01-01`, date_to: `${year}-12-31` };
  return {};
}

// The period just before the selected one, used for the up/down badges.
export function previousRange(period, day, month, year) {
  if (period === "day" && day) return reportRange("day", shiftIsoDate(day, -1));
  if (period === "month" && month) return reportRange("month", null, shiftMonth(month, -1));
  if (period === "year" && year) return reportRange("year", null, null, String(Number(year) - 1));
  return null;
}

export { percentChange } from "../operational/utils/dateAndMoney.js";

export const monthLabel = (month) => {
  const [year, monthNumber] = month.split("-");
  return `${MONTH_SHORT[Number(monthNumber) - 1]} ${year.slice(2)}`;
};
