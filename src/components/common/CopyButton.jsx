import { useEffect, useState } from "react";

function CopyIcon() {
  return (
    <svg aria-hidden="true" fill="none" viewBox="0 0 24 24">
      <rect height="12" rx="2" stroke="currentColor" strokeWidth="1.8" width="11" x="9" y="8" />
      <path d="M15 5.5V5a1.5 1.5 0 0 0-1.5-1.5h-8A1.5 1.5 0 0 0 4 5v9.5A1.5 1.5 0 0 0 5.5 16H6" stroke="currentColor" strokeLinecap="round" strokeWidth="1.8" />
    </svg>
  );
}

function CheckIcon() {
  return (
    <svg aria-hidden="true" fill="none" viewBox="0 0 24 24">
      <path d="m5.5 12.5 4 4 9-9" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.2" />
    </svg>
  );
}

export default function CopyButton({ text, label }) {
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!copied) return undefined;
    const timer = window.setTimeout(() => setCopied(false), 1500);
    return () => window.clearTimeout(timer);
  }, [copied]);

  // Older or locked-down browsers refuse the Clipboard API; fall back to a
  // hidden textarea and execCommand so the copy still works there.
  function copyWithTextarea() {
    const textarea = document.createElement("textarea");
    textarea.value = text;
    textarea.setAttribute("readonly", "");
    textarea.style.position = "fixed";
    textarea.style.opacity = "0";
    document.body.appendChild(textarea);
    textarea.select();
    let ok = false;
    try {
      ok = document.execCommand("copy");
    } catch {
      ok = false;
    }
    textarea.remove();
    if (ok) setCopied(true);
  }

  function copy() {
    if (!navigator.clipboard) {
      copyWithTextarea();
      return;
    }
    navigator.clipboard.writeText(text).then(() => setCopied(true)).catch(copyWithTextarea);
  }

  return (
    <button
      aria-label={copied ? `${text} disalin` : label}
      className={`copy-button${copied ? " is-copied" : ""}`}
      onClick={copy}
      title={copied ? "Tersalin" : label}
      type="button"
    >
      {copied ? <CheckIcon /> : <CopyIcon />}
    </button>
  );
}
