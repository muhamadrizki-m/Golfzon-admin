const groups = [
  [
    ["operasional-booking", "Semua Booking"],
    ["operasional-checkin", "Check-in Hari Ini"],
  ],
  [
    ["cs-monitoring", "Semua Tiket"],
    ["cs-my-tickets", "Tiket Saya"],
  ],
  [
    ["fas-ruangan", "Ruangan & Harga"],
    ["fas-slot", "Slot Ruangan"],
    ["it-ruangan", "Konfigurasi Ruangan"],
    ["it-unit", "Konfigurasi Unit"],
  ],
];

export function navigationFor(id, allowed) {
  const group = groups.find((items) => items.some(([key]) => key === id)) || [];
  const tabs = group.filter(([key]) => allowed.includes(key));
  return { parent: tabs[0]?.[0] ?? id, tabs };
}

export function readPage() {
  return window.location.hash.slice(1) || "operasional-booking";
}

export function navigate(id) {
  window.location.hash = id;
}
