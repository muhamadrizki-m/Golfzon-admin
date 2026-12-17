import { SearchIcon } from "../../components/common/ActionIcons.jsx";
import { useEffect, useMemo, useRef, useState } from "react";
import DataState from "../../components/common/DataState.jsx";
import MetricCard from "../../components/common/MetricCard.jsx";
import StatusTabs from "../../components/common/StatusTabs.jsx";
import { formatNumber } from "../operational/utils/dateAndMoney.js";
import {
  STATUS_LABELS,
  claimTicket,
  markTicketRead,
  reopenTicket,
  releaseTicketClaim,
  sendReply,
  updateStatus,
  useTicket,
  useTickets,
} from "./data/supportApi.js";

const TZ = "Asia/Jakarta";
const WAITING_LABELS = { cs: "Menunggu balasan CS", customer: "Menunggu balasan pelanggan" };
const STATUS_TONES = { open: "info", in_progress: "warning", resolved: "success" };

function dayKey(value) {
  return new Date(value).toLocaleDateString("en-CA", { timeZone: TZ });
}

function formatClock(value) {
  return new Date(value).toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit", timeZone: TZ });
}

function formatDayLabel(value) {
  const key = dayKey(value);
  const today = dayKey(new Date());
  const yesterday = dayKey(new Date(Date.now() - 86400000));
  if (key === today) return "Hari ini";
  if (key === yesterday) return "Kemarin";
  return new Date(value).toLocaleDateString("id-ID", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: TZ,
  });
}

// "14.02" today, "Kemarin", or "12 Des" for older messages.
function formatListTime(value) {
  if (!value) return "";
  const label = formatDayLabel(value);
  if (label === "Hari ini") return formatClock(value);
  if (label === "Kemarin") return label;
  return new Date(value).toLocaleDateString("id-ID", { day: "numeric", month: "short", timeZone: TZ });
}

function initials(name) {
  const parts = (name || "").trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return "?";
  return (parts[0][0] + (parts[1]?.[0] || "")).toUpperCase();
}

const customerLabel = (ticket) => ticket.customer_name || ticket.customer_email || "Pelanggan tamu";

function StatusPill({ status }) {
  return (
    <span className={`cs-status cs-status--${STATUS_TONES[status] || "neutral"}`}>
      {STATUS_LABELS[status] || status}
    </span>
  );
}

const CLOSED_BY_LABELS = { customer: "Ditutup pelanggan", agent: "Diselesaikan CS" };

function formatDateTime(value) {
  const label = formatDayLabel(value);
  return `${label === "Hari ini" || label === "Kemarin" ? label : formatListTime(value)}, ${formatClock(value)}`;
}

function ThumbIcon({ up }) {
  return (
    <svg aria-hidden="true" className="cs-thumb-icon" fill="none" viewBox="0 0 24 24">
      <g transform={up ? undefined : "rotate(180 12 12)"}>
        <path d="M7.5 10.5v9H5a1 1 0 0 1-1-1v-7a1 1 0 0 1 1-1z" fill="currentColor" />
        <path
          d="M7.5 10.5 11 4.2a1.6 1.6 0 0 1 3 .9l-.6 4.4h5a1.8 1.8 0 0 1 1.8 2.1l-1.2 6.4a1.8 1.8 0 0 1-1.8 1.5H7.5"
          stroke="currentColor"
          strokeLinejoin="round"
          strokeWidth="1.8"
        />
      </g>
    </svg>
  );
}

// 👍 / 👎 / belum menilai, for a closed ticket.
function RatingBadge({ rating, compact = false }) {
  if (rating === true) {
    return (
      <span className="cs-rating cs-rating--up">
        <ThumbIcon up />
        {compact ? "Terbantu" : "Pelanggan merasa terbantu"}
      </span>
    );
  }
  if (rating === false) {
    return (
      <span className="cs-rating cs-rating--down">
        <ThumbIcon up={false} />
        {compact ? "Tidak terbantu" : "Pelanggan merasa belum terbantu"}
      </span>
    );
  }
  return (
    <span className="cs-rating cs-rating--none">
      {compact ? "Belum dinilai" : "Pelanggan belum memberi penilaian"}
    </span>
  );
}

