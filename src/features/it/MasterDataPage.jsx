import DeleteActions from "../../components/common/DeleteActions.jsx";
import { SearchIcon } from "../../components/common/ActionIcons.jsx";
import { useCallback, useEffect, useMemo, useState } from "react";
import DataState from "../../components/common/DataState.jsx";
import MetricCard from "../../components/common/MetricCard.jsx";
import Modal from "../../components/common/Modal.jsx";
import StatusTabs from "../../components/common/StatusTabs.jsx";
import { loadPages } from "../../services/pagination.js";
import { apiRequest } from "../../services/apiClient.js";
import { formatNumber } from "../operational/utils/dateAndMoney.js";

// Generic CRUD page for one master-data entity (IT Operation and Outlet & Fasilitas menus).
// Fields, labels and rules come from the backend (GET /app/admin/master-data/entities/:key).
const BASE = "/app/admin/master-data/entities";
const TZ = "Asia/Jakarta";

function formatDateTime(value) {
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

const formatMoney = (value) =>
  value === null || value === undefined || value === "" ? "—" : `Rp ${Number(value).toLocaleString("id-ID")}`;

function PlusIcon() {
  return (
    <svg aria-hidden="true" fill="none" viewBox="0 0 24 24">
      <path d="M12 5.5v13M5.5 12h13" stroke="currentColor" strokeLinecap="round" strokeWidth="2" />
    </svg>
  );
}

// A readable random password for "Buat password acak" (no look-alike characters).
function randomPassword() {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789";
  const bytes = new Uint32Array(12);
  window.crypto.getRandomValues(bytes);
  return Array.from(bytes, (value) => alphabet[value % alphabet.length]).join("");
}

function useEntityData(entityKey) {
  const [state, setState] = useState({ meta: null, rows: null, options: {}, error: null, loading: true });

  const load = useCallback(async () => {
    setState((current) => ({ ...current, loading: true, error: null }));
    try {
      const [{ entity }, { rows }] = await Promise.all([
        apiRequest(`${BASE}/${entityKey}`),
        loadPages(apiRequest, `${BASE}/${entityKey}/rows`, "rows"),
      ]);
      const refs = [
        ...new Set(entity.fields.filter((field) => field.type === "ref").map((field) => field.ref)),
      ];
      const optionLists = await Promise.all(
        refs.map((ref) => loadPages(apiRequest, `${BASE}/${ref}/options`, "options")),
      );
      const options = Object.fromEntries(refs.map((ref, index) => [ref, optionLists[index].options]));
      setState({ meta: entity, rows, options, error: null, loading: false });
    } catch (error) {
      setState((current) => ({ ...current, error, loading: false }));
    }
  }, [entityKey]);

  useEffect(() => {
    setState({ meta: null, rows: null, options: {}, error: null, loading: true });
    load();
  }, [load]);

  const setRows = useCallback(
    (update) => setState((current) => ({ ...current, rows: update(current.rows || []) })),
    [],
  );
  return { ...state, reload: load, setRows };
}

// Text shown in the table (and searched) for one field of a row.
function displayValue(field, value, options) {
  if (value === null || value === undefined || value === "") return "";
  switch (field.type) {
    case "ref": {
      const option = options[field.ref]?.find((item) => item.value === value);
      return option ? option.label : "(tidak ditemukan)";
    }
    case "enum":
      return field.options.find((option) => option.value === value)?.label || value;
    case "multi":
      return value
        .map((item) => field.options.find((option) => option.value === item)?.label || item)
        .join(", ");
    case "boolean":
      return value ? "Ya" : "Tidak";
    case "datetime":
      return formatDateTime(value);
    case "number":
      return field.format === "money" ? formatMoney(value) : formatNumber(Number(value));
    default:
      return String(value);
  }
}

function Cell({ field, value, options }) {
  if (field.type === "boolean") {
    if (field.name === "is_active") {
      return (
        <span className={`cs-status cs-status--${value ? "success" : "neutral"}`}>
          {value ? "Aktif" : "Nonaktif"}
        </span>
      );
    }
    return value ? (
      <span className="cs-status cs-status--warning">Ya</span>
    ) : (
      <span className="cell-muted">Tidak</span>
    );
  }
  if (field.type === "multi") {
    if (!value?.length) return <span className="cell-muted">—</span>;
    return (
      <span className="it-chips">
        {value.map((item) => (
          <span className="faq-category" key={item}>
            {field.options.find((option) => option.value === item)?.label || item}
          </span>
        ))}
      </span>
    );
  }
  if (field.type === "url" && value) {
    const isImage = /\.(png|jpe?g|webp|gif|svg|avif)(\?.*)?$/i.test(value);
    return (
      <span className="it-url">
        {isImage && <img alt="" loading="lazy" src={value} />}
        <a href={value} rel="noreferrer" target="_blank" title={value}>
          {value.split("/").pop() || value}
        </a>
      </span>
    );
  }
  const text = displayValue(field, value, options);
  if (!text) return <span className="cell-muted">—</span>;
  // "a · b · c" shown one item per line (e.g. slots per outlet).
  if (field.format === "lines") {
    return (
      <span className="it-lines">
        {text.split(" · ").map((line) => (
          <span key={line}>{line}</span>
        ))}
      </span>
    );
  }
  if (field.type === "textarea")
    return (
      <span className="it-clamp" title={text}>
        {text}
      </span>
    );
  if (field.type === "datetime") return <span className="cell-muted it-nowrap">{text}</span>;
  if (field.format === "money") return <span className="it-nowrap">{text}</span>;
  return <span title={text}>{text}</span>;
}

function emptyForm(meta) {
  const form = {};
  for (const field of meta.fields) {
    if (field.read_only) continue;
    if (field.type === "boolean") form[field.name] = field.default ?? false;
    else if (field.type === "multi") form[field.name] = field.default ?? [];
    else form[field.name] = field.default ?? "";
  }
  return form;
}

function formFromRow(meta, row) {
  const form = {};
  for (const field of meta.fields) {
    if (field.read_only) continue;
    if (field.type === "password") form[field.name] = "";
    else if (field.type === "multi") form[field.name] = row[field.name] || [];
    else if (field.type === "boolean") form[field.name] = Boolean(row[field.name]);
    else form[field.name] = row[field.name] ?? "";
  }
  return form;
}

// Value sent to the API for one field of the form.
function toPayload(field, value) {
  if (field.type === "number") return value === "" ? null : Number(String(value).replace(/[.\s]/g, ""));
  if (["ref", "enum"].includes(field.type)) return value === "" ? null : value;
  if (typeof value === "string") return value.trim();
  return value;
}

function sameValue(a, b) {
  if (Array.isArray(a) || Array.isArray(b)) return JSON.stringify(a || []) === JSON.stringify(b || []);
  return String(a ?? "") === String(b ?? "");
}

function FieldInput({ field, value, onChange, options, editing, currentId, entityKey }) {
  const id = `it-field-${field.name}`;
  const disabled = editing && !field.edit;
  const [showPassword, setShowPassword] = useState(false);

  if (field.type === "boolean") {
    return (
      <label className="faq-switch">
        <input
          checked={Boolean(value)}
          disabled={disabled}
          id={id}
          onChange={(event) => onChange(event.target.checked)}
          type="checkbox"
        />
        <span aria-hidden="true" className="faq-switch-track">
          <span />
        </span>
        <span>
          <b>{field.label}</b>
          {field.help && <small>{field.help}</small>}
        </span>
      </label>
    );
  }

  let control;
  if (field.type === "textarea") {
    control = (
      <textarea
        disabled={disabled}
        id={id}
        maxLength={field.max || undefined}
        onChange={(event) => onChange(event.target.value)}
        required={field.required}
        rows={4}
        value={value}
      />
    );
  } else if (field.type === "ref") {
    // A row cannot be its own parent (e.g. jabatan atasan).
    const choices = (options[field.ref] || []).filter(
      (option) => !(field.ref === entityKey && option.value === currentId),
    );
    control = (
      <select
        disabled={disabled}
        id={id}
        onChange={(event) => onChange(event.target.value)}
        required={field.required}
        value={value || ""}
      >
        <option value="">{field.required ? "Pilih…" : "— Tidak ada —"}</option>
        {choices.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
            {option.active === false ? " (nonaktif)" : ""}
          </option>
        ))}
      </select>
    );
  } else if (field.type === "enum") {
    control = (
      <select
        disabled={disabled}
        id={id}
        onChange={(event) => onChange(event.target.value)}
        required={field.required}
        value={value || ""}
      >
        <option value="">Pilih…</option>
        {field.options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    );
  } else if (field.type === "multi") {
    return (
      <fieldset className="it-multi">
        <legend>{field.label}</legend>
        <div>
          {field.options.map((option) => (
            <label className="it-check" key={option.value}>
              <input
                checked={value.includes(option.value)}
                disabled={disabled}
                onChange={(event) =>
                  onChange(
                    event.target.checked
                      ? [...value, option.value]
                      : value.filter((item) => item !== option.value),
                  )
                }
                type="checkbox"
              />
              {option.label}
            </label>
          ))}
        </div>
        {field.help && <small className="it-help">{field.help}</small>}
      </fieldset>
    );
  } else if (field.type === "password") {
    control = (
      <div className="it-password">
        <input
          autoComplete="new-password"
          id={id}
          maxLength={field.max || 72}
          minLength={field.min || 8}
          onChange={(event) => onChange(event.target.value)}
          placeholder={editing ? "Kosongkan jika tidak direset" : ""}
          required={!editing && field.required}
          type={showPassword ? "text" : "password"}
          value={value}
        />
        <button className="cs-action" onClick={() => setShowPassword((current) => !current)} type="button">
          {showPassword ? "Sembunyikan" : "Lihat"}
        </button>
        <button
          className="cs-action"
          onClick={() => {
            onChange(randomPassword());
            setShowPassword(true);
          }}
          type="button"
        >
          Buat acak
        </button>
      </div>
    );
  } else {
    const type =
      field.type === "number"
        ? "number"
        : field.type === "email"
          ? "email"
          : field.type === "url"
            ? "text"
            : "text";
    control = (
      <input
        disabled={disabled}
        id={id}
        inputMode={field.type === "number" ? "numeric" : undefined}
        max={field.type === "number" ? (field.max ?? undefined) : undefined}
        maxLength={field.type !== "number" ? field.max || undefined : undefined}
        min={field.type === "number" ? (field.min ?? undefined) : undefined}
        onChange={(event) =>
          onChange(
            field.transform === "upper"
              ? event.target.value.toUpperCase()
              : field.transform === "lower"
                ? event.target.value.toLowerCase()
                : event.target.value,
          )
        }
        required={field.required}
        step={field.type === "number" ? 1 : undefined}
        type={type}
        value={value}
      />
    );
  }

  return (
    <div className="faq-field">
      <label htmlFor={id}>
        <span>
          {field.label}
          {!field.required && field.type !== "password" && <small> (opsional)</small>}
          {disabled && <small> · tidak bisa diubah</small>}
        </span>
      </label>
      {control}
      {field.type === "url" && /^https?:\/\/\S+\.(png|jpe?g|webp|gif|svg|avif)(\?.*)?$/i.test(value) && (
        <img alt="Pratinjau gambar" className="it-image-preview" src={value} />
      )}
      {field.type === "number" && field.format === "money" && value !== "" && (
        <small className="it-help">{formatMoney(value)}</small>
      )}
      {field.help && <small className="it-help">{field.help}</small>}
    </div>
  );
}

