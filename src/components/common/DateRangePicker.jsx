import { useEffect, useRef, useState } from "react";

const WEEKDAYS = ["Min", "Sen", "Sel", "Rab", "Kam", "Jum", "Sab"];
const monthFormatter = new Intl.DateTimeFormat("id-ID", { month: "long", year: "numeric", timeZone: "UTC" });
const fieldFormatter = new Intl.DateTimeFormat("id-ID", {
  day: "2-digit",
  month: "short",
  year: "numeric",
  timeZone: "UTC",
});

const pad = (value) => String(value).padStart(2, "0");
const toIso = (year, month, day) => `${year}-${pad(month + 1)}-${pad(day)}`;
const parseIso = (iso) => {
  const [year, month, day] = iso.split("-").map(Number);
  return { year, month: month - 1, day };
};
const formatField = (iso) => fieldFormatter.format(new Date(`${iso}T00:00:00Z`));

function buildCalendar(year, month) {
  const firstWeekday = new Date(Date.UTC(year, month, 1)).getUTCDay();
  const cells = [];
  for (let index = 0; index < 42; index += 1) {
    const date = new Date(Date.UTC(year, month, 1 - firstWeekday + index));
    cells.push({
      iso: toIso(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()),
      day: date.getUTCDate(),
      inMonth: date.getUTCMonth() === month,
    });
  }
  return cells;
}

