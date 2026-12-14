export default function AdminLayout({ activePage, onNavigate, children }) {
  return (
    <div className="admin-shell">
      <aside className="admin-sidebar" aria-label="Navigasi GOLFZON Admin">
        <div className="admin-brand">
          <span className="admin-brand-name">GOLFZON</span>
          <span className="admin-brand-caption">ADMIN</span>
        </div>

        <p className="sidebar-heading">Dashboard</p>
        <nav className="sidebar-navigation" aria-label="Bagian dashboard">
          <button
            aria-current={activePage === "operasional" ? "page" : undefined}
            className="sidebar-link"
            onClick={() => onNavigate("operasional")}
            type="button"
          >
            Operasional
          </button>
          <button
            aria-current={activePage === "analitik" ? "page" : undefined}
            className="sidebar-link"
            onClick={() => onNavigate("analitik")}
            type="button"
          >
            Analitik
          </button>
        </nav>

        <div className="sidebar-note">
          <strong>Data belum terhubung</strong>
          <p>Preview memakai data simulasi. API belum dipasang.</p>
        </div>
      </aside>

      <main className="admin-main">
        <header className="admin-topbar">
          <p>GOLFZON Indonesia <span aria-hidden="true">/</span> Ruang admin</p>
          <span className="admin-role"><span aria-hidden="true" />Admin</span>
        </header>
        {children}
      </main>
    </div>
  );
}