function RowEditor({ meta, entityKey, row, options, onClose, onSaved }) {
  const editing = Boolean(row);
  const initial = useMemo(() => (row ? formFromRow(meta, row) : emptyForm(meta)), [meta, row]);
  const [form, setForm] = useState(initial);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const fields = meta.fields.filter((field) => !field.read_only);
  const changedFields = fields.filter((field) => !sameValue(form[field.name], initial[field.name]));
  const changed = !editing || changedFields.length > 0;

  async function submit(event) {
    event.preventDefault();
    if (saving) return;
    setSaving(true);
    setError("");
    const source = editing ? changedFields : fields;
    const body = {};
    for (const field of source) {
      if (editing && !field.edit) continue;
      if (field.type === "password" && !form[field.name]) continue;
      body[field.name] = toPayload(field, form[field.name]);
    }
    try {
      const response = editing
        ? await apiRequest(`${BASE}/${entityKey}/${encodeURIComponent(row.id)}`, { method: "PATCH", body })
        : await apiRequest(`${BASE}/${entityKey}`, { method: "POST", body });
      onSaved(response.row, editing ? "updated" : "created", Boolean(body.password));
    } catch (failure) {
      setError(failure.message);
      setSaving(false);
    }
  }

  return (
    <form className="faq-form" onSubmit={submit}>
      <div className="faq-form-body it-form-body">
        {fields.map((field) => (
          <FieldInput
            currentId={row?.id}
            editing={editing}
            entityKey={entityKey}
            field={field}
            key={field.name}
            onChange={(value) => setForm((current) => ({ ...current, [field.name]: value }))}
            options={options}
            value={form[field.name]}
          />
        ))}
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
          {saving ? "Menyimpan…" : editing ? "Simpan perubahan" : `Tambah ${meta.singular}`}
        </button>
      </footer>
    </form>
  );
}

