export default function BookingFilters({ filters, onChange }) {
  function updateFilter(event) {
    const { name, value } = event.target;
    onChange((current) => ({ ...current, [name]: value }));
  }

  return (
    <div className="booking-filters" aria-label="Filter daftar booking">
      <label className="filter-field filter-search">
        <span>Cari booking atau pelanggan</span>
        <input
          autoComplete="off"
          name="search"
          onChange={updateFilter}
          placeholder="Contoh: SIM-26041"
          type="search"
          value={filters.search}
        />
      </label>

      <label className="filter-field">
        <span>Dari tanggal bermain</span>
        <input name="from" onChange={updateFilter} type="date" value={filters.from} />
      </label>

      <label className="filter-field">
        <span>Sampai tanggal bermain</span>
        <input name="to" onChange={updateFilter} type="date" value={filters.to} />
      </label>

      <label className="filter-field">
        <span>Lokasi</span>
        <select name="location" onChange={updateFilter} value={filters.location}>
          <option value="all">Semua lokasi</option>
          <option value="Golfzon Wijaya">Golfzon Wijaya</option>
          <option value="Golfzon Ritz-Carlton">Golfzon Ritz-Carlton</option>
        </select>
      </label>

      <label className="filter-field">
        <span>Status booking</span>
        <select name="bookingStatus" onChange={updateFilter} value={filters.bookingStatus}>
          <option value="all">Semua status</option>
          <option value="completed">Selesai</option>
          <option value="confirmed">Terkonfirmasi</option>
          <option value="pending">Menunggu</option>
          <option value="cancelled">Dibatalkan</option>
          <option value="no_show">Tidak hadir</option>
        </select>
      </label>

      <label className="filter-field">
        <span>Status pembayaran</span>
        <select name="paymentStatus" onChange={updateFilter} value={filters.paymentStatus}>
          <option value="all">Semua status</option>
          <option value="paid">Berhasil</option>
          <option value="unpaid">Menunggu</option>
          <option value="expired">Kedaluwarsa</option>
          <option value="failed">Gagal</option>
          <option value="cancelled">Dibatalkan</option>
        </select>
      </label>
    </div>
  );
}
