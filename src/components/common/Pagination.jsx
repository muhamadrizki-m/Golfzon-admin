import { useState } from "react";

function getPageItems(page, pageCount) {
  if (pageCount <= 7) return Array.from({ length: pageCount }, (_, index) => index + 1);
  const items = [1];
  const start = Math.max(2, page - 1);
  const end = Math.min(pageCount - 1, page + 1);
  if (start > 2) items.push("start-gap");
  for (let current = start; current <= end; current += 1) items.push(current);
  if (end < pageCount - 1) items.push("end-gap");
  items.push(pageCount);
  return items;
}

export default function Pagination({ page, pageCount, onChange, label = "Navigasi halaman" }) {
  const [draft, setDraft] = useState("");
  if (pageCount <= 1) return null;

  function goTo(target) {
    const next = Math.min(pageCount, Math.max(1, target));
    if (next !== page) onChange(next);
  }

  function submitDraft(event) {
    event.preventDefault();
    const target = Number.parseInt(draft, 10);
    if (Number.isFinite(target)) goTo(target);
    setDraft("");
  }

  return (
    <nav aria-label={label} className="pagination">
      <button
        aria-label="Halaman sebelumnya"
        className="pagination-arrow"
        disabled={page === 1}
        onClick={() => goTo(page - 1)}
        type="button"
      >
        ←
      </button>
      {getPageItems(page, pageCount).map((item) =>
        typeof item === "number" ? (
          <button
            aria-current={item === page ? "page" : undefined}
            className="pagination-page"
            key={item}
            onClick={() => goTo(item)}
            type="button"
          >
            {item}
          </button>
        ) : (
          <span aria-hidden="true" className="pagination-gap" key={item}>
            …
          </span>
        ),
      )}
      <button
        aria-label="Halaman berikutnya"
        className="pagination-arrow"
        disabled={page === pageCount}
        onClick={() => goTo(page + 1)}
        type="button"
      >
        →
      </button>
      <form className="pagination-jump" onSubmit={submitDraft}>
        <input
          aria-label="Lompat ke halaman"
          inputMode="numeric"
          max={pageCount}
          min="1"
          onChange={(event) => setDraft(event.target.value)}
          type="number"
          value={draft}
        />
        <span>Halaman</span>
      </form>
    </nav>
  );
}