function DeleteConfirm({ meta, entityKey, row, title, onClose, onDeleted, onDeactivate }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function remove() {
    setBusy(true);
    setError("");
    try {
      await apiRequest(`${BASE}/${entityKey}/${encodeURIComponent(row.id)}`, { method: "DELETE" });
      onDeleted(row);
    } catch (failure) {
      setError(failure.message);
      setBusy(false);
    }
  }

  return (
    <div className="faq-confirm">
      <p>
        Data {meta.singular} berikut akan <b>dihapus permanen</b> dan tidak bisa dikembalikan:
      </p>
      <blockquote>{title}</blockquote>
      {meta.has_active && row.is_active && (
        <p className="faq-confirm-hint">
          Hanya ingin berhenti memakainya?{" "}
          <button className="row-action-link" disabled={busy} onClick={() => onDeactivate(row)} type="button">
            Nonaktifkan saja
          </button>
        </p>
      )}
      <DeleteActions busy={busy} error={error} onClose={onClose} remove={remove} />
    </div>
  );
}

export default function MasterDataPage({ entityKey }) {
  const { meta, rows, options, error, loading, reload, setRows } = useEntityData(entityKey);
  const [query, setQuery] = useState("");
  const [statusTab, setStatusTab] = useState("all");
  const [editing, setEditing] = useState(null); // null | "new" | row
  const [deleting, setDeleting] = useState(null);
  const [notice, setNotice] = useState(null);

  useEffect(() => {
    setQuery("");
    setStatusTab("all");
    setEditing(null);
    setDeleting(null);
    setNotice(null);
  }, [entityKey]);

  useEffect(() => {
    if (!notice) return undefined;
    const timer = window.setTimeout(() => setNotice(null), 4000);
    return () => window.clearTimeout(timer);
  }, [notice]);

  const listFields = useMemo(() => meta?.fields.filter((field) => field.list) || [], [meta]);
  const all = useMemo(() => rows || [], [rows]);
  const activeCount = meta?.has_active ? all.filter((row) => row.is_active).length : 0;

  // First text-like list column names the row in confirmations.
  const rowTitle = useCallback(
    (row) => {
      const field =
        listFields.find((item) => ["text", "email", "textarea"].includes(item.type)) || listFields[0];
      return field ? displayValue(field, row[field.name], options) || row.id : row.id;
    },
    [listFields, options],
  );

  const visible = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return all.filter((row) => {
      if (statusTab === "active" && !row.is_active) return false;
      if (statusTab === "inactive" && row.is_active) return false;
      if (!needle) return true;
      return meta.fields.some((field) =>
        displayValue(field, row[field.name], options).toLowerCase().includes(needle),
      );
    });
  }, [all, meta, options, query, statusTab]);

  function upsert(saved) {
    setRows((current) =>
      current.some((row) => row.id === saved.id)
        ? current.map((row) => (row.id === saved.id ? saved : row))
        : [saved, ...current],
    );
  }

  async function deactivate(row) {
    setDeleting(null);
    try {
      const { row: saved } = await apiRequest(`${BASE}/${entityKey}/${encodeURIComponent(row.id)}`, {
        method: "PATCH",
        body: { is_active: false },
      });
      upsert(saved);
      setNotice({ tone: "success", message: `${rowTitle(saved)} dinonaktifkan.` });
    } catch (failure) {
      setNotice({ tone: "error", message: failure.message });
    }
  }

  // Dropdown labels of this entity may be used by its own ref fields (e.g. jabatan atasan).
  async function refreshOwnOptions() {
    if (!meta?.fields.some((field) => field.ref === entityKey)) return;
    await reload();
  }

  const tabs = meta?.has_active
    ? [
        { id: "all", label: "Semua", count: all.length },
        { id: "active", label: "Aktif", count: activeCount },
        { id: "inactive", label: "Nonaktif", count: all.length - activeCount },
      ]
    : null;

  return (
    <section aria-labelledby="it-title" className="page-content list-page cs-page faq-page it-page">
      <header className="list-page-header">
        <div>
          <h1 id="it-title">{meta?.label || "Data master"}</h1>
          {meta?.description && <p className="algo-page-description">{meta.description}</p>}
        </div>
        {meta?.can_create && (
          <button
            className="cs-action cs-action--primary faq-add"
            onClick={() => setEditing("new")}
            type="button"
          >
            <PlusIcon />
            Tambah {meta.singular}
          </button>
        )}
      </header>

      <DataState error={error} loading={loading && !rows} onRetry={reload} />

      {meta && rows && (
        <>
          {meta.has_active && (
            <div className="metric-grid summary-grid algo-metrics cs-metrics it-metrics">
              <MetricCard
                icon="inbox"
                label={`Total ${meta.singular}`}
                size="large"
                value={formatNumber(all.length)}
              />
              <MetricCard
                icon="check"
                label="Aktif"
                note="sedang dipakai"
                size="large"
                value={formatNumber(activeCount)}
              />
              <MetricCard
                icon="progress"
                label="Nonaktif"
                note="tidak dipakai"
                size="large"
                value={formatNumber(all.length - activeCount)}
              />
            </div>
          )}

          <div className="list-section list-section--card cs-panel">
            <div className="cs-table-filters faq-filters">
              <div className="faq-filter-row">
                <label className="cs-search">
                  <SearchIcon />
                  <input
                    aria-label={`Cari ${meta.singular}`}
                    onChange={(event) => setQuery(event.target.value)}
                    placeholder={`Cari ${meta.singular}…`}
                    type="search"
                    value={query}
                  />
                </label>
                <span className="it-count">
                  {formatNumber(visible.length)} dari {formatNumber(all.length)} data
                </span>
              </div>
              {tabs && <StatusTabs label="Status" onChange={setStatusTab} tabs={tabs} value={statusTab} />}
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
              <div className="table-scroll">
                <table aria-label={meta.label} className="data-table list-table it-table">
                  <thead>
                    <tr>
                      {listFields.map((field) => (
                        <th key={field.name} scope="col">
                          {field.label}
                        </th>
                      ))}
                      <th className="cs-table-action" scope="col">
                        Aksi
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {visible.map((row) => (
                      <tr
                        className={meta.has_active && !row.is_active ? "faq-row-hidden" : undefined}
                        key={row.id}
                      >
                        {listFields.map((field, index) => (
                          <td className={index === 0 ? "cell-strong" : undefined} key={field.name}>
                            <Cell field={field} options={options} value={row[field.name]} />
                          </td>
                        ))}
                        <td className="cs-table-action">
                          <div className="faq-row-actions">
                            <button className="row-action-link" onClick={() => setEditing(row)} type="button">
                              Ubah
                            </button>
                            <button
                              className="row-action-link faq-delete-link"
                              onClick={() => setDeleting(row)}
                              type="button"
                            >
                              Hapus
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="empty-state">
                <strong>{all.length ? "Tidak ada data yang cocok" : `Belum ada ${meta.singular}`}</strong>
              </div>
            )}
          </div>

          <Modal
            onClose={() => setEditing(null)}
            open={editing !== null}
            title={editing === "new" ? `Tambah ${meta.singular}` : `Ubah ${meta.singular}`}
          >
            {editing !== null && (
              <RowEditor
                entityKey={entityKey}
                key={editing === "new" ? "new" : editing.id}
                meta={meta}
                onClose={() => setEditing(null)}
                onSaved={async (saved, action, passwordReset) => {
                  upsert(saved);
                  setEditing(null);
                  const name = rowTitle(saved);
                  setNotice({
                    tone: "success",
                    message:
                      action === "created"
                        ? `${name} ditambahkan.${passwordReset ? " Berikan password sementaranya; karyawan wajib menggantinya saat login pertama." : ""}`
                        : `Perubahan ${name} disimpan.${passwordReset ? " Password direset; karyawan wajib menggantinya saat login berikutnya." : ""}`,
                  });
                  await refreshOwnOptions();
                }}
                options={options}
                row={editing === "new" ? null : editing}
              />
            )}
          </Modal>

          <Modal
            onClose={() => setDeleting(null)}
            open={deleting !== null}
            size="small"
            title={`Hapus ${meta.singular}?`}
          >
            {deleting && (
              <DeleteConfirm
                entityKey={entityKey}
                meta={meta}
                onClose={() => setDeleting(null)}
                onDeactivate={deactivate}
                onDeleted={async (removed) => {
                  setRows((current) => current.filter((row) => row.id !== removed.id));
                  setDeleting(null);
                  setNotice({ tone: "success", message: `${rowTitle(removed)} dihapus.` });
                  await refreshOwnOptions();
                }}
                row={deleting}
                title={rowTitle(deleting)}
              />
            )}
          </Modal>
        </>
      )}
    </section>
  );
}
