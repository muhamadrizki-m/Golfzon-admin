# GOLFZON Admin

Frontend admin berbasis React dan Vite.

## Menjalankan aplikasi

```bash
npm install
npm run dev
```

## Struktur kode

- `src/components` berisi komponen umum dan kerangka navigasi.
- `src/features/operational` berisi ringkasan booking, filter, detail booking, dan transaksi.
- `src/features/analytics` berisi tren, prediksi keterisian, dan segmentasi pelanggan.
- `src/styles` berisi CSS yang dipisah menurut bagian aplikasi.

Data di folder `mockData.js` hanya untuk pratinjau. Aplikasi ini belum tersambung ke API. Angka pada halaman Analitik adalah simulasi dan tidak boleh dipakai sebagai laporan operasional.

## Navigasi dan pengujian

Menu Booking, Manajemen Tiket dan Ruangan memakai tab. URL hash seperti #operasional-checkin, #cs-my-tickets dan #fas-slot dapat dibuka ulang. Konfigurasi ruangan dan unit tetap mengikuti akses IT. Browser memuat halaman data secara berurutan supaya filter, hitungan tab dan ekspor mencakup seluruh rentang.

Jalankan npm test dan npm run build. Rilis Golfzon-Services terlebih dahulu, lalu GolfzonAnalyst, kemudian Admin. Dashboard contoh berada di fixtures/analytics dan tidak diimpor aplikasi.

## Pemeriksaan kode lokal

Gunakan `npm run lint`, `npm run format:check` dan `npm test` untuk memeriksa kode. Jalankan `npm run format` untuk menerapkan Prettier.
