import DeleteActions from "../../components/common/DeleteActions.jsx";
import { useCallback, useEffect, useMemo, useState } from "react";
import DataState from "../../components/common/DataState.jsx";
import Modal from "../../components/common/Modal.jsx";
import { apiRequest } from "../../services/apiClient.js";

// FAQ shown on the customer Help Desk (table m_support_faqs).
const BASE = "/app/admin/support/faqs";
const LIMITS = { category: 60, question: 300, answer: 3000 };
const EMPTY_FORM = { category: "", question: "", answer: "", is_active: true };
const TZ = "Asia/Jakarta";

function formatUpdated(value) {
  if (!value) return "—";
  return new Date(value).toLocaleString("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: TZ,
  });
}

function Icon({ path }) {
  return (
    <svg aria-hidden="true" fill="none" viewBox="0 0 24 24">
      <path d={path} stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" />
    </svg>
  );
}

const ICONS = {
  up: "m6.5 14.5 5.5-5.5 5.5 5.5",
  down: "m6.5 9.5 5.5 5.5 5.5-5.5",
  plus: "M12 5.5v13M5.5 12h13",
  search: "M16 16l4 4M11 17.5a6.5 6.5 0 1 1 0-13 6.5 6.5 0 0 1 0 13Z",
  close: "m7 7 10 10M17 7 7 17",
};

function useFaqs() {
  const [state, setState] = useState({ faqs: null, error: null, loading: true });
  const load = useCallback(async () => {
    setState((current) => ({ ...current, loading: true }));
    try {
      const { faqs } = await apiRequest(BASE);
      setState({ faqs, error: null, loading: false });
    } catch (error) {
      setState((current) => ({ ...current, error, loading: false }));
    }
  }, []);
  useEffect(() => {
    load();
  }, [load]);
  const replace = useCallback((faqs) => setState({ faqs, error: null, loading: false }), []);
  return { ...state, reload: load, replace };
}

function FaqEditor({ faq, categories, onClose, onSaved }) {
  const [form, setForm] = useState(() =>
    faq
      ? { category: faq.category, question: faq.question, answer: faq.answer, is_active: faq.is_active }
      : EMPTY_FORM,
  );
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const changed =
    !faq || ["category", "question", "answer", "is_active"].some((key) => form[key] !== faq[key]);

  function update(key, value) {
    setForm((current) => ({ ...current, [key]: value }));
  }

  async function submit(event) {
    event.preventDefault();
    if (saving) return;
    setSaving(true);
    setError("");
    const body = {
      category: form.category.trim(),
      question: form.question.trim(),
      answer: form.answer.trim(),
      is_active: form.is_active,
    };
    try {
      const response = faq
        ? await apiRequest(`${BASE}/${faq.faq_id}`, { method: "PATCH", body })
        : await apiRequest(BASE, { method: "POST", body });
      onSaved(response.faq, faq ? "updated" : "created");
    } catch (failure) {
      setError(failure.message);
      setSaving(false);
    }
  }

  return (
    <form className="faq-form" onSubmit={submit}>
      <div className="faq-form-body">
        <label className="faq-field">
          <span>Kategori</span>
          <input
            list="faq-category-options"
            maxLength={LIMITS.category}
            onChange={(event) => update("category", event.target.value)}
            placeholder="Pilih atau ketik kategori baru, mis. Booking"
            required
            value={form.category}
          />
          <datalist id="faq-category-options">
            {categories.map((category) => (
              <option key={category} value={category} />
            ))}
          </datalist>
        </label>

        <label className="faq-field">
          <span>
            Pertanyaan{" "}
            <small>
              {form.question.length}/{LIMITS.question}
            </small>
          </span>
          <input
            maxLength={LIMITS.question}
            onChange={(event) => update("question", event.target.value)}
            placeholder="Mis. Bagaimana cara memesan sesi bermain?"
            required
            value={form.question}
          />
        </label>

        <label className="faq-field">
          <span>
            Jawaban{" "}
            <small>
              {form.answer.length}/{LIMITS.answer}
            </small>
          </span>
          <textarea
            maxLength={LIMITS.answer}
            onChange={(event) => update("answer", event.target.value)}
            placeholder="Tulis jawaban yang jelas dan langsung ke langkah yang perlu dilakukan pelanggan."
            required
            rows={7}
            value={form.answer}
          />
        </label>

        <label className="faq-switch">
          <input
            checked={form.is_active}
            onChange={(event) => update("is_active", event.target.checked)}
            type="checkbox"
          />
          <span aria-hidden="true" className="faq-switch-track">
            <span />
          </span>
          <span>
            <b>Tampilkan di Help Desk</b>
            <small>Matikan untuk menyembunyikan FAQ dari pelanggan tanpa menghapusnya.</small>
          </span>
        </label>

        {(form.question.trim() || form.answer.trim()) && (
          <section aria-label="Pratinjau" className="faq-preview">
            <p className="faq-preview-label">Pratinjau di Help Desk</p>
            <strong>{form.question.trim() || "Pertanyaan"}</strong>
            <p>{form.answer.trim() || "Jawaban"}</p>
          </section>
        )}

        {error && (
          <p className="cs-error faq-form-error" role="alert">
            {error}
          </p>
        )}
      </div>

      <footer className="faq-form-actions">
        <button className="cs-action" disabled={saving} onClick={onClose} type="button">
          Batal
        </button>
        <button className="cs-action cs-action--primary" disabled={saving || !changed} type="submit">
          {saving ? "Menyimpan…" : faq ? "Simpan perubahan" : "Tambah FAQ"}
        </button>
      </footer>
    </form>
  );
}

