import { useState } from "react";
import { apiRequest } from "../../services/apiClient.js";

function Brand() {
  return (
    <div className="login-brand">
      <span className="admin-brand-name">GOLFZON</span>
      <span className="admin-brand-caption">ADMIN</span>
    </div>
  );
}

// Staff sign in with their NIK and password (table m_karyawan).
export default function LoginPage({ onSignedIn }) {
  const [nik, setNik] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function submit(event) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      const data = await apiRequest("/app/admin/auth/login", { method: "POST", body: { nik, password } });
      setPassword("");
      onSignedIn(data.karyawan);
    } catch (loginError) {
      setError(loginError.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="login-shell">
      <section className="login-card" aria-labelledby="login-title">
        <Brand />
        <h1 id="login-title">Masuk ke ruang admin</h1>
        <p className="login-hint">Gunakan NIK dan password karyawan.</p>

        {error && (
          <p className="login-message login-message--error" role="alert">
            {error}
          </p>
        )}

        <form className="login-form" onSubmit={submit}>
          <label className="filter-field">
            <span className="filter-label">NIK</span>
            <input
              autoCapitalize="none"
              autoComplete="username"
              onChange={(event) => setNik(event.target.value)}
              required
              value={nik}
            />
          </label>
          <label className="filter-field">
            <span className="filter-label">Password</span>
            <input
              autoComplete="current-password"
              onChange={(event) => setPassword(event.target.value)}
              required
              type="password"
              value={password}
            />
          </label>
          <button className="primary-pill login-submit" disabled={busy} type="submit">
            {busy ? "Memeriksa…" : "Masuk"}
          </button>
        </form>
      </section>
    </main>
  );
}

// Shown after signing in while the account still has its default password.
export function ChangePasswordPage({ karyawan, onChanged, onLogout }) {
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [confirm, setConfirm] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function submit(event) {
    event.preventDefault();
    if (next !== confirm) {
      setError("Konfirmasi password baru tidak sama.");
      return;
    }
    setBusy(true);
    setError("");
    try {
      const data = await apiRequest("/app/admin/auth/change-password", {
        method: "POST",
        body: { current_password: current, new_password: next },
      });
      onChanged(data.karyawan);
    } catch (changeError) {
      setError(changeError.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="login-shell">
      <section className="login-card" aria-labelledby="change-title">
        <Brand />
        <h1 id="change-title">Ganti password</h1>
        <p className="login-hint">
          Halo {karyawan.nama}. Akun ini masih memakai password bawaan. Buat password baru (minimal 8
          karakter) sebelum melanjutkan.
        </p>

        {error && (
          <p className="login-message login-message--error" role="alert">
            {error}
          </p>
        )}

        <form className="login-form" onSubmit={submit}>
          <label className="filter-field">
            <span className="filter-label">Password saat ini</span>
            <input
              autoComplete="current-password"
              onChange={(event) => setCurrent(event.target.value)}
              required
              type="password"
              value={current}
            />
          </label>
          <label className="filter-field">
            <span className="filter-label">Password baru</span>
            <input
              autoComplete="new-password"
              minLength={8}
              onChange={(event) => setNext(event.target.value)}
              required
              type="password"
              value={next}
            />
          </label>
          <label className="filter-field">
            <span className="filter-label">Ulangi password baru</span>
            <input
              autoComplete="new-password"
              minLength={8}
              onChange={(event) => setConfirm(event.target.value)}
              required
              type="password"
              value={confirm}
            />
          </label>
          <button className="primary-pill login-submit" disabled={busy} type="submit">
            {busy ? "Menyimpan…" : "Simpan password"}
          </button>
          <div className="login-links">
            <button disabled={busy} onClick={onLogout} type="button">
              Keluar
            </button>
          </div>
        </form>
      </section>
    </main>
  );
}
