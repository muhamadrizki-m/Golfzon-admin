import { copyText } from "../../utils/copyText.js";
import { CopyIcon, CheckIcon } from "./ActionIcons.jsx";
import { useEffect, useState } from "react";

export default function CopyButton({ text, label }) {
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!copied) return undefined;
    const timer = window.setTimeout(() => setCopied(false), 1500);
    return () => window.clearTimeout(timer);
  }, [copied]);

  async function copy() {
    setCopied(await copyText(text));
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
