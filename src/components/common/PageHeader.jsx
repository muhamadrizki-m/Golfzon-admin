import RowActions from "./RowActions.jsx";

function DownloadIcon() {
  return (
    <svg aria-hidden="true" fill="none" viewBox="0 0 24 24">
      <path
        d="M12 4v11m0 0-4.5-4.5M12 15l4.5-4.5M5 19.5h14"
        stroke="currentColor"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="2.2"
      />
    </svg>
  );
}

export default function PageHeader({ id, title, actionLabel, onAction, menuItems = [] }) {
  return (
    <header className="list-page-header">
      <h1 id={id}>{title}</h1>
      <div className="list-page-actions">
        {actionLabel && (
          <button className="primary-pill" onClick={onAction} type="button">
            <DownloadIcon />
            {actionLabel}
          </button>
        )}
        {menuItems.length > 0 && (
          <RowActions items={menuItems} menuLabel={`Aksi lain untuk ${title}`} variant="plain" />
        )}
      </div>
    </header>
  );
}
