import DateRangePicker from "../../../components/common/DateRangePicker.jsx";
import LocationField from "./LocationField.jsx";

export default function BookingFilters({
  filters,
  onChange,
  year,
  presets,
  locations = [],
  fixedOutlet = null,
}) {
  function updateFilter(event) {
    const { name, value } = event.target;
    onChange((current) => ({ ...current, [name]: value }));
  }

  const dateLabel = filters.dateBy === "created" ? "Tanggal pesan" : "Tanggal main";

  return (
    <div className="list-filters list-filters--four" aria-label="Filter daftar booking">
      <LocationField
        fixedOutlet={fixedOutlet}
        locations={locations}
        onChange={updateFilter}
        value={filters.location}
      />

      <label className="filter-field">
        <span className="filter-label">Filter tanggal</span>
        <select
          aria-label="Filter tanggal berdasarkan"
          name="dateBy"
          onChange={updateFilter}
          value={filters.dateBy}
        >
          <option value="play">Tanggal main</option>
          <option value="created">Tanggal pesan</option>
        </select>
      </label>

      <DateRangePicker
        allowWholeMonth
        from={filters.from}
        fromLabel={`${dateLabel} dari`}
        max={`${year}-12-31`}
        min={`${year}-01-01`}
        onChange={(range) => onChange((current) => ({ ...current, ...range }))}
        presets={presets}
        showLabels
        to={filters.to}
        toLabel={`${dateLabel} sampai`}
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
