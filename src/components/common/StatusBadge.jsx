const TONES = {
  completed: "success",
  paid: "success",
  confirmed: "info",
  pending: "warning",
  unpaid: "warning",
  no_show: "neutral",
  cancelled: "danger",
  expired: "danger",
  failed: "danger",
};

export default function StatusBadge({ status, label }) {
  return <span className={`status-badge status-badge--${TONES[status] || "neutral"}`}>{label || status}</span>;
}