// System note at the end of a closed conversation: who closed it, why, and the customer's rating.
function ClosureNote({ ticket }) {
  let title = "Ringkasan penutupan · penutup tidak tercatat";
  if (ticket.closed_by === "customer") title = "Ringkasan penutupan · ditutup oleh pelanggan";
  else if (ticket.closed_by === "agent")
    title = `Ringkasan penutupan · diselesaikan oleh ${ticket.closed_by_name || "Customer Service"}`;

  return (
    <div className={`cs-closure cs-closure--${ticket.closed_by || "unknown"}`} role="note">
      <p className="cs-closure-title">
        <strong>{title}</strong>
        {ticket.closed_at && <time dateTime={ticket.closed_at}>{formatDateTime(ticket.closed_at)}</time>}
      </p>
      {!ticket.closed_by && <p className="cs-closure-detail">Penutup tiket tidak tercatat (tiket lama).</p>}
      {ticket.resolution_reason && (
        <p className="cs-closure-detail">
          <b>Alasan:</b> {ticket.resolution_reason}
        </p>
      )}
      <div className="cs-closure-rating">
        <RatingBadge rating={ticket.rating} />
        {ticket.rated_at && <time dateTime={ticket.rated_at}>{formatDateTime(ticket.rated_at)}</time>}
      </div>
    </div>
  );
}

function SendIcon() {
  return (
    <svg aria-hidden="true" fill="none" viewBox="0 0 24 24">
      <path
        d="M4.5 12 19.5 4.5 15 19.5l-3-6-7.5-1.5Z"
        stroke="currentColor"
        strokeLinejoin="round"
        strokeWidth="2"
      />
      <path d="m12 13.5 3.5-5" stroke="currentColor" strokeLinecap="round" strokeWidth="2" />
    </svg>
  );
}

// ---------- Ticket list ----------

function TicketInbox({ tickets, emptyMessage, onOpenChat }) {
  if (!tickets.length) {
    return (
      <div className="empty-state">
        <strong>{emptyMessage}</strong>
      </div>
    );
  }

  return (
    <ul className="cs-inbox" aria-label="Daftar tiket pelanggan">
      {tickets.map((ticket) => {
        const customer = customerLabel(ticket);
        const preview = ticket.latest_message || ticket.issue_summary || "Belum ada pesan";
        const unread = ticket.status !== "resolved" && ticket.unread_count > 0;
        return (
          <li key={ticket.ticket_id}>
            <button
              type="button"
              className="cs-thread"
              data-unread={unread}
              aria-haspopup="dialog"
              onClick={() => onOpenChat(ticket)}
            >
              <span aria-hidden="true" className="cs-avatar">
                {initials(customer)}
              </span>
              <span className="cs-thread-body">
                <span className="cs-thread-heading">
                  <strong title={ticket.customer_email || customer}>{customer}</strong>
                  {unread ? (
                    <span className="cs-unread-label">{formatNumber(ticket.unread_count)} belum dibaca</span>
                  ) : (
                    ticket.status !== "resolved" &&
                    ticket.customer_message_count > 0 && <span className="cs-read-label">✓ Dibaca</span>
                  )}
                </span>
                <span className="cs-thread-preview" title={preview}>
                  {preview}
                </span>
                <span className="cs-thread-info">
                  {ticket.ticket_code} · {formatNumber(ticket.message_count || 0)} pesan ·{" "}
                  {ticket.claimed_by_name || "Belum diklaim"}
                </span>
              </span>
              <span className="cs-thread-status">
                <StatusPill status={ticket.status} />
                {ticket.waiting_for && <span>{WAITING_LABELS[ticket.waiting_for]}</span>}
                {ticket.status === "resolved" && (
                  <span className="cs-closed-meta">
                    {CLOSED_BY_LABELS[ticket.closed_by] || "Penutup tidak tercatat"}
                    <RatingBadge compact rating={ticket.rating} />
                  </span>
                )}
              </span>
              <span className="cs-thread-end">
                {ticket.updated_at && (
                  <time dateTime={ticket.updated_at}>{formatListTime(ticket.updated_at)}</time>
                )}
                <span>Buka chat →</span>
              </span>
            </button>
          </li>
        );
      })}
    </ul>
  );
}

