import DateRangePicker from "../../../components/common/DateRangePicker.jsx";
import LocationField from "./LocationField.jsx";

export default function PaymentFilters({
  filters,
  onChange,
  presets,
  min,
  max,
  locations = [],
  fixedOutlet = null,
}) {
  function updateFilter(event) {
    const { name, value } = event.target;
    onChange((current) => ({ ...current, [name]: value }));
  }

  return (
    <div className="list-filters" aria-label="Filter daftar transaksi">
      <LocationField
        fixedOutlet={fixedOutlet}
        locations={locations}
        onChange={updateFilter}
        value={filters.location}
      />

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
