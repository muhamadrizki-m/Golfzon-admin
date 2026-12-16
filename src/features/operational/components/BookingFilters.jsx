import DateRangePicker from "../../../components/common/DateRangePicker.jsx";

export default function BookingFilters({ filters, onChange, year, presets, locations = [] }) {
  function updateFilter(event) {
    const { name, value } = event.target;
    onChange((current) => ({ ...current, [name]: value }));
  }

  return (
    <div className="list-filters" aria-label="Filter daftar booking">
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
        <span className="filter-label">Status booking</span>
        <select aria-label="Status booking" name="bookingStatus" onChange={updateFilter} value={filters.bookingStatus}>
          <option value="all">Semua status</option>
          <option value="confirmed">Terkonfirmasi</option>
          <option value="pending">Menunggu</option>
          <option value="completed">Selesai</option>
          <option value="cancelled">Dibatalkan</option>
          <option value="no_show">Tidak hadir</option>
        </select>
      </label>

      <DateRangePicker
        allowWholeMonth
        from={filters.from}
        fromLabel="Tanggal main dari"
        max={`${year}-12-31`}
        min={`${year}-01-01`}
        onChange={(range) => onChange((current) => ({ ...current, ...range }))}
        presets={presets}
        showLabels
        to={filters.to}
        toLabel="Tanggal main sampai"
      />

      <label className="filter-field">
        <span className="filter-label">Cari booking</span>
        <input
          aria-label="Cari kode booking atau pelanggan"
          autoComplete="off"
          name="search"
          onChange={updateFilter}
          placeholder="Masukkan kode booking"
          type="search"
          value={filters.search}
        />
      </label>
    </div>
  );
}
