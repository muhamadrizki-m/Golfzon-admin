import DateRangePicker from "../../../components/common/DateRangePicker.jsx";

export default function PaymentFilters({ filters, onChange, presets, min, max, locations = [] }) {
  function updateFilter(event) {
    const { name, value } = event.target;
    onChange((current) => ({ ...current, [name]: value }));
  }

  return (
    <div className="list-filters" aria-label="Filter daftar transaksi">
      <label className="filter-field">
        <span className="filter-label">Lokasi</span>
        <select aria-label="Lokasi" name="location" onChange={updateFilter} value={filters.location}>
          <option value="all">Semua lokasi</option>
          {locations.map((location) => (
            <option key={location} value={location}>{location}</option>
          ))}
        </select>
      </label>

      <label className="filter-field">
        <span className="filter-label">Status pembayaran</span>
        <select aria-label="Status pembayaran" name="status" onChange={updateFilter} value={filters.status}>
          <option value="all">Semua status</option>
          <option value="paid">Berhasil</option>
          <option value="unpaid">Menunggu</option>
          <option value="expired">Kedaluwarsa</option>
        </select>
      </label>

      <DateRangePicker
        allowWholeMonth
        from={filters.from}
        fromLabel="Dibuat dari"
        max={max}
        min={min}
        onChange={(range) => onChange((current) => ({ ...current, ...range }))}
        presets={presets}
        showLabels
        to={filters.to}
        toLabel="Dibuat sampai"
      />

      <label className="filter-field">
        <span className="filter-label">Cari transaksi</span>
        <input
          aria-label="Cari ID transaksi, booking, atau pelanggan"
          autoComplete="off"
          name="search"
          onChange={updateFilter}
          placeholder="Masukkan ID transaksi"
          type="search"
          value={filters.search}
        />
      </label>
    </div>
  );
}