// ---------- Conversation ----------

function Message({ message }) {
  // Automatic message: the event as staff see it, and the text the customer received.
  if (message.sender === "system") {
    return (
      <div className="cs-system-message" role="note">
        <p className="cs-system-event">
          <strong>{message.sender_name || "Pesan otomatis"}</strong>
          <time dateTime={message.created_at}>{formatClock(message.created_at)}</time>
        </p>
        <p className="cs-system-text">
          <span>Pesan otomatis ke pelanggan:</span> {message.text}
        </p>
      </div>
    );
  }
  const mine = message.sender === "agent";
  const assistant = message.sender === "assistant";
  return (
    <div className={`cs-message${mine ? " is-agent" : ""}${assistant ? " is-assistant" : ""}`}>
      {!mine && (
        <span className="cs-message-sender">
          {assistant ? "GOLFZON Assist (AI)" : message.sender_name || "Pelanggan"}
        </span>
      )}
      <div className="cs-bubble">{message.text}</div>
      <time className="cs-message-time">{formatClock(message.created_at)}</time>
    </div>
  );
}

function Conversation({ ticketId, onChanged, archive, legacy, onClose }) {
  const { data, error, loading, reload, replace } = useTicket(ticketId, archive && !legacy);
  const ticket = data?.ticket;
  const [draft, setDraft] = useState("");
  const [reasonForm, setReasonForm] = useState(null);
  const [busy, setBusy] = useState(false);
  const [actionError, setActionError] = useState("");
  const scrollRef = useRef(null);
  const lastMarkedRef = useRef(null);
  const messageCount = ticket?.transcript.length || 0;

  // Keep the newest message in view when messages arrive.
  useEffect(() => {
    const node = scrollRef.current;
    if (node) node.scrollTop = node.scrollHeight;
  }, [messageCount, ticketId]);

  useEffect(() => {
    const messageId = ticket?.last_customer_message_id;
    if (archive || !messageId) return undefined;

    function markVisibleMessages() {
      if (document.visibilityState !== "visible" || lastMarkedRef.current === messageId) return;
      lastMarkedRef.current = messageId;
      markTicketRead(ticketId, messageId).catch(() => {
        if (lastMarkedRef.current === messageId) lastMarkedRef.current = null;
      });
    }

    markVisibleMessages();
    document.addEventListener("visibilitychange", markVisibleMessages);
    return () => document.removeEventListener("visibilitychange", markVisibleMessages);
  }, [ticket, ticketId, archive]);

  const groups = useMemo(() => {
    const result = [];
    for (const message of ticket?.transcript || []) {
      const key = dayKey(message.created_at);
      const last = result[result.length - 1];
      if (last?.key === key) last.messages.push(message);
      else result.push({ key, label: formatDayLabel(message.created_at), messages: [message] });
    }
    return result;
  }, [ticket]);

  async function run(action) {
    setBusy(true);
    setActionError("");
    try {
      const response = await action();
      if (response?.moved || (response?.ticket && (response.ticket.status === "resolved") !== archive))
        onClose();
      if (response?.ticket) replace({ ticket: response.ticket });
      onChanged();
      return true;
    } catch (failure) {
      if (failure.status === 409) {
        reload();
        onChanged();
      }
      setActionError(failure.message);
      return false;
    } finally {
      setBusy(false);
    }
  }

  async function submit(event) {
    event?.preventDefault();
    const text = draft.trim();
    if (!text || busy) return;
    if (await run(() => sendReply(ticketId, text))) setDraft("");
  }

  if (!ticket || (ticket.status === "resolved") !== archive) {
    return (
      <div className="cs-chat-state">
        <DataState error={error} loading={loading} onRetry={reload} />
      </div>
    );
  }

  const resolved = ticket.status === "resolved";
  const canReleaseClaim = !resolved && ticket.claimed_by_me;
  const releasing = reasonForm?.action === "release";
  const showReasonForm = !resolved && reasonForm && (!releasing || canReleaseClaim);

  function openReasonForm(action) {
    setActionError("");
    setReasonForm({ action, text: "" });
  }

  async function submitReason(event) {
    event.preventDefault();
    const reason = reasonForm?.text.trim();
    if (!showReasonForm || !reason || busy) return;

    const saved = await run(() =>
      releasing ? releaseTicketClaim(ticketId, reason) : updateStatus(ticketId, "resolved", reason),
    );
    if (saved) setReasonForm(null);
  }

  return (
    <>
      <header className="cs-chat-header">
        <span aria-hidden="true" className="cs-avatar cs-avatar--large">
          {initials(ticket.customer_name || ticket.customer_email)}
        </span>
        <div className="cs-chat-title">
          <strong>{customerLabel(ticket)}</strong>
          <span>
            {ticket.customer_email && ticket.customer_name ? `${ticket.customer_email} · ` : ""}
            {ticket.ticket_code} · {ticket.issue_category}
          </span>
          <span>{ticket.claimed_by_name ? `Diklaim oleh ${ticket.claimed_by_name}` : "Belum diklaim"}</span>
        </div>
        <div className="cs-chat-actions">
          <StatusPill status={ticket.status} />
          {ticket.waiting_for && (
            <span className="cs-waiting-label">{WAITING_LABELS[ticket.waiting_for]}</span>
          )}
          {canReleaseClaim && !showReasonForm && (
            <button
              className="cs-action"
              disabled={busy}
              onClick={() => openReasonForm("release")}
              type="button"
            >
              Lepas claim
            </button>
          )}
          {!resolved && !ticket.claimed_by_name && (
            <button
              className="cs-action"
              disabled={busy}
              onClick={() => run(() => claimTicket(ticketId))}
              type="button"
            >
              Claim tiket
            </button>
          )}
          {ticket.status === "open" && (
            <button
              className="cs-action"
              disabled={busy}
              onClick={() => run(() => updateStatus(ticketId, "in_progress"))}
              type="button"
            >
              Tandai diproses
            </button>
          )}
          {resolved ? (
            <button
              className="cs-action"
              disabled={busy}
              onClick={() => run(() => (legacy ? updateStatus(ticketId, "open") : reopenTicket(ticketId)))}
              type="button"
            >
              Buka lagi
            </button>
          ) : (
            !showReasonForm && (
              <button
                className="cs-action cs-action--primary"
                disabled={busy}
                onClick={() => openReasonForm("resolve")}
                type="button"
              >
                Selesaikan
              </button>
            )
          )}
        </div>
      </header>

      {ticket.issue_summary && (
        <p className="cs-summary">
          <b>Pertanyaan awal:</b> {ticket.issue_summary}
        </p>
      )}

      <div aria-live="polite" className="cs-messages" ref={scrollRef}>
        {groups.map((group) => (
          <section aria-label={group.label} key={group.key}>
            <p className="cs-day">
              <span>{group.label}</span>
            </p>
            {group.messages.map((message) => (
              <Message key={message.id} message={message} />
            ))}
          </section>
        ))}
        {!groups.length && <p className="cs-no-messages">Belum ada pesan di tiket ini.</p>}
        {resolved && <ClosureNote ticket={ticket} />}
      </div>

      {actionError && (
        <p className="cs-error" role="alert">
          {actionError}
        </p>
      )}

      {resolved ? (
        <p className="cs-resolved-note">
          Tiket ini sudah selesai. Klik <b>Buka lagi</b> untuk mengembalikannya ke antrean CS.
        </p>
      ) : showReasonForm ? (
        <form className="cs-composer cs-reason-form" onSubmit={submitReason}>
          <label htmlFor="cs-action-reason">{releasing ? "Alasan lepas claim" : "Alasan penyelesaian"}</label>
          <textarea
            autoFocus
            disabled={busy}
            id="cs-action-reason"
            maxLength={1000}
            onChange={(event) => setReasonForm({ ...reasonForm, text: event.target.value })}
            required
            rows={2}
            value={reasonForm.text}
          />
          <div className="cs-reason-actions">
            <button
              className="cs-action"
              disabled={busy}
              onClick={() => {
                setReasonForm(null);
                setActionError("");
              }}
              type="button"
            >
              Batal
            </button>
            <button className="cs-action" disabled={busy || !reasonForm.text.trim()} type="submit">
              {releasing ? "Konfirmasi lepas claim" : "Konfirmasi selesai"}
            </button>
          </div>
        </form>
      ) : (
        <form className="cs-composer" onSubmit={submit}>
          <textarea
            aria-label="Tulis balasan"
            disabled={busy}
            maxLength={6000}
            onChange={(event) => setDraft(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) submit(event);
            }}
            placeholder="Tulis balasan… (Enter untuk kirim, Shift+Enter untuk baris baru)"
            rows={2}
            value={draft}
          />
          <button
            aria-label="Kirim balasan"
            className="cs-send"
            disabled={busy || !draft.trim()}
            type="submit"
          >
            <SendIcon />
            <span>Kirim</span>
          </button>
        </form>
      )}
    </>
  );
}

