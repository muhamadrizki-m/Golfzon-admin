import golfzonLogo from "../../assets/golfzon-logo.svg";
import { useEffect, useRef, useState } from "react";
import { IT_PAGES } from "../../features/it/masterDataPages.js";
import { useSupportUnread } from "../../features/support/data/supportApi.js";

function OperationalIcon() {
  return (
    <svg aria-hidden="true" className="sidebar-icon" fill="none" viewBox="0 0 24 24">
      <rect height="16" rx="2" stroke="currentColor" strokeWidth="1.8" width="14" x="5" y="4.5" />
      <path d="M9 3.5h6v3H9z" fill="currentColor" />
      <path d="M8.5 11h7M8.5 15h4.5" stroke="currentColor" strokeLinecap="round" strokeWidth="1.8" />
    </svg>
  );
}

function AnalyticsIcon() {
  return (
    <svg aria-hidden="true" className="sidebar-icon" fill="none" viewBox="0 0 24 24">
      <path d="M4.5 19.5h15" stroke="currentColor" strokeLinecap="round" strokeWidth="1.8" />
      <rect fill="currentColor" height="7" rx="1" width="3" x="6" y="10.5" />
      <rect fill="currentColor" height="11" rx="1" width="3" x="10.5" y="6.5" />
      <rect fill="currentColor" height="4.5" rx="1" width="3" x="15" y="13" />
    </svg>
  );
}

function ChevronIcon() {
  return (
    <svg aria-hidden="true" className="sidebar-chevron" fill="none" viewBox="0 0 24 24">
      <path
        d="m7 10 5 5 5-5"
        stroke="currentColor"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="2"
      />
    </svg>
  );
}

function BookingIcon() {
  return (
    <svg aria-hidden="true" className="sidebar-icon sidebar-sub-icon" fill="none" viewBox="0 0 24 24">
      <rect height="15" rx="2" stroke="currentColor" strokeWidth="1.8" width="16" x="4" y="5.5" />
      <path d="M4 10h16M8.5 3.5v4M15.5 3.5v4" stroke="currentColor" strokeLinecap="round" strokeWidth="1.8" />
    </svg>
  );
}

function PaymentIcon() {
  return (
    <svg aria-hidden="true" className="sidebar-icon sidebar-sub-icon" fill="none" viewBox="0 0 24 24">
      <rect height="13" rx="2" stroke="currentColor" strokeWidth="1.8" width="17" x="3.5" y="5.5" />
      <path d="M3.5 10h17M7 15h3.5" stroke="currentColor" strokeLinecap="round" strokeWidth="1.8" />
    </svg>
  );
}

function FormatIcon() {
  return (
    <svg aria-hidden="true" className="sidebar-icon sidebar-sub-icon" fill="none" viewBox="0 0 24 24">
      <rect height="16" rx="2" stroke="currentColor" strokeWidth="1.8" width="14" x="5" y="4" />
      <path
        d="M8.5 8.5h7M8.5 12h7M8.5 15.5h4"
        stroke="currentColor"
        strokeLinecap="round"
        strokeWidth="1.8"
      />
    </svg>
  );
}

function FaqIcon() {
  return (
    <svg aria-hidden="true" className="sidebar-icon sidebar-sub-icon" fill="none" viewBox="0 0 24 24">
      <circle cx="12" cy="12" r="8.5" stroke="currentColor" strokeWidth="1.8" />
      <path
        d="M9.6 9.6a2.5 2.5 0 1 1 3.4 2.3c-.6.3-1 .8-1 1.5v.4"
        stroke="currentColor"
        strokeLinecap="round"
        strokeWidth="1.8"
      />
      <circle cx="12" cy="16.8" fill="currentColor" r="1" />
    </svg>
  );
}

function ItOperationIcon() {
  return (
    <svg aria-hidden="true" className="sidebar-icon" fill="none" viewBox="0 0 24 24">
      <rect height="6" rx="1.5" stroke="currentColor" strokeWidth="1.8" width="16" x="4" y="4" />
      <rect height="6" rx="1.5" stroke="currentColor" strokeWidth="1.8" width="16" x="4" y="14" />
      <path d="M7.5 7h.01M7.5 17h.01" stroke="currentColor" strokeLinecap="round" strokeWidth="2.6" />
    </svg>
  );
}

function FacilityIcon() {
  return (
    <svg aria-hidden="true" className="sidebar-icon" fill="none" viewBox="0 0 24 24">
      <path d="M4 20V9.5L12 4l8 5.5V20" stroke="currentColor" strokeLinejoin="round" strokeWidth="1.8" />
      <path
        d="M9 20v-5.5h6V20M3 20h18"
        stroke="currentColor"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="1.8"
      />
    </svg>
  );
}

