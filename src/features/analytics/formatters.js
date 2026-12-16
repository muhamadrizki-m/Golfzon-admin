import { formatMoney } from "../operational/utils/dateAndMoney.js";

export const decimal = (value, digits = 2) =>
  value === null || value === undefined || Number.isNaN(Number(value))
    ? "–"
    : Number(value).toLocaleString("id-ID", { maximumFractionDigits: digits, minimumFractionDigits: digits });
export const money = (value) =>
  value === null || value === undefined ? "–" : formatMoney(Math.round(value));
// Large rupiah amounts as "Rp 14,4 miliar" (as in the Streamlit dashboard).
export const moneyShort = (value) => {
  if (value === null || value === undefined) return "–";
  if (Math.abs(value) >= 1e9) return `Rp ${decimal(value / 1e9, 1)} miliar`;
  if (Math.abs(value) >= 1e6) return `Rp ${decimal(value / 1e6, 1)} juta`;
  return money(value);
};
// "GradientBoosting" -> "Gradient Boosting" so long model names can wrap.
export const modelName = (name = "") => name.replace(/([a-z])([A-Z])/g, "$1 $2");
export const hourLabel = (hour) => `${String(hour).padStart(2, "0")}:00`;
export const formatDayName = (isoDate) =>
  new Date(`${isoDate}T00:00:00+07:00`).toLocaleDateString("id-ID", {
    weekday: "long",
    day: "numeric",
    month: "long",
    timeZone: "Asia/Jakarta",
  });