function ChatDialog({ ticket, onClose, onChanged, archive, legacy }) {
  const dialogRef = useRef(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (ticket && !dialog.open) dialog.showModal();
    if (!ticket && dialog.open) dialog.close();
  }, [ticket]);

  return (
    <dialog
      aria-labelledby="cs-dialog-title"
      className="cs-dialog"
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
      ref={dialogRef}
    >
      {ticket && (
        <div className="cs-dialog-body">
          <div className="cs-dialog-heading">
            <h2 id="cs-dialog-title">Room chat · {ticket.ticket_code}</h2>
            <button aria-label="Tutup room chat" className="dialog-close" onClick={onClose} type="button">
              <svg aria-hidden="true" fill="none" viewBox="0 0 24 24">
                <path d="m7 7 10 10M17 7 7 17" stroke="currentColor" strokeLinecap="round" strokeWidth="2" />
              </svg>
            </button>
          </div>
          <div className="cs-chat">
            <Conversation
              legacy={legacy}
              archive={archive}
              onClose={onClose}
              key={ticket.ticket_id}
              onChanged={onChanged}
              ticketId={ticket.ticket_id}
            />
          </div>
        </div>
      )}
    </dialog>
  );
}

// ---------- Page ----------

export default function CustomerServicePage({ user, onlyMyClaims = false, archive = false }) {
  const { data, error, loading, reload } = useTickets(
    archive,
    archive && user.jabatan.akses_menu.includes("cs"),
  );
  const tickets = useMemo(() => {
    const allTickets = (data?.tickets || []).filter((ticket) => (ticket.status === "resolved") === archive);
    return onlyMyClaims ? allTickets.filter((ticket) => ticket.claimed_by_me === true) : allTickets;
  }, [data, onlyMyClaims, archive]);
  const [tab, setTab] = useState("all");
  const [query, setQuery] = useState("");
  const [selectedTicket, setSelectedTicket] = useState(null);

  useEffect(() => {
    setSelectedTicket(null);
  }, [onlyMyClaims]);

  const counts = useMemo(
    () => ({
      active: tickets.filter((ticket) => ticket.status !== "resolved").length,
      waitingCs: tickets.filter((ticket) => ticket.waiting_for === "cs").length,
      waitingCustomer: tickets.filter((ticket) => ticket.waiting_for === "customer").length,
      resolved: tickets.filter((ticket) => ticket.status === "resolved").length,
      helpful: tickets.filter((ticket) => ticket.status === "resolved" && ticket.rating === true).length,
      unhelpful: tickets.filter((ticket) => ticket.status === "resolved" && ticket.rating === false).length,
    }),
    [tickets],
  );
  const rated = counts.helpful + counts.unhelpful;
  const resolvedNote = rated
    ? `${Math.round((counts.helpful / rated) * 100)}% terbantu · 👍 ${formatNumber(counts.helpful)} · 👎 ${formatNumber(counts.unhelpful)}`
    : "belum ada penilaian";

  const tabs = [
    { id: "all", label: "Aktif", count: counts.active },
    ...(tickets.some((ticket) => ticket.unread_count != null)
      ? [
          {
            id: "unread",
            label: "Belum dibaca",
            count: tickets.filter((ticket) => ticket.unread_count > 0).length,
          },
        ]
      : []),
    { id: "waiting_cs", label: WAITING_LABELS.cs, count: counts.waitingCs },
    { id: "waiting_customer", label: WAITING_LABELS.customer, count: counts.waitingCustomer },
  ];

  const visible = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return tickets.filter((ticket) => {
      if (tab === "unread" && !(ticket.unread_count > 0)) return false;
      if (tab === "waiting_cs" && ticket.waiting_for !== "cs") return false;
      if (tab === "waiting_customer" && ticket.waiting_for !== "customer") return false;
      if (!needle) return true;
      return [
        ticket.customer_name,
        ticket.customer_email,
        ticket.ticket_code,
        ticket.issue_summary,
        ticket.latest_message,
        ticket.claimed_by_name,
      ].some((value) => value?.toLowerCase().includes(needle));
    });
  }, [tickets, tab, query]);

  let emptyMessage = "Tidak ada tiket di kategori ini";
  if (query.trim()) emptyMessage = "Tidak ada tiket yang cocok";
  else if (onlyMyClaims && tickets.length === 0) emptyMessage = "Belum ada tiket yang Anda klaim";

  const todayKey = dayKey(new Date());
  const todayTickets = tickets.filter((ticket) => dayKey(ticket.created_at) === todayKey).length;

  return (
    <section aria-labelledby="cs-title" className="page-content list-page cs-page">
      <header className="list-page-header">
        <div>
          <h1 id="cs-title">{archive ? "Tiket Selesai" : onlyMyClaims ? "Tiket Saya" : "Monitoring"}</h1>
        </div>
      </header>

      <DataState error={error} loading={loading && !data} onRetry={reload} />

      {data && (
        <>
          <div className="metric-grid summary-grid algo-metrics cs-metrics cs-ticket-metrics">
            {archive ? (
              <>
                {" "}
                <MetricCard
                  icon="check"
                  label="Selesai"
                  note={resolvedNote}
                  size="large"
                  value={formatNumber(counts.resolved)}
                />
                <MetricCard icon="check" label="Terbantu" size="large" value={formatNumber(counts.helpful)} />
                <MetricCard
                  icon="chat"
                  label="Tidak terbantu"
                  size="large"
                  value={formatNumber(counts.unhelpful)}
                />
              </>
            ) : (
              <>
                <MetricCard
                  icon="chat"
                  label={WAITING_LABELS.cs}
                  size="large"
                  value={formatNumber(counts.waitingCs)}
                />
                <MetricCard
                  icon="progress"
                  label={WAITING_LABELS.customer}
                  size="large"
                  value={formatNumber(counts.waitingCustomer)}
                />
                <MetricCard
                  icon="inbox"
                  label="Tiket hari ini"
                  note={`dari ${formatNumber(tickets.length)} tiket`}
                  size="large"
                  value={formatNumber(todayTickets)}
                />
              </>
            )}{" "}
          </div>

          <div className="list-section list-section--card cs-panel cs-inbox-panel">
            <div className="cs-table-filters">
              <label className="cs-search">
                <SearchIcon />
                <input
                  aria-label="Cari tiket"
                  onChange={(event) => setQuery(event.target.value)}
                  placeholder="Cari pelanggan, kode tiket, atau nama CS…"
                  type="search"
                  value={query}
                />
              </label>
              {!archive && <StatusTabs label="Status tiket" onChange={setTab} tabs={tabs} value={tab} />}
            </div>
            <TicketInbox emptyMessage={emptyMessage} onOpenChat={setSelectedTicket} tickets={visible} />
          </div>
        </>
      )}
      <ChatDialog
        legacy={data?.legacy}
        archive={archive}
        onChanged={reload}
        onClose={() => setSelectedTicket(null)}
        ticket={selectedTicket}
      />
    </section>
  );
}
