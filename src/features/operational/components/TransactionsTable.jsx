import { paymentStatusLabels } from "../data/mockOperationalData.js";
import { formatDate, formatMoney, formatTime } from "../utils/dateAndMoney.js";

function getTransactionTime(transaction) {
  if (transaction.status === "paid") return transaction.paidAt;
  if (transaction.status === "expired") return transaction.expiresAt;
  return null;
}

export default function TransactionsTable({ transactions }) {
  return (
    <section className="transactions-section" aria-labelledby="transactions-title">
      <div className="section-heading">
        <div>
          <h2 id="transactions-title">Transaksi website</h2>
          <p>Berisi transaksi yang dibuat melalui website. Semua baris adalah data contoh.</p>
        </div>
        <span className="section-meta">QRIS</span>
      </div>

      <div className="table-scroll">
        <table className="data-table transaction-table">
          <thead>
            <tr>
              <th scope="col">Transaksi</th>
              <th scope="col">Booking</th>
              <th scope="col">Nominal</th>
              <th scope="col">Waktu</th>
              <th scope="col">Status</th>
            </tr>
          </thead>
          <tbody>
            {transactions.map((transaction) => {
              const dateValue = getTransactionTime(transaction);
              return (
                <tr key={transaction.id}>
                  <td>{transaction.id}</td>
                  <td>{transaction.bookingId}</td>
                  <td>{formatMoney(transaction.amount)}</td>
                  <td>
                    {dateValue ? `${formatDate(dateValue)} · ${formatTime(dateValue)} WIB` : "Belum dibayar"}
                  </td>
                  <td>
                    <span className={`status-label status-${transaction.status}`}>
                      {paymentStatusLabels[transaction.status] || transaction.status}
                    </span>
                  </td>
                </tr>
              );
            })}
            {transactions.length === 0 && (
              <tr><td className="table-empty" colSpan="5">Tidak ada transaksi contoh pada rentang ini.</td></tr>
            )}
          </tbody>
        </table>
      </div>
      <p className="table-footnote">
        Pembayaran berhasil memakai paid_at. Transaksi kedaluwarsa memakai expires_at sebagai acuan sementara, perlu dikonfirmasi backend.
      </p>
    </section>
  );
}
