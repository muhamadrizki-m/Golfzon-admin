// Loading and error notice for a list backed by the API.
export default function DataState({ loading, error, onRetry }) {
  if (error) {
    const forbidden = error.status === 403;
    return (
      <div className="data-state data-state--error" role="alert">
        <strong>{forbidden ? "Jabatan ini belum punya akses" : "Data gagal dimuat"}</strong>
        <p>{error.message}</p>
        {!forbidden && onRetry && (
          <button className="row-action-link" onClick={onRetry} type="button">
            Coba lagi
          </button>
        )}
      </div>
    );
  }
  if (loading) {
    return (
      <p className="data-state" role="status">
        Memuat data…
      </p>
    );
  }
  return null;
}
