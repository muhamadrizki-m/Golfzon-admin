import { useCallback, useEffect, useState } from "react";
import { transactionAmount } from "../utils/payment.js";
import { loadPages } from "../../../services/pagination.js";
import { apiRequest } from "../../../services/apiClient.js";
import { formatDate, formatTime } from "../utils/dateAndMoney.js";
import { bookingStage, bookingStatusLabels } from "./statusLabels.js";

function joinRoom(row) {
  return [row.room_type_name, row.equipment_type_name].filter(Boolean).join(" · ") || row.room_name || "—";
}

function mapHistory(history = []) {
  return history.map((item) => ({
    time: `${formatDate(item.changed_at)} · ${formatTime(item.changed_at)}`,
    label: item.notes || bookingStatusLabels[item.booking_status] || item.booking_status,
  }));
}

// API row → the booking shape the tables and detail dialog use.
function toBooking(row) {
  const booking = {
    id: row.booking_code,
    orderId: row.source_booking_id,
    bookingStatus: row.booking_status,
    needsReview: Boolean(row.needs_review),
    paymentStatus: row.payment_status || "unpaid",
    playDate: row.play_date,
    startTime: row.start_time,
    endTime: row.end_time,
    durationHours: row.duration_hours,
    playersCount: row.players_count,
    customerName: row.customer_name || "Tanpa nama",
    customerEmail: row.customer_email,
    customerPhone: row.customer_phone,
    location: row.outlet_name,
    room: joinRoom(row),
    amount: Number(row.amount) || 0,
    createdAt: row.created_at,
    bookedOn: row.created_at?.slice(0, 10) || "",
    checkedInAt: row.checked_in_at,
    checkedOutAt: row.checked_out_at,
    history: row.history ? mapHistory(row.history) : null,
  };
  return { ...booking, stage: bookingStage(booking) };
}

// API row → the transaction shape the payment table and dialog use.
function toTransaction(row) {
  return {
    id: row.source_booking_id || row.booking_code,
    providerId: row.provider_transaction_id,
    bookingId: row.booking_code,
    customerName: row.customer_name || "Tanpa nama",
    location: row.outlet_name,
    room: joinRoom(row),
    playDate: row.play_date,
    amount: transactionAmount(row),
    method: row.payment_method || "—",
    status: row.payment_status,
    createdAt: row.created_at,
    paidAt: row.paid_at,
    expiresAt: row.expires_at,
  };
}

// dateBy "play" filters on the play date, "created" on the day the booking was made.
export async function fetchBookings({ from, to, dateBy = "play" }, signal) {
  const query = new URLSearchParams({ date_from: from, date_to: to, date_by: dateBy });
  const data = await loadPages(apiRequest, `/app/admin/bookings?${query}`, "bookings", signal);
  return { rows: data.bookings.map(toBooking), total: data.total ?? data.bookings.length, limit: data.limit };
}

export function fetchAttendance(range, signal) {
  return fetchBookings({ ...range, dateBy: "attendance" }, signal);
}

export function fetchBookingsByCreated(range, signal) {
  return fetchBookings({ ...range, dateBy: "created" }, signal);
}

// Exact counts for the Booking page cards (computed in SQL, not from the list).
export async function fetchBookingSummary(signal) {
  const data = await apiRequest("/app/admin/bookings/summary", { signal });
  return data.summary;
}

export async function fetchPayments({ from, to, activity }, signal) {
  const query = new URLSearchParams({ date_from: from, date_to: to });
  if (activity) query.set("date_by", "activity");
  const data = await loadPages(apiRequest, `/app/admin/payments?${query}`, "payments", signal);
  return {
    rows: data.payments.map(toTransaction),
    total: data.total ?? data.payments.length,
    limit: data.limit,
  };
}

export function fetchPaymentActivity(range, signal) {
  return fetchPayments({ ...range, activity: true }, signal);
}

export async function fetchBookingDetail(bookingCode) {
  const data = await apiRequest(`/app/admin/bookings/${encodeURIComponent(bookingCode)}`);
  return toBooking(data.booking);
}

// Counter check-in / check-out; both return the updated booking with its history.
export async function checkInBooking(bookingCode) {
  const data = await apiRequest(`/app/admin/bookings/${encodeURIComponent(bookingCode)}/check-in`, {
    method: "POST",
  });
  return toBooking(data.booking);
}

export async function checkOutBooking(bookingCode) {
  const data = await apiRequest(`/app/admin/bookings/${encodeURIComponent(bookingCode)}/check-out`, {
    method: "POST",
  });
  return toBooking(data.booking);
}

// Loads a list for a date range and exposes loading / error / reload.
// Rows for [from, to]. `total` is the server's full count; when it is larger than
// rows.length the list was cut at the server's row limit.
export function useRangeData(loader, from, to) {
  const [state, setState] = useState({ rows: [], total: 0, limit: null, loading: true, error: null });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (!from || !to) return undefined;
    const controller = new AbortController();
    setState((current) => ({ ...current, loading: true, error: null }));
    loader({ from, to }, controller.signal)
      .then(({ rows, total, limit }) => setState({ rows, total, limit, loading: false, error: null }))
      .catch((error) => {
        if (error.name === "AbortError") return;
        setState({ rows: [], total: 0, limit: null, loading: false, error });
      });
    return () => controller.abort();
  }, [loader, from, to, attempt]);

  const reload = useCallback(() => setAttempt((value) => value + 1), []);
  return { ...state, reload };
}

// The detail endpoint adds the status history; show the row at once and
// fill the history in when it arrives.
export function useBookingDetail(initialBooking) {
  const [booking, setBooking] = useState(initialBooking);

  useEffect(() => {
    setBooking(initialBooking);
    if (!initialBooking || initialBooking.history) return undefined;
    let active = true;
    fetchBookingDetail(initialBooking.id)
      .then((detail) => {
        if (active) setBooking(detail);
      })
      .catch(() => {
        if (active) setBooking({ ...initialBooking, history: [], historyError: true });
      });
    return () => {
      active = false;
    };
  }, [initialBooking]);

  return [booking, setBooking];
}

export function uniqueLocations(rows) {
  return [...new Set(rows.map((row) => row.location).filter(Boolean))].sort();
}
