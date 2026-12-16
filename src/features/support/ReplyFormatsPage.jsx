import { useEffect, useMemo, useState } from "react";
import StatusTabs from "../../components/common/StatusTabs.jsx";
import { REPLY_TEMPLATES, TEMPLATE_CATEGORIES } from "./data/replyTemplates.js";

const NAME_KEY = "gz-cs-format-name";
const CATEGORY_LABELS = Object.fromEntries(TEMPLATE_CATEGORIES.map((category) => [category.id, category.label]));
const TOKEN_PATTERN = /(\{[a-z_]+\}|\[[^\]]+\])/g;

// "Selamat pagi/siang/sore/malam" for the current time in Jakarta.
function greetingNow() {
  const hour = Number(new Date().toLocaleString("en-US", { hour: "numeric", hourCycle: "h23", timeZone: "Asia/Jakarta" }));
  if (hour >= 4 && hour < 11) return "Selamat pagi";
  if (hour >= 11 && hour < 15) return "Selamat siang";
  if (hour >= 15 && hour < 18) return "Selamat sore";
  return "Selamat malam";
}

// Splits a template into plain text, automatic fields (filled) and manual [fields].
function fillTemplate(text, values) {
  return text.split(TOKEN_PATTERN).filter(Boolean).map((part) => {
    if (part.startsWith("{")) {
      const key = part.slice(1, -1);
      return { type: "auto", text: values[key] ?? part };
    }
    if (part.startsWith("[")) return { type: "manual", text: part };
    return { type: "text", text: part };
  });
}

async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    // Clipboard API unavailable or refused: fall back to a hidden textarea.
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
    return ok;
  }
}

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

function SearchIcon() {
  return (
    <svg aria-hidden="true" fill="none" viewBox="0 0 24 24">
      <circle cx="11" cy="11" r="6.5" stroke="currentColor" strokeWidth="2" />
      <path d="m16 16 4 4" stroke="currentColor" strokeLinecap="round" strokeWidth="2" />
    </svg>
  );
}

function TemplateCard({ template, values }) {
  const [state, setState] = useState("idle");
  const parts = useMemo(() => fillTemplate(template.text, values), [template.text, values]);
  const finalText = parts.map((part) => part.text).join("");
  const manualCount = parts.filter((part) => part.type === "manual").length;

  useEffect(() => {
    if (state === "idle") return undefined;
    const timer = window.setTimeout(() => setState("idle"), 1800);
    return () => window.clearTimeout(timer);
  }, [state]);

  async function copy() {
    setState((await copyText(finalText)) ? "copied" : "failed");
  }

  return (
    <article className="cs-format-card">
      <header className="cs-format-card-head">
        <div>
          <span className="cs-format-category">{CATEGORY_LABELS[template.category]}</span>
          <h2>{template.title}</h2>
        </div>
        <button
          aria-label={state === "copied" ? `${template.title} disalin` : `Salin ${template.title}`}
          className={`cs-format-copy${state === "copied" ? " is-copied" : ""}`}
          onClick={copy}
          type="button"
        >
          {state === "copied" ? <CheckIcon /> : <CopyIcon />}
          {state === "copied" ? "Tersalin" : state === "failed" ? "Gagal, coba lagi" : "Salin"}
        </button>
      </header>
      <p className="cs-format-text">
        {parts.map((part, index) => (
          part.type === "text"
            ? part.text
            : (
              <mark
                className={`cs-format-field cs-format-field--${part.type}`}
                key={index}
                title={part.type === "manual" ? "Isi sendiri sebelum dikirim" : "Terisi otomatis"}
              >
                {part.text}
              </mark>
            )
        ))}
      </p>
      {manualCount > 0 && (
        <p className="cs-format-hint">Ganti {manualCount} isian bertanda kuning sebelum dikirim.</p>
      )}
    </article>
  );
}

