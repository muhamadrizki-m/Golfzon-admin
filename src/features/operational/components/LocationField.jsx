// Location filter for the operational lists. Staff assigned to an outlet only get
// that outlet's data from the API, so they see the outlet as a fixed field instead
// of a "Semua lokasi" choice.
export default function LocationField({ value, onChange, locations = [], fixedOutlet = null }) {
  if (fixedOutlet) {
    return (
      <div className="filter-field">
        <span className="filter-label">Lokasi</span>
        <span className="filter-fixed" title="Data dibatasi ke outlet tempat kamu bertugas">
          {fixedOutlet}
        </span>
      </div>
    );
  }
  return (
    <label className="filter-field">
      <span className="filter-label">Lokasi</span>
      <select aria-label="Lokasi" name="location" onChange={onChange} value={value}>
        <option value="all">Semua lokasi</option>
        {locations.map((location) => (
          <option key={location} value={location}>
            {location}
          </option>
        ))}
      </select>
    </label>
  );
}