export default function DateRangePicker({
  from,
  to,
  onChange,
  min,
  max,
  presets = [],
  allowWholeMonth = false,
  fromLabel = "Dari",
  toLabel = "Sampai",
  showLabels = false,
}) {
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState("from");
  const [hovered, setHovered] = useState("");
  const anchor = parseIso(from || to || max || min);
  const [view, setView] = useState({ year: anchor.year, month: anchor.month });
  const rootRef = useRef(null);

  useEffect(() => {
    if (!open) return undefined;
    function handlePointer(event) {
      if (!rootRef.current?.contains(event.target)) setOpen(false);
    }
    function handleKey(event) {
      if (event.key === "Escape") setOpen(false);
    }
    document.addEventListener("pointerdown", handlePointer);
    document.addEventListener("keydown", handleKey);
    return () => {
      document.removeEventListener("pointerdown", handlePointer);
      document.removeEventListener("keydown", handleKey);
    };
  }, [open]);

  function openPicker(field) {
    const target = parseIso((field === "to" ? to || from : from || to) || max || min);
    setView({ year: target.year, month: target.month });
    setEditing(field);
    setOpen(true);
  }

  function shiftMonth(step) {
    setView((current) => {
      const date = new Date(Date.UTC(current.year, current.month + step, 1));
      return { year: date.getUTCFullYear(), month: date.getUTCMonth() };
    });
  }

  function isDisabled(iso) {
    return (min && iso < min) || (max && iso > max);
  }

  function pickDate(iso) {
    if (isDisabled(iso)) return;
    if (editing === "from" || !from) {
      onChange({ from: iso, to: to && to >= iso ? to : iso });
      setEditing("to");
      return;
    }
    if (iso < from) onChange({ from: iso, to: from });
    else onChange({ from, to: iso });
    setOpen(false);
  }

  function selectViewedMonth() {
    onChange({
      from: min && firstOfView < min ? min : firstOfView,
      to: max && lastOfView > max ? max : lastOfView,
    });
    setOpen(false);
  }

  function applyPreset(preset) {
    const range = preset.range();
    onChange({
      from: min && range.from < min ? min : range.from,
      to: max && range.to > max ? max : range.to,
    });
    setOpen(false);
  }

  const cells = buildCalendar(view.year, view.month);
  const previewTo = editing === "to" && from && hovered && hovered >= from ? hovered : to;
  const firstOfView = toIso(view.year, view.month, 1);
  const lastOfView = toIso(
    view.year,
    view.month,
    new Date(Date.UTC(view.year, view.month + 1, 0)).getUTCDate(),
  );
  const canGoBack = !min || firstOfView > min;
  const canGoForward = !max || lastOfView < max;
  const activePreset = presets.find((preset) => {
    const range = preset.range();
    return range.from === from && range.to === to;
  });

  return (
    <div className="date-range" ref={rootRef}>
      <div className="filter-field">
        {showLabels && (
          <span aria-hidden="true" className="filter-label">
            {fromLabel}
          </span>
        )}
        <button
          aria-expanded={open && editing === "from"}
          aria-haspopup="dialog"
          aria-label={`${fromLabel}: ${from ? formatField(from) : "belum dipilih"}`}
          className={`date-range-field${open && editing === "from" ? " is-active" : ""}`}
          onClick={() => openPicker("from")}
          type="button"
        >
          <span className={from ? "date-range-value" : "date-range-placeholder"}>
            {from ? formatField(from) : fromLabel}
          </span>
          <svg aria-hidden="true" fill="none" viewBox="0 0 24 24">
            <path d="m7 10 5 5 5-5" stroke="currentColor" strokeLinecap="round" strokeWidth="2" />
          </svg>
        </button>
      </div>
      <div className="filter-field">
        {showLabels && (
          <span aria-hidden="true" className="filter-label">
            {toLabel}
          </span>
        )}
        <button
          aria-expanded={open && editing === "to"}
          aria-haspopup="dialog"
          aria-label={`${toLabel}: ${to ? formatField(to) : "belum dipilih"}`}
          className={`date-range-field${open && editing === "to" ? " is-active" : ""}`}
          onClick={() => openPicker("to")}
          type="button"
        >
          <span className={to ? "date-range-value" : "date-range-placeholder"}>
            {to ? formatField(to) : toLabel}
          </span>
          <svg aria-hidden="true" fill="none" viewBox="0 0 24 24">
            <path d="m7 10 5 5 5-5" stroke="currentColor" strokeLinecap="round" strokeWidth="2" />
          </svg>
        </button>
      </div>

      {open && (
        <div
          aria-label="Pilih rentang tanggal"
          className={`date-range-popover${editing === "to" ? " date-range-popover--to" : ""}`}
          role="dialog"
        >
          <div className="calendar-header">
            <button
              aria-label="Bulan sebelumnya"
              disabled={!canGoBack}
              onClick={() => shiftMonth(-1)}
              type="button"
            >
              ‹
            </button>
            {allowWholeMonth ? (
              <button
                className="calendar-title"
                onClick={selectViewedMonth}
                title="Pilih seluruh bulan ini"
                type="button"
              >
                {monthFormatter.format(new Date(Date.UTC(view.year, view.month, 1)))}
              </button>
            ) : (
              <strong className="calendar-title">
                {monthFormatter.format(new Date(Date.UTC(view.year, view.month, 1)))}
              </strong>
            )}
            <button
              aria-label="Bulan berikutnya"
              disabled={!canGoForward}
              onClick={() => shiftMonth(1)}
              type="button"
            >
              ›
            </button>
          </div>
          <div className="calendar-grid" onMouseLeave={() => setHovered("")}>
            {WEEKDAYS.map((weekday) => (
              <span className="calendar-weekday" key={weekday}>
                {weekday}
              </span>
            ))}
            {cells.map((cell) => {
              const inRange = from && previewTo && cell.iso >= from && cell.iso <= previewTo;
              const isEdge = cell.iso === from || cell.iso === previewTo;
              const classes = [
                "calendar-day",
                cell.inMonth ? "" : "is-outside",
                inRange ? "is-in-range" : "",
                cell.iso === from ? "is-range-start" : "",
                cell.iso === previewTo ? "is-range-end" : "",
                isEdge ? "is-edge" : "",
              ]
                .filter(Boolean)
                .join(" ");
              return (
                <button
                  aria-label={formatField(cell.iso)}
                  aria-pressed={isEdge}
                  className={classes}
                  disabled={isDisabled(cell.iso)}
                  key={cell.iso}
                  onClick={() => pickDate(cell.iso)}
                  onMouseEnter={() => setHovered(cell.iso)}
                  type="button"
                >
                  <span>{cell.day}</span>
                </button>
              );
            })}
          </div>
          {presets.length > 0 && (
            <div className="calendar-presets">
              {presets.map((preset) => (
                <button
                  aria-pressed={activePreset === preset}
                  key={preset.label}
                  onClick={() => applyPreset(preset)}
                  type="button"
                >
                  {preset.label}
                </button>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