function DataTableIcon() {
  return (
    <svg aria-hidden="true" className="sidebar-icon sidebar-sub-icon" fill="none" viewBox="0 0 24 24">
      <rect height="15" rx="2" stroke="currentColor" strokeWidth="1.8" width="16" x="4" y="4.5" />
      <path d="M4 9.5h16M10 9.5v10" stroke="currentColor" strokeWidth="1.8" />
    </svg>
  );
}

function SummaryIcon() {
  return (
    <svg aria-hidden="true" className="sidebar-icon sidebar-sub-icon" fill="none" viewBox="0 0 24 24">
      <rect height="15" rx="2" stroke="currentColor" strokeWidth="1.8" width="16" x="4" y="4.5" />
      <path d="M8 15v-3M12 15V9M16 15v-5" stroke="currentColor" strokeLinecap="round" strokeWidth="1.8" />
    </svg>
  );
}

function AlgorithmIcon() {
  return (
    <svg aria-hidden="true" className="sidebar-icon sidebar-sub-icon" fill="none" viewBox="0 0 24 24">
      <circle cx="6" cy="6.5" r="2.2" stroke="currentColor" strokeWidth="1.8" />
      <circle cx="18" cy="6.5" r="2.2" stroke="currentColor" strokeWidth="1.8" />
      <circle cx="12" cy="17.5" r="2.2" stroke="currentColor" strokeWidth="1.8" />
      <path
        d="M8 7.8 10.6 15.6M16 7.8l-2.6 7.8M8.2 6.5h7.6"
        stroke="currentColor"
        strokeLinecap="round"
        strokeWidth="1.8"
      />
    </svg>
  );
}

function PredictionIcon() {
  return (
    <svg aria-hidden="true" className="sidebar-icon sidebar-sub-icon" fill="none" viewBox="0 0 24 24">
      <path
        d="M4 18.5 9 13l3.5 3L20 7.5"
        stroke="currentColor"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="1.8"
      />
      <path
        d="M15.5 7.5H20V12"
        stroke="currentColor"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="1.8"
      />
    </svg>
  );
}

function EvaluationIcon() {
  return (
    <svg aria-hidden="true" className="sidebar-icon sidebar-sub-icon" fill="none" viewBox="0 0 24 24">
      <rect height="16" rx="2" stroke="currentColor" strokeWidth="1.8" width="14" x="5" y="4" />
      <path
        d="m8.5 12 2.2 2.2 4.8-4.7"
        stroke="currentColor"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="1.8"
      />
    </svg>
  );
}

function SupportIcon() {
  return (
    <svg aria-hidden="true" className="sidebar-icon" fill="none" viewBox="0 0 24 24">
      <path d="M5 13v-1.5a7 7 0 0 1 14 0V13" stroke="currentColor" strokeLinecap="round" strokeWidth="1.8" />
      <rect height="5.5" rx="1.5" stroke="currentColor" strokeWidth="1.8" width="3.5" x="3.5" y="12" />
      <rect height="5.5" rx="1.5" stroke="currentColor" strokeWidth="1.8" width="3.5" x="17" y="12" />
      <path
        d="M19 17.5c0 1.6-1.6 2.5-4.5 2.5H13"
        stroke="currentColor"
        strokeLinecap="round"
        strokeWidth="1.8"
      />
    </svg>
  );
}

function CollapseIcon() {
  return (
    <svg aria-hidden="true" fill="none" viewBox="0 0 24 24">
      <path
        d="M15 5 8 12l7 7"
        stroke="currentColor"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="2.4"
      />
    </svg>
  );
}

// Sidebar groups; `menu` matches m_jabatan.akses_menu.
const employeePage = IT_PAGES.find((page) => page.key === "karyawan");
const NAV_GROUPS = [
  {
    id: "operasional",
    label: "Operasional",
    Icon: OperationalIcon,
    pages: [
      { id: "operasional-booking", label: "Booking", Icon: BookingIcon },
      { id: "operasional-payment", label: "Payment", Icon: PaymentIcon },
    ],
  },
  {
    id: "analitik",
    label: "Analitik",
    Icon: AnalyticsIcon,
    pages: [
      { id: "analitik", label: "Ringkasan", Icon: SummaryIcon },
      { id: "analitik-prediksi", label: "Prediksi Keterisian", Icon: PredictionIcon },
      { id: "analitik-segmentasi", label: "Segmentasi Pelanggan", Icon: AlgorithmIcon },
    ],
  },
  {
    id: "cs",
    label: "Customer Service",
    Icon: SupportIcon,
    pages: [
      { id: "cs-monitoring", label: "Manajemen Tiket", Icon: SummaryIcon },
      { id: "cs-format", label: "Format Balasan", Icon: FormatIcon },
      { id: "cs-faq", label: "Kelola FAQ", Icon: FaqIcon },
    ],
  },
  {
    id: "fasilitas",
    label: "Outlet & Fasilitas",
    Icon: FacilityIcon,
    pages: [{ id: "fas-ruangan", label: "Ruangan & Slot", Icon: DataTableIcon }],
  },
  {
    id: "it",
    label: "IT Operation",
    Icon: ItOperationIcon,
    pages: [
      ...IT_PAGES.filter((page) => page !== employeePage && page.id !== "it-unit").map((page) => ({
        id: page.id,
        label: page.label,
        Icon: DataTableIcon,
      })),
      { id: "it-tiket-selesai", label: "Tiket Selesai", Icon: SummaryIcon },
      { id: "it-evaluasi-model", label: "Evaluasi Model", Icon: EvaluationIcon },
    ],
  },
];
const COLLAPSED_KEY = "gz-admin-sidebar-collapsed";

