// Reply templates for Customer Service (menu Customer Service → Format Balasan).
//
// Automatic fields, filled in on the page:
//   {salam}      Selamat pagi / siang / sore / malam (Jakarta time)
//   {nama_cs}    the signed-in agent's name (editable on the page)
//   {pelanggan}  customer's name, or "Kak" when left empty
//   {outlet}     the agent's outlet, or "GOLFZON"
// Fields in [square brackets] are left for the agent to fill in by hand before sending.

export const TEMPLATE_CATEGORIES = [
  { id: "pembuka", label: "Salam pembuka" },
  { id: "booking", label: "Booking" },
  { id: "pembayaran", label: "Pembayaran" },
  { id: "informasi", label: "Informasi" },
  { id: "kendala", label: "Kendala" },
  { id: "penutup", label: "Penutup" },
];

export const REPLY_TEMPLATES = [
  {
    id: "salam-pembuka",
    category: "pembuka",
    title: "Salam pembuka",
    text: "{salam}, {pelanggan}! Saya {nama_cs} dari Customer Service GOLFZON. Terima kasih sudah menghubungi kami. Ada yang bisa saya bantu?",
  },
  {
    id: "lanjut-dari-assist",
    category: "pembuka",
    title: "Melanjutkan dari GOLFZON Assist",
    text: "Halo {pelanggan}, saya {nama_cs} dari Customer Service GOLFZON. Saya sudah membaca percakapan Anda dengan GOLFZON Assist dan akan membantu melanjutkannya.",
  },
  {
    id: "mohon-menunggu",
    category: "pembuka",
    title: "Mohon menunggu",
    text: "Terima kasih sudah menunggu, {pelanggan}. Saya sedang mengecek informasinya, mohon tunggu sebentar ya.",
  },
  {
    id: "minta-kode-booking",
    category: "booking",
    title: "Minta kode booking",
    text: "Boleh dibantu informasikan kode booking dan nama pemesan, {pelanggan}? Kode booking dapat dilihat di menu My Booking pada aplikasi GOLFZON.",
  },
  {
    id: "konfirmasi-booking",
    category: "booking",
    title: "Konfirmasi booking",
    text: "Booking Anda dengan kode [kode booking] untuk tanggal [tanggal] pukul [jam] di {outlet} sudah terkonfirmasi. Sampai jumpa di GOLFZON, {pelanggan}!",
  },
  {
    id: "ubah-jadwal",
    category: "booking",
    title: "Ubah jadwal (reschedule)",
    text: "Untuk mengubah jadwal, mohon informasikan tanggal dan jam baru yang diinginkan, {pelanggan}. Perubahan jadwal mengikuti ketersediaan bay pada waktu tersebut.",
  },
  {
    id: "slot-penuh",
    category: "booking",
    title: "Slot penuh, tawarkan jam lain",
    text: "Mohon maaf, {pelanggan}, slot pada [tanggal] pukul [jam] sudah penuh. Slot yang masih tersedia: [jam alternatif]. Apakah ingin saya bantu pindahkan ke salah satunya?",
  },
  {
    id: "pembayaran-dicek",
    category: "pembayaran",
    title: "Pembayaran sedang dicek",
    text: "Pembayaran untuk booking [kode booking] sedang kami cek, {pelanggan}. Status biasanya diperbarui otomatis beberapa menit setelah pembayaran berhasil.",
  },
  {
    id: "pembayaran-kedaluwarsa",
    category: "pembayaran",
    title: "Batas waktu pembayaran habis",
    text: "Batas waktu pembayaran untuk booking [kode booking] sudah habis, sehingga booking otomatis dibatalkan. Silakan buat booking baru melalui aplikasi, {pelanggan}.",
  },
  {
    id: "pengembalian-dana",
    category: "pembayaran",
    title: "Pengembalian dana diproses",
    text: "Pengajuan pengembalian dana untuk booking [kode booking] sudah kami terima dan sedang diproses. Dana akan dikembalikan ke metode pembayaran semula dalam [jumlah] hari kerja.",
  },
  {
    id: "jam-operasional",
    category: "informasi",
    title: "Jam operasional",
    text: "{outlet} buka setiap hari pukul [jam buka]–[jam tutup] WIB. Booking dapat dilakukan kapan saja melalui aplikasi GOLFZON.",
  },
  {
    id: "jenis-simulator",
    category: "informasi",
    title: "Jenis simulator",
    text: "Di {outlet} tersedia simulator GDR Plus, Two Vision, dan Vision Standar. Booking dihitung per jam dan dapat dilakukan melalui menu Booking di aplikasi.",
  },
  {
    id: "minta-detail-kendala",
    category: "kendala",
    title: "Minta detail kendala",
    text: "Agar dapat kami bantu lebih cepat, boleh dijelaskan kendala yang dialami, {pelanggan}? Mohon sertakan juga langkah yang dilakukan sebelum kendala muncul.",
  },
  {
    id: "permintaan-maaf",
    category: "kendala",
    title: "Permintaan maaf",
    text: "Mohon maaf atas ketidaknyamanan yang Anda alami, {pelanggan}. Saya {nama_cs} akan membantu menyelesaikannya secepatnya.",
  },
  {
    id: "eskalasi",
    category: "kendala",
    title: "Diteruskan ke tim terkait",
    text: "Kendala ini perlu kami teruskan ke tim terkait. Kami akan mengabari Anda melalui chat ini paling lambat [waktu]. Mohon maaf atas ketidaknyamanannya, {pelanggan}.",
  },
  {
    id: "ada-lagi",
    category: "penutup",
    title: "Menanyakan kebutuhan lain",
    text: "Apakah ada hal lain yang bisa saya bantu, {pelanggan}?",
  },
  {
    id: "penutup",
    category: "penutup",
    title: "Salam penutup",
    text: "Terima kasih sudah menghubungi GOLFZON, {pelanggan}. Saya {nama_cs} izin menutup percakapan ini. Semoga harinya menyenangkan!",
  },
  {
    id: "tidak-ada-respons",
    category: "penutup",
    title: "Pelanggan tidak membalas",
    text: "Karena belum ada balasan, percakapan ini akan kami tutup ya, {pelanggan}. Jika masih membutuhkan bantuan, silakan kirim pesan kembali kapan saja.",
  },
];
