export default function DeleteActions({ busy, error, onClose, remove }) {
  return (
    <>
      {error && (
        <p className="cs-error" role="alert">
          {error}
        </p>
      )}
      <footer className="faq-form-actions">
        <button className="cs-action" disabled={busy} onClick={onClose} type="button">
          Batal
        </button>
        <button className="cs-action faq-danger" disabled={busy} onClick={remove} type="button">
          {busy ? "Menghapus…" : "Hapus permanen"}
        </button>
      </footer>
    </>
  );
}