function DeleteConfirm({ faq, onClose, onDeleted, onHide }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function remove() {
    setBusy(true);
    setError("");
    try {
      await apiRequest(`${BASE}/${faq.faq_id}`, { method: "DELETE" });
      onDeleted(faq);
    } catch (failure) {
      setError(failure.message);
      setBusy(false);
    }
  }

  return (
    <div className="faq-confirm">
      <p>
        FAQ berikut akan <b>dihapus permanen</b> dan tidak bisa dikembalikan:
      </p>
      <blockquote>{faq.question}</blockquote>
      {faq.is_active && (
        <p className="faq-confirm-hint">
          Hanya ingin menyembunyikannya dari pelanggan?{" "}
          <button className="row-action-link" disabled={busy} onClick={() => onHide(faq)} type="button">
            Sembunyikan saja
          </button>
        </p>
      )}
      <DeleteActions busy={busy} error={error} onClose={onClose} remove={remove} />
    </div>
  );
}

export default function FaqManagementPage() {
  const { faqs, error, loading, reload, replace } = useFaqs();
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("");
  const [statusTab, setStatusTab] = useState("all");
  const [editing, setEditing] = useState(null); // null | "new" | faq
  const [deleting, setDeleting] = useState(null);
  const [busyId, setBusyId] = useState(null);
  const [notice, setNotice] = useState(null);

  useEffect(() => {
    if (!notice) return undefined;
    const timer = window.setTimeout(() => setNotice(null), 3500);
    return () => window.clearTimeout(timer);
  }, [notice]);

  const all = useMemo(() => faqs || [], [faqs]);
  const categories = useMemo(
    () => [...new Set(all.map((faq) => faq.category))].sort((a, b) => a.localeCompare(b, "id")),
    [all],
  );
  const activeCount = all.filter((faq) => faq.is_active).length;

  const visible = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return all.filter((faq) => {
      if (statusTab === "active" && !faq.is_active) return false;
      if (statusTab === "hidden" && faq.is_active) return false;
      if (category && faq.category !== category) return false;
      return !needle || `${faq.category} ${faq.question} ${faq.answer}`.toLowerCase().includes(needle);
    });
  }, [all, category, query, statusTab]);

  // Moving swaps with the neighbour in the full list, so it only makes sense unfiltered.
  const canReorder = !query.trim() && !category && statusTab === "all";

  function show(message, tone = "success") {
    setNotice({ message, tone });
  }

  function upsert(saved) {
    replace(
      all.some((faq) => faq.faq_id === saved.faq_id)
        ? all.map((faq) => (faq.faq_id === saved.faq_id ? saved : faq))
        : [...all, saved],
    );
  }

  async function toggleActive(faq, nextActive = !faq.is_active) {
    setBusyId(faq.faq_id);
    try {
      const { faq: saved } = await apiRequest(`${BASE}/${faq.faq_id}`, {
        method: "PATCH",
        body: { is_active: nextActive },
      });
      upsert(saved);
      show(nextActive ? "FAQ ditampilkan di Help Desk." : "FAQ disembunyikan dari Help Desk.");
    } catch (failure) {
      show(failure.message, "error");
    } finally {
      setBusyId(null);
    }
  }

  async function move(faq, direction) {
    setBusyId(faq.faq_id);
    try {
      const { faqs: ordered } = await apiRequest(`${BASE}/${faq.faq_id}/move`, {
        method: "POST",
        body: { direction },
      });
      replace(ordered);
    } catch (failure) {
      show(failure.message, "error");
    } finally {
      setBusyId(null);
    }
  }

  const tabs = [
    { id: "all", label: "Semua", count: all.length },
    { id: "active", label: "Tampil", count: activeCount },
    { id: "hidden", label: "Disembunyikan", count: all.length - activeCount },
  ];

  return (
    <section aria-labelledby="faq-title" className="page-content list-page cs-page faq-page">
      <header className="list-page-header">
        <div>
          <h1 id="faq-title">Kelola FAQ</h1>
        </div>
        <button
          className="cs-action cs-action--primary faq-add"
          disabled={busyId !== null}
          onClick={() => setEditing("new")}
          type="button"
        >
          <Icon path={ICONS.plus} />
          Tambah FAQ
        </button>
      </header>

      <DataState error={error} loading={loading && !faqs} onRetry={reload} />

      {faqs && (
        <>
          <div className="list-section list-section--card cs-panel">
            <div className="faq-filters">
              <div className="faq-filter-row">
                <label className="cs-search">
                  <Icon path={ICONS.search} />
                  <input
                    aria-label="Cari FAQ"
                    onChange={(event) => setQuery(event.target.value)}
                    placeholder="Cari pertanyaan atau jawaban…"
                    type="search"
                    value={query}
                  />
                </label>
                <label className="faq-category-filter">
                  <span className="sr-only">Kategori</span>
                  <select onChange={(event) => setCategory(event.target.value)} value={category}>
                    <option value="">Semua kategori ({categories.length})</option>
                    {categories.map((item) => (
                      <option key={item} value={item}>
                        {item}
                      </option>
                    ))}
                  </select>
                </label>
              </div>
              <div className="segmented" role="group" aria-label="Status FAQ">
                {tabs.map(({ id, label, count }) => (
                  <button
                    key={id}
                    type="button"
                    aria-pressed={statusTab === id}
                    onClick={() => setStatusTab(id)}
                  >
                    {label} <span>{count}</span>
                  </button>
                ))}
              </div>
              {!canReorder && (
                <button
                  type="button"
                  className="row-action-link"
                  onClick={() => {
                    setQuery("");
                    setCategory("");
                    setStatusTab("all");
                  }}
                >
                  Reset filter
                </button>
              )}
            </div>

            {notice && (
              <p
                className={`faq-notice faq-notice--${notice.tone}`}
                role={notice.tone === "error" ? "alert" : "status"}
              >
                {notice.message}
              </p>
            )}

            {visible.length ? (
              <ul className="faq-list" aria-label="Daftar FAQ">
                {visible.map((faq, index) => (
                  <li key={faq.faq_id}>
                    <details>
                      <summary>
                        <span className="faq-meta">
                          {faq.category}{" "}
                          <span className={faq.is_active ? "faq-live" : ""}>
                            {faq.is_active ? "Tampil" : "Disembunyikan"}
                          </span>
                        </span>
                        <strong>{faq.question}</strong>
                        <Icon path={ICONS.down} />
                      </summary>
                      <div className="faq-detail">
                        <p>{faq.answer}</p>
                        <small>Diperbarui {formatUpdated(faq.updated_at)}</small>
                        <div className="faq-tools">
                          <label className="faq-switch">
                            <input
                              aria-label={`Tampilkan di Help Desk: ${faq.question}`}
                              checked={faq.is_active}
                              disabled={busyId !== null}
                              onChange={() => toggleActive(faq)}
                              type="checkbox"
                            />
                            <span aria-hidden="true" className="faq-switch-track">
                              <span />
                            </span>
                            <span>Tampilkan di Help Desk</span>
                          </label>
                          {canReorder ? (
                            <div className="faq-order-buttons">
                              {["up", "down"].map((direction) => {
                                const up = direction === "up";
                                const label = up ? "Naikkan" : "Turunkan";
                                return (
                                  <button
                                    key={direction}
                                    aria-label={`${label}: ${faq.question}`}
                                    disabled={
                                      busyId !== null || (up ? index === 0 : index === all.length - 1)
                                    }
                                    onClick={() => move(faq, direction)}
                                    title={label}
                                    type="button"
                                  >
                                    <Icon path={ICONS[direction]} />
                                  </button>
                                );
                              })}
                            </div>
                          ) : (
                            <small>Reset filter untuk mengatur urutan.</small>
                          )}
                          <button
                            disabled={busyId !== null}
                            className="row-action-link"
                            onClick={() => setEditing(faq)}
                            type="button"
                          >
                            Ubah
                          </button>
                          <button
                            disabled={busyId !== null}
                            className="row-action-link faq-delete-link"
                            onClick={() => setDeleting(faq)}
                            type="button"
                          >
                            Hapus
                          </button>
                        </div>
                      </div>
                    </details>
                  </li>
                ))}
              </ul>
            ) : (
              <div className="empty-state">
                <strong>{all.length ? "Tidak ada FAQ yang cocok" : "Belum ada FAQ"}</strong>
              </div>
            )}
          </div>
        </>
      )}

      <Modal
        onClose={() => setEditing(null)}
        open={editing !== null}
        title={editing === "new" ? "Tambah FAQ" : "Ubah FAQ"}
      >
        {editing !== null && (
          <FaqEditor
            categories={categories}
            faq={editing === "new" ? null : editing}
            key={editing === "new" ? "new" : editing.faq_id}
            onClose={() => setEditing(null)}
            onSaved={(saved, action) => {
              upsert(saved);
              setEditing(null);
              show(action === "created" ? "FAQ baru ditambahkan." : "Perubahan FAQ disimpan.");
            }}
          />
        )}
      </Modal>

      <Modal onClose={() => setDeleting(null)} open={deleting !== null} size="small" title="Hapus FAQ?">
        {deleting && (
          <DeleteConfirm
            faq={deleting}
            onClose={() => setDeleting(null)}
            onDeleted={(removed) => {
              replace(all.filter((faq) => faq.faq_id !== removed.faq_id));
              setDeleting(null);
              show("FAQ dihapus.");
            }}
            onHide={(faq) => {
              setDeleting(null);
              toggleActive(faq, false);
            }}
          />
        )}
      </Modal>
    </section>
  );
}