function UnreadBadge({ count }) {
  if (!count) return null;
  return (
    <span className="sidebar-unread" title={`${count} pesan pelanggan belum dibaca`} aria-hidden="true">
      {count > 99 ? "99+" : count}
    </span>
  );
}

export default function AdminLayout({ activePage, onNavigate, onLogout, user, menus = [], children }) {
  const unread = useSupportUnread(menus.includes("cs"));
  const groups = NAV_GROUPS.filter((group) => menus.includes(group.id)).map((group) => ({
    ...group,
    pages: group.pages.filter((page) => page.id !== "it-ruangan" || !menus.includes("fasilitas")),
  }));

  const [query, setQuery] = useState("");
  const search = useRef(null);
  const needle = query.trim().toLowerCase();
  const canManageEmployees = menus.includes(employeePage.menu);
  const showEmployees = canManageEmployees && employeePage.label.toLowerCase().includes(needle);
  const showWelcome = "welcome beranda".includes(needle);
  const matching = groups
    .map((group) => ({
      ...group,
      pages: group.pages.filter((page) => (group.label + " " + page.label).toLowerCase().includes(needle)),
    }))
    .filter((group) => group.pages.length);
  const [openGroups, setOpenGroups] = useState({});
  const currentGroup = groups.find((group) => group.pages.some((page) => page.id === activePage))?.id;
  useEffect(() => {
    if (currentGroup) setOpenGroups((prev) => ({ ...prev, [currentGroup]: true }));
  }, [currentGroup]);
  function focusSearch() {
    setCollapsed(false);
    requestAnimationFrame(() => search.current?.focus());
  }
  useEffect(() => {
    function shortcut(event) {
      if (
        event.key !== "/" ||
        event.ctrlKey ||
        event.altKey ||
        event.metaKey ||
        event.target.closest("input, textarea, select, [contenteditable], dialog") ||
        !window.matchMedia("(min-width:641px)").matches
      )
        return;
      event.preventDefault();
      focusSearch();
    }
    document.addEventListener("keydown", shortcut);
    return () => document.removeEventListener("keydown", shortcut);
  }, []);

  const [collapsed, setCollapsed] = useState(() => {
    try {
      return window.localStorage.getItem(COLLAPSED_KEY) === "1";
    } catch {
      return false;
    }
  });

  useEffect(() => {
    try {
      window.localStorage.setItem(COLLAPSED_KEY, collapsed ? "1" : "0");
    } catch {
      // Storage may be unavailable (private mode); the toggle still works.
    }
  }, [collapsed]);

  return (
    <div className={`admin-shell${collapsed ? " is-collapsed" : ""}`}>
      <aside className="admin-sidebar" aria-label="Navigasi GOLFZON Admin">
        <button
          aria-expanded={!collapsed}
          aria-label={collapsed ? "Tampilkan navigasi" : "Sembunyikan navigasi"}
          className="sidebar-collapse"
          onClick={() => {
            setQuery("");
            setCollapsed((value) => !value);
          }}
          title={collapsed ? "Tampilkan navigasi" : "Sembunyikan navigasi"}
          type="button"
        >
          <CollapseIcon />
        </button>
        <div className="sidebar-scroll">
          <div className="admin-brand" title="GOLFZON Admin">
            <img src={golfzonLogo} alt="GOLFZON" />
          </div>

          <div className="sidebar-search">
            <button type="button" aria-label="Cari menu" onClick={focusSearch} tabIndex={collapsed ? 0 : -1}>
              <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                <circle cx="10.5" cy="10.5" r="7" />
                <path d="m16 16 5 5" />
              </svg>
            </button>
            <input
              ref={search}
              type="search"
              aria-label="Cari menu"
              placeholder="Cari menu"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Escape") setQuery("");
              }}
            />
            {!query && <kbd>/</kbd>}
          </div>
          {groups.length > 0 && (
            <select
              className="mobile-navigation"
              aria-label="Pilih halaman"
              value={activePage}
              onChange={(event) => onNavigate(event.target.value)}
            >
              <option value="welcome">Beranda</option>
              {canManageEmployees && <option value={employeePage.id}>{employeePage.label}</option>}
              {groups.map((group) => (
                <optgroup key={group.id} label={group.label}>
                  {group.pages.map((page) => (
                    <option key={page.id} value={page.id}>
                      {page.label}
                      {page.id === "cs-monitoring" && unread ? ` (${unread})` : ""}
                    </option>
                  ))}
                </optgroup>
              ))}
            </select>
          )}
          <nav className="sidebar-navigation" aria-label="Bagian dashboard">
            {showWelcome && (
              <button
                className="sidebar-link"
                type="button"
                aria-label="Beranda"
                title="Beranda"
                aria-current={activePage === "welcome" ? "page" : undefined}
                onClick={() => {
                  setQuery("");
                  onNavigate("welcome");
                }}
              >
                <svg
                  className="sidebar-icon"
                  aria-hidden="true"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinejoin="round"
                >
                  <path d="M3 10 12 3l9 7v11h-6v-7H9v7H3Z" />
                </svg>
                <span className="sidebar-label">Beranda</span>
              </button>
            )}
            {showEmployees && (
              <button
                type="button"
                className="sidebar-link"
                aria-label={employeePage.label}
                title={employeePage.label}
                aria-current={activePage === employeePage.id ? "page" : undefined}
                onClick={() => {
                  setQuery("");
                  onNavigate(employeePage.id);
                }}
              >
                <svg
                  aria-hidden="true"
                  className="sidebar-icon"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.8"
                >
                  <circle cx="12" cy="8" r="4" />
                  <path d="M4 21a8 6 0 0 1 16 0" />
                </svg>
                <span className="sidebar-label">{employeePage.label}</span>
              </button>
            )}
            {!showWelcome && !showEmployees && !matching.length && <p role="status">Menu tidak ditemukan</p>}
            {matching.map(({ id: groupId, label: groupLabel, Icon: GroupIcon, pages }) => {
              const open = Boolean(needle || openGroups[groupId]);
              const active = pages.some((page) => page.id === activePage);
              const groupUnread = groupId === "cs" && !open ? unread : 0;
              return (
                <div
                  className={`sidebar-group${active ? " is-active" : ""}${open ? " is-open" : ""}`}
                  key={groupId}
                >
                  <button
                    aria-controls={`sidebar-${groupId}-pages`}
                    aria-expanded={open}
                    disabled={Boolean(needle)}
                    aria-label={groupUnread ? `${groupLabel}, ${groupUnread} pesan belum dibaca` : undefined}
                    className="sidebar-link sidebar-group-toggle"
                    onClick={() => setOpenGroups((current) => ({ ...current, [groupId]: !current[groupId] }))}
                    title={groupLabel}
                    type="button"
                  >
                    <GroupIcon />
                    <span className="sidebar-label">{groupLabel}</span>
                    <UnreadBadge count={groupUnread} />
                    <ChevronIcon />
                  </button>
                  {/* In the icon rail every sub page is shown as its own icon. */}
                  <div
                    className="sidebar-disclosure"
                    inert={!collapsed && !open}
                    id={`sidebar-${groupId}-pages`}
                  >
                    <div className="sidebar-subnav">
                      {pages.map(({ id, label, Icon }) => {
                        const pageUnread = id === "cs-monitoring" ? unread : 0;
                        return (
                          <button
                            aria-current={activePage === id ? "page" : undefined}
                            aria-label={
                              pageUnread
                                ? `${label}, ${pageUnread} pesan belum dibaca`
                                : collapsed
                                  ? label
                                  : undefined
                            }
                            className="sidebar-link sidebar-sublink"
                            key={id}
                            onClick={() => {
                              setQuery("");
                              onNavigate(id);
                            }}
                            title={collapsed ? label : undefined}
                            type="button"
                          >
                            <Icon />
                            <span className="sidebar-label">{label}</span>
                            <UnreadBadge count={pageUnread} />
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              );
            })}
          </nav>

          {user && (
            <div className="sidebar-note sidebar-account">
              <strong>{user.nama || "Admin"}</strong>
              <p>
                {user.jabatan?.nama || "Karyawan"} · NIK {user.nik}
              </p>
              <p>
                {user.all_booking_outlets === true
                  ? "Booking semua outlet"
                  : user.outlet?.nama || "Outlet belum ditetapkan"}
              </p>
              <button className="sidebar-logout" onClick={onLogout} type="button">
                Keluar
              </button>
            </div>
          )}
        </div>
      </aside>

      <main className="admin-main">{children}</main>
    </div>
  );
}
