import { useEffect, useRef } from "react";

// Native <dialog> with a title bar and close button. Escape closes it via onClose.
// size: "large" (forms) or "small" (confirmations).
export default function Modal({ open, title, onClose, children, size = "large" }) {
  const ref = useRef(null);
  useEffect(() => {
    const dialog = ref.current;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  return (
    <dialog
      aria-labelledby="app-modal-title"
      className={`faq-modal faq-modal--${size}`}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      ref={ref}
    >
      {open && (
        <>
          <div className="cs-dialog-heading">
            <h2 id="app-modal-title">{title}</h2>
            <button aria-label="Tutup" className="dialog-close" onClick={onClose} type="button">
              <svg aria-hidden="true" fill="none" viewBox="0 0 24 24">
                <path d="m7 7 10 10M17 7 7 17" stroke="currentColor" strokeLinecap="round" strokeWidth="2" />
              </svg>
            </button>
          </div>
          {children}
        </>
      )}
    </dialog>
  );
}