export default function ReplyFormatsPage({ user }) {
  const defaultName = user?.nama || "";
  const [agentName, setAgentName] = useState(() => {
    try {
      return window.localStorage.getItem(NAME_KEY) || defaultName;
    } catch {
      return defaultName;
    }
  });
  const [customerName, setCustomerName] = useState("");
  const [category, setCategory] = useState("all");
  const [query, setQuery] = useState("");
  const [greeting, setGreeting] = useState(greetingNow);

  // Keep "Selamat pagi/siang/..." right when the page stays open for hours.
  useEffect(() => {
    const timer = window.setInterval(() => setGreeting(greetingNow()), 60000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    try {
      if (agentName.trim() && agentName.trim() !== defaultName) window.localStorage.setItem(NAME_KEY, agentName.trim());
      else window.localStorage.removeItem(NAME_KEY);
    } catch {
      // Storage may be unavailable; the name still works for this visit.
    }
  }, [agentName, defaultName]);

  const values = useMemo(() => ({
    salam: greeting,
    nama_cs: agentName.trim() || "Customer Service GOLFZON",
    pelanggan: customerName.trim() || "Kak",
    outlet: user?.outlet?.nama || "GOLFZON",
  }), [agentName, customerName, greeting, user]);

  const tabs = [
    { id: "all", label: "Semua", count: REPLY_TEMPLATES.length },
    ...TEMPLATE_CATEGORIES.map((item) => ({
      ...item,
      count: REPLY_TEMPLATES.filter((template) => template.category === item.id).length,
    })),
  ];

  const visible = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return REPLY_TEMPLATES.filter((template) => {
      if (category !== "all" && template.category !== category) return false;
      if (!needle) return true;
      return `${template.title} ${template.text}`.toLowerCase().includes(needle);
    });
  }, [category, query]);

  return (
    <section aria-labelledby="cs-format-title" className="page-content list-page cs-page cs-format-page">
      <header className="list-page-header">
        <div>
          <h1 id="cs-format-title">Format Balasan</h1>
          <p className="algo-page-description">
            Template balasan siap pakai. Nama Anda terisi otomatis, tinggal klik <b>Salin</b> lalu tempel di room chat.
          </p>
        </div>
      </header>

      <div className="list-section list-section--card cs-format-settings">
        <label className="cs-format-input">
          <span>Nama Anda di balasan</span>
          <input
            maxLength={60}
            onChange={(event) => setAgentName(event.target.value)}
            placeholder={defaultName || "Nama CS"}
            type="text"
            value={agentName}
          />
          {agentName.trim() !== defaultName && defaultName && (
            <button className="row-action-link" onClick={() => setAgentName(defaultName)} type="button">
              Pakai nama akun ({defaultName})
            </button>
          )}
        </label>
        <label className="cs-format-input">
          <span>Nama pelanggan <i>(opsional)</i></span>
          <input
            maxLength={60}
            onChange={(event) => setCustomerName(event.target.value)}
            placeholder="Kosongkan untuk memakai “Kak”"
            type="text"
            value={customerName}
          />
        </label>
        <div className="cs-format-legend" aria-label="Keterangan warna">
          <span><mark className="cs-format-field cs-format-field--auto">Biru</mark> terisi otomatis</span>
          <span><mark className="cs-format-field cs-format-field--manual">[Kuning]</mark> isi sendiri</span>
          <span>Salam saat ini: <b>{greeting}</b></span>
        </div>
      </div>

      <div className="list-section list-section--card cs-format-list">
        <div className="cs-table-filters">
          <label className="cs-search">
            <SearchIcon />
            <input
              aria-label="Cari format"
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Cari format, misalnya booking atau refund…"
              type="search"
              value={query}
            />
          </label>
          <StatusTabs label="Kategori format" onChange={setCategory} tabs={tabs} value={category} />
        </div>

        {visible.length ? (
          <div className="cs-format-grid">
            {visible.map((template) => <TemplateCard key={template.id} template={template} values={values} />)}
          </div>
        ) : (
          <div className="empty-state"><strong>Tidak ada format yang cocok</strong></div>
        )}
      </div>
    </section>
  );
}
