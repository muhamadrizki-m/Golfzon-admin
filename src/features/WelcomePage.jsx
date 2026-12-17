import "../styles/welcome.css";

const shortcuts = [
  ["operasional-booking", "Booking", "Lihat jadwal reservasi", "M4 5h16v16H4zM4 10h16M8 3v4M16 3v4"],
  [
    "operasional-checkin",
    "Check-in hari ini",
    "Check-in dan check-out",
    "M10 4h10v16H10M3 12h12M10 7l5 5-5 5",
  ],
  ["operasional-payment", "Pembayaran", "Cek status transaksi", "M3 5h18v14H3zM3 10h18M7 15h3"],
  ["analitik", "Ringkasan", "Laporan pendapatan", "M4 4v16h17M9 16v-5M14 16V6M19 16V9"],
  ["cs-monitoring", "Tiket pelanggan", "Balas pesan masuk", "M3 4h18v13H9l-6 4zM7 9h10M7 13h6"],
  ["cs-faq", "Kelola FAQ", "Edit tanya jawab", "M3 4h18v16H3zM9 10a3 3 0 1 1 4 2.8L12 14M12 17h.01"],
  ["fas-ruangan", "Ruangan & harga", "Cek harga dan slot", "M3 21h18M6 21V3h12v18M14 12h.5"],
  [
    "it-karyawan",
    "Master Karyawan",
    "Kelola akun karyawan",
    "M16 8a4 4 0 1 1-8 0 4 4 0 0 1 8 0ZM4 21a8 6 0 0 1 16 0",
  ],
];

export default function WelcomePage({ user, allowedPages }) {
  const links = shortcuts.filter(([id]) => allowedPages.includes(id));
  const date = new Intl.DateTimeFormat("id-ID", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "Asia/Jakarta",
  }).format(new Date());
  const outlet = user.all_booking_outlets ? "Semua outlet" : user.outlet?.nama;
  return (
    <section className="page-content welcome" aria-labelledby="welcome-title">
      <header className="welcome-hero">
        <p>{date}</p>
        <h1 id="welcome-title">{user.nama?.trim() ? `Hai, ${user.nama.trim()}!` : "Hai, Tim GOLFZON!"}</h1>
        <p className="welcome-message">Semoga harimu menyenangkan dan pekerjaanmu lancar!</p>
        <p>{[user.jabatan?.nama, outlet].filter(Boolean).join(" · ")}</p>
      </header>
      {links.length ? (
        <>
          <h2>Akses cepat</h2>
          <nav aria-label="Akses cepat" className="welcome-links">
            {links.map(([id, label, description, path]) => (
              <a key={id} href={`#${id}`}>
                <svg aria-hidden="true" viewBox="0 0 24 24">
                  <path d={path} />
                </svg>
                <span>
                  <strong>{label}</strong>
                  {description}
                </span>
                <svg aria-hidden="true" viewBox="0 0 24 24">
                  <path d="m9 6 6 6-6 6" />
                </svg>
              </a>
            ))}
          </nav>
        </>
      ) : (
        <p>Belum ada menu untuk jabatan ini. Hubungi tim IT untuk mengatur hak akses.</p>
      )}
    </section>
  );
}
