import CopyButton from "../../../components/common/CopyButton.jsx";
import StatusBadge from "../../../components/common/StatusBadge.jsx";
import { paymentStatusLabels } from "../data/statusLabels.js";
import { formatMoney, formatShortDate } from "../utils/dateAndMoney.js";

function getSettledTime(transaction) {
  if (transaction.status === "paid") return transaction.paidAt;
  if (transaction.status === "expired") return transaction.expiresAt;
  return null;
}

export default function TransactionsTable({ transactions, onDetail, sortDirection = "desc", onSort }) {
  if (transactions.length === 0) {
    return (
      <div className="empty-state">
        <strong>Tidak ada transaksi yang cocok</strong>
        <p>Ubah rentang tanggal, tab, atau filter untuk melihat data contoh lainnya.</p>
      </div>
    );
  }

  return (
    <div className="table-scroll">
      <table className="data-table list-table transaction-table">
        <thead>
          <tr>
            <th scope="col">Status</th>
            <th scope="col">Dibuat</th>
            <th scope="col">Selesai</th>
            <th aria-sort={sortDirection === "asc" ? "ascending" : "descending"} scope="col">
              {onSort ? (
                <button className="sort-button" onClick={onSort} type="button">
                  ID transaksi
                  <svg
                    aria-hidden="true"
                    className={`sort-chevron${sortDirection === "asc" ? " is-asc" : ""}`}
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
                </button>
              ) : (
                "ID transaksi"
              )}
            </th>
            <th scope="col">Kode booking</th>
            <th scope="col">Pelanggan</th>
            <th scope="col">Nominal</th>
            <th scope="col">
              <span className="visually-hidden">Aksi</span>
            </th>
            <th scope="col">
              <span className="visually-hidden">Salin</span>
            </th>
          </tr>
        </thead>
        <tbody>
          {transactions.map((transaction) => {
            const settled = getSettledTime(transaction);
            return (
              <tr key={transaction.id}>
                <td>
                  <StatusBadge label={paymentStatusLabels[transaction.status]} status={transaction.status} />
                </td>
                <td className="cell-muted">{formatShortDate(transaction.createdAt)}</td>
                <td className="cell-strong">{settled ? formatShortDate(settled) : "—"}</td>
                <td className="cell-muted">{transaction.id}</td>
                <td className="cell-muted">{transaction.bookingId}</td>
                <td>{transaction.customerName}</td>
                <td className="cell-strong">{formatMoney(transaction.amount)}</td>
                <td>
                  <button
                    aria-label={`Lihat detail transaksi ${transaction.id}`}
                    className="row-action-link"
                    onClick={() => onDetail(transaction)}
                    type="button"
                  >
                    Lihat detail
                  </button>
                </td>
                <td className="menu-cell">
                  <CopyButton label={`Salin ID transaksi ${transaction.id}`} text={transaction.id} />
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
