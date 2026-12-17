import { useEffect, useState } from "react";
import { navigationFor, readPage, navigate } from "./navigation.js";
import AdminLayout from "./components/layout/AdminLayout.jsx";
import {
  AnalyticsSummaryPage,
  EvaluationPage,
  PredictionPage,
  SegmentsPage,
} from "./features/analytics/AlgorithmResultsPage.jsx";
import LoginPage, { ChangePasswordPage } from "./features/auth/LoginPage.jsx";
import WelcomePage from "./features/WelcomePage.jsx";
import BookingPage from "./features/operational/BookingPage.jsx";
import PaymentPage from "./features/operational/PaymentPage.jsx";
import CheckInPage from "./features/operational/CheckInPage.jsx";
import CustomerServicePage from "./features/support/CustomerServicePage.jsx";
import ReplyFormatsPage from "./features/support/ReplyFormatsPage.jsx";
import FaqManagementPage from "./features/support/FaqManagementPage.jsx";
import MasterDataPage from "./features/it/MasterDataPage.jsx";
import RoomPricesPage from "./features/facility/RoomPricesPage.jsx";
import RoomSlotsPage from "./features/facility/RoomSlotsPage.jsx";
import { IT_PAGES } from "./features/it/masterDataPages.js";
import { apiRequest, UNAUTHORIZED_EVENT } from "./services/apiClient.js";

const PAGES = {
  "operasional-booking": { Component: BookingPage, menu: "operasional" },
  "operasional-payment": { Component: PaymentPage, menu: "operasional" },
  "operasional-checkin": { Component: CheckInPage, menu: "operasional" },
  analitik: { Component: AnalyticsSummaryPage, menu: "analitik" },
  "analitik-prediksi": { Component: PredictionPage, menu: "analitik" },
  "analitik-segmentasi": { Component: SegmentsPage, menu: "analitik" },
  "cs-monitoring": { Component: CustomerServicePage, menu: "cs" },
  "cs-my-tickets": { Component: CustomerServicePage, menu: "cs", props: { onlyMyClaims: true } },
  "cs-format": { Component: ReplyFormatsPage, menu: "cs" },
  "cs-faq": { Component: FaqManagementPage, menu: "cs" },
  "fas-ruangan": { Component: RoomPricesPage, menu: "fasilitas" },
  "fas-slot": { Component: RoomSlotsPage, menu: "fasilitas" },
  // IT Operation: one master-data CRUD page per submenu.
  ...Object.fromEntries(
    IT_PAGES.map((page) => [
      page.id,
      {
        Component: function MasterDataSubPage(props) {
          return <MasterDataPage entityKey={page.key} {...props} />;
        },
        menu: page.menu,
      },
    ]),
  ),
  "it-tiket-selesai": { Component: CustomerServicePage, menu: "it", props: { archive: true } },
  "it-evaluasi-model": { Component: EvaluationPage, menu: "it" },
};

export default function App() {
  const [activePage, setActivePage] = useState(readPage);
  useEffect(() => {
    const update = () => setActivePage(readPage());
    window.addEventListener("hashchange", update);
    return () => window.removeEventListener("hashchange", update);
  }, []);
  // undefined: still checking the session; null: signed out.
  const [user, setUser] = useState(undefined);
  const [sessionError, setSessionError] = useState("");

  useEffect(() => {
    let active = true;
    apiRequest("/app/admin/auth/me")
      .then((data) => {
        if (active) setUser(data.karyawan || null);
      })
      .catch((error) => {
        if (!active) return;
        setSessionError(error.status === 0 ? error.message : "");
        setUser(null);
      });

    const signOut = () => setUser(null);
    window.addEventListener(UNAUTHORIZED_EVENT, signOut);
    return () => {
      active = false;
      window.removeEventListener(UNAUTHORIZED_EVENT, signOut);
    };
  }, []);

  async function logout() {
    try {
      await apiRequest("/app/admin/auth/logout", { method: "POST" });
    } finally {
      navigate("welcome");
      setUser(null);
    }
  }

  if (user === undefined) {
    return (
      <main className="login-shell">
        <p className="login-hint">Memeriksa sesi…</p>
      </main>
    );
  }

  if (!user) {
    return (
      <>
        {sessionError && (
          <p className="session-banner" role="alert">
            {sessionError}
          </p>
        )}
        <LoginPage
          onSignedIn={(signedInUser) => {
            setSessionError("");
            setUser(signedInUser);
          }}
        />
      </>
    );
  }

  if (user.must_change_password) {
    return <ChangePasswordPage karyawan={user} onChanged={setUser} onLogout={logout} />;
  }

  // Menus come from the jabatan (m_jabatan.akses_menu); the API checks them too.
  const menus = user.jabatan?.akses_menu || [];
  const allowedPages = Object.keys(PAGES).filter((id) => menus.includes(PAGES[id].menu));
  const currentPage = allowedPages.includes(activePage) ? activePage : "welcome";
  const { parent, tabs } = navigationFor(currentPage, allowedPages);
  const ActivePage = PAGES[currentPage]?.Component;

  return (
    <AdminLayout activePage={parent} menus={menus} onLogout={logout} onNavigate={navigate} user={user}>
      {tabs.length > 1 && (
        <div className="page-content module-nav">
          <nav className="segmented" aria-label="Tampilan modul">
            {tabs.map(([id, label]) => (
              <a key={id} href={`#${id}`} aria-current={currentPage === id ? "page" : undefined}>
                {label}
              </a>
            ))}
          </nav>
        </div>
      )}
      {ActivePage ? (
        <ActivePage key={currentPage} user={user} {...PAGES[currentPage].props} />
      ) : (
        <WelcomePage user={user} allowedPages={allowedPages} />
      )}
    </AdminLayout>
  );
}
