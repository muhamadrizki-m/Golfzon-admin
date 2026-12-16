export function transactionAmount(row) {
  const amount = row.payment_status === "paid" ? (row.paid_amount ?? row.amount) : row.amount;
  return Number(amount) || 0;
}

export function paidBetween(records, from, to) {
  return records.filter(({ status, paidAt }) => {
    const day = paidAt?.slice(0, 10);
    return status === "paid" && day >= from && day <= to;
  });
}

export function averagePayMinutes(records) {
  const durations = records
    .map(({ paidAt, createdAt }) => (Date.parse(paidAt) - Date.parse(createdAt)) / 60000)
    .filter((minutes) => Number.isFinite(minutes) && minutes >= 0);
  return durations.length ? durations.reduce((sum, minutes) => sum + minutes, 0) / durations.length : null;
}
