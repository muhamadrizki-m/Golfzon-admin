import { useEffect, useState } from "react";
import AdminLayout from "./components/layout/AdminLayout.jsx";
import {
  AnalyticsSummaryPage,
  EvaluationPage,
  PredictionPage,
  SegmentsPage,
} from "./features/analytics/AlgorithmResultsPage.jsx";
import LoginPage, { ChangePasswordPage } from "./features/auth/LoginPage.jsx";
import BookingPage from "./features/operational/BookingPage.jsx";
import PaymentPage from "./features/operational/PaymentPage.jsx";
import CustomerServicePage, { MyTicketsPage } from "./features/support/CustomerServicePage.jsx";
import ReplyFormatsPage from "./features/support/ReplyFormatsPage.jsx";
import FaqManagementPage from "./features/support/FaqManagementPage.jsx";
import MasterDataPage from "./features/it/MasterDataPage.jsx";
import RoomPricesPage from "./features/facility/RoomPricesPage.jsx";
import { MASTER_DATA_PAGES } from "./features/it/masterDataPages.js";
import { apiRequest, UNAUTHORIZED_EVENT } from "./services/apiClient.js";

const PAGES = {
  "operasional-booking": { Component: BookingPage, menu: "operasional" },
  "operasional-payment": { Component: PaymentPage, menu: "operasional" },
  analitik: { Component: AnalyticsSummaryPage, menu: "analitik" },
  "analitik-prediksi": { Component: PredictionPage, menu: "analitik" },
  "analitik-segmentasi": { Component: SegmentsPage, menu: "analitik" },
  "analitik-evaluasi": { Component: EvaluationPage, menu: "analitik" },
  "cs-monitoring": { Component: CustomerServicePage, menu: "cs" },
  "cs-my-tickets": { Component: MyTicketsPage, menu: "cs" },
  "cs-format": { Component: ReplyFormatsPage, menu: "cs" },
  "cs-faq": { Component: FaqManagementPage, menu: "cs" },
  "fas-ruangan": { Component: RoomPricesPage, menu: "fasilitas" },
  // IT Operation: one master-data CRUD page per submenu.
  ...Object.fromEntries(MASTER_DATA_PAGES.map((page) => [page.id, {
    Component: function MasterDataSubPage(props) {
      return <MasterDataPage entityKey={page.key} {...props} />;
    },
    menu: page.menu,
  }])),
};

export default function App() {
  const [activePage, setActivePage] = useState("operasional-booking");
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
      setUser(null);
    }
  }

  if (user === undefined) {
    return <main className="login-shell"><p className="login-hint">Memeriksa sesi…</p></main>;
  }

  if (!user) {
    return (
      <>
        {sessionError && <p className="session-banner" role="alert">{sessionError}</p>}
        <LoginPage onSignedIn={(signedInUser) => {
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
  const currentPage = allowedPages.includes(activePage) ? activePage : allowedPages[0];
  const ActivePage = currentPage ? PAGES[currentPage].Component : null;

  return (
    <AdminLayout activePage={currentPage} menus={menus} onLogout={logout} onNavigate={setActivePage} user={user}>
      {ActivePage ? (
        <ActivePage user={user} />
      ) : (
        <div className="data-state data-state--error">
          <strong>Belum ada menu untuk jabatan ini</strong>
          <p>Minta tim IT menambahkan akses menu untuk jabatan {user.jabatan?.nama || "ini"}.</p>
        </div>
      )}
    </AdminLayout>
  );
}
