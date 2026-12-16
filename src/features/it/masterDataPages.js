// IT Operation submenus: one master-data CRUD page each. `key` must match an entity in
// Golfzon-Services src/config/masterDataEntities.js. Management uses the simpler
// "Ruangan & Harga" page (features/facility) instead of the room setup pages.
export const IT_PAGES = [
  { id: "it-karyawan", key: "karyawan", label: "Karyawan" },
  { id: "it-jabatan", key: "jabatan", label: "Jabatan & Hak Akses" },
  { id: "it-pelanggan", key: "pelanggan", label: "Akun Pelanggan" },
  { id: "it-outlet", key: "outlet", label: "Outlet" },
  { id: "it-ruangan", key: "penawaran", label: "Data Ruangan" },
  { id: "it-unit", key: "unit", label: "Unit / Slot" },
  { id: "it-tipe-ruangan", key: "tipe_ruangan", label: "Jenis Ruangan" },
  { id: "it-tipe-alat", key: "tipe_alat", label: "Alat" },
  { id: "it-media", key: "media", label: "Media Situs" },
].map((page) => ({ ...page, menu: "it" }));

export const MASTER_DATA_PAGES = IT_PAGES;
