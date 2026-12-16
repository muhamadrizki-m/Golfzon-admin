import CopyButton from "../../../components/common/CopyButton.jsx";
import StatusBadge from "../../../components/common/StatusBadge.jsx";
import { bookingStageLabels } from "../data/statusLabels.js";
import { formatShortDate } from "../utils/dateAndMoney.js";

function SortChevron({ direction }) {
  return (
    <svg
      aria-hidden="true"
      className={`sort-chevron${direction === "asc" ? " is-asc" : ""}`}
      fill="none"
      viewBox="0 0 24 24"
    >
      <path
        d="m7 10 5 5 5-5"
        stroke="currentColor"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="2.2"
      />
    </svg>
  );
}

export default function BookingTable({
  bookings,
  onDetail,
  sortDirection = "desc",
  onSort,
  emptyTitle = "Tidak ada booking yang cocok",
  emptyText = "Ubah rentang tanggal, tab, atau filter untuk melihat booking lainnya.",
}) {
  if (bookings.length === 0) {
    return (
      <div className="empty-state">
        <strong>{emptyTitle}</strong>
        <p>{emptyText}</p>
      </div>
    );
  }

  return (
    <div className="table-scroll">
      <table className="data-table list-table booking-table">
        <thead>
          <tr>
            <th scope="col">Status</th>
            <th scope="col">Dipesan</th>
            <th aria-sort={sortDirection === "asc" ? "ascending" : "descending"} scope="col">
              {onSort ? (
                <button className="sort-button" onClick={onSort} type="button">
                  Tanggal main
                  <SortChevron direction={sortDirection} />
                </button>
              ) : (
                "Tanggal main"
              )}
            </th>
            <th scope="col">Kode booking</th>
            <th scope="col">Jam</th>
            <th scope="col">Pelanggan</th>
            <th scope="col">Lokasi &amp; ruangan</th>
            <th scope="col">
              <span className="visually-hidden">Aksi</span>
            </th>
            <th scope="col">
              <span className="visually-hidden">Salin</span>
            </th>
          </tr>
        </thead>
        <tbody>
          {bookings.map((booking) => {
            return (
              <tr key={booking.id}>
                <td>
                  <StatusBadge label={bookingStageLabels[booking.stage]} status={booking.stage} />
                </td>
                <td className="cell-muted">{formatShortDate(booking.bookedOn)}</td>
                <td className="cell-strong">{formatShortDate(booking.playDate)}</td>
                <td className="cell-muted">{booking.id}</td>
                <td className="cell-muted">
                  {booking.startTime}–{booking.endTime}
                </td>
                <td>{booking.customerName}</td>
                <td className="amount-cell">
                  <span>{booking.location?.replace(/^Golfzon\s+/i, "")}</span>
                  <span className="amount-sub">{booking.room}</span>
                </td>
                <td>
                  <button
                    aria-label={`Lihat detail booking ${booking.id}`}
                    className="row-action-link"
                    onClick={() => onDetail(booking)}
                    type="button"
                  >
                    Lihat detail
                  </button>
                </td>
                <td className="menu-cell">
                  <CopyButton label={`Salin kode booking ${booking.id}`} text={booking.id} />
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
