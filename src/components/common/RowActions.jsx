import { useEffect, useRef, useState } from "react";

export default function RowActions({
  primaryLabel,
  primaryAriaLabel,
  onPrimary,
  menuLabel,
  items = [],
  variant,
}) {
  const [open, setOpen] = useState(false);
  const [position, setPosition] = useState(null);
  const rootRef = useRef(null);
  const moreRef = useRef(null);

  useEffect(() => {
    if (!open) return undefined;
    function handlePointer(event) {
      if (!rootRef.current?.contains(event.target)) setOpen(false);
    }
    function handleKey(event) {
      if (event.key === "Escape") setOpen(false);
    }
    function close() {
      setOpen(false);
    }
    document.addEventListener("pointerdown", handlePointer);
    document.addEventListener("keydown", handleKey);
    window.addEventListener("scroll", close, true);
    window.addEventListener("resize", close);
    return () => {
      document.removeEventListener("pointerdown", handlePointer);
      document.removeEventListener("keydown", handleKey);
      window.removeEventListener("scroll", close, true);
      window.removeEventListener("resize", close);
    };
  }, [open]);

  // The table scrolls sideways, so the menu is placed with fixed coordinates
  // to avoid being clipped by it.
  function toggleMenu() {
    if (open) {
      setOpen(false);
      return;
    }
    const rect = moreRef.current.getBoundingClientRect();
    const opensUp = window.innerHeight - rect.bottom < 150;
    setPosition({
      right: Math.max(8, window.innerWidth - rect.right),
      ...(opensUp ? { bottom: window.innerHeight - rect.top + 4 } : { top: rect.bottom + 4 }),
    });
    setOpen(true);
  }

  return (
    <div className={`row-actions${variant === "plain" ? " row-actions--plain" : ""}`} ref={rootRef}>
      {primaryLabel && (
        <button aria-label={primaryAriaLabel} className="row-action-link" onClick={onPrimary} type="button">
          {primaryLabel}
        </button>
      )}
      {items.length > 0 && (
        <>
          <button
            aria-expanded={open}
            aria-haspopup="menu"
            aria-label={menuLabel}
            className="row-action-more"
            onClick={toggleMenu}
            ref={moreRef}
            type="button"
          >
            <svg aria-hidden="true" viewBox="0 0 24 24">
              <circle cx="6" cy="12" r="1.7" />
              <circle cx="12" cy="12" r="1.7" />
              <circle cx="18" cy="12" r="1.7" />
            </svg>
          </button>
          {open && (
            <div className="row-action-menu" role="menu" style={position}>
              {items.map((item) => (
                <button
                  key={item.label}
                  onClick={() => {
                    setOpen(false);
                    item.onSelect();
                  }}
                  role="menuitem"
                  type="button"
                >
                  {item.label}
                </button>
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
}
