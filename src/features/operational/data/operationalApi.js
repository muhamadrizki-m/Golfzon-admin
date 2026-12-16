import { useCallback, useEffect, useState } from "react";
import { apiRequest } from "../../../services/apiClient.js";
import { formatDate, formatTime } from "../utils/dateAndMoney.js";
import { bookingStatusLabels } from "./statusLabels.js";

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
export function toBooking(row) {
  return {
    id: row.booking_code,
    orderId: row.source_booking_id,
    bookingStatus: row.booking_status,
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
    history: row.history ? mapHistory(row.history) : null,
  };
}

// API row → the transaction shape the payment table and dialog use.
export function toTransaction(row) {
  const paid = row.payment_status === "paid";
  return {
    id: row.source_booking_id,
    providerId: row.provider_transaction_id,
    bookingId: row.booking_code,
    customerName: row.customer_name || "Tanpa nama",
    location: row.outlet_name,
    room: joinRoom(row),
    playDate: row.play_date,
    amount: paid && Number(row.paid_amount) ? Number(row.paid_amount) : Number(row.amount) || 0,
    method: row.payment_method || "—",
    status: row.payment_status,
    createdAt: row.created_at,
    paidAt: row.paid_at,
    expiresAt: row.expires_at,
  };
}

export async function fetchBookings({ from, to }, signal) {
  const query = new URLSearchParams({ date_from: from, date_to: to });
  const data = await apiRequest(`/app/admin/bookings?${query}`, { signal });
  return data.bookings.map(toBooking);
}

export async function fetchPayments({ from, to }, signal) {
  const query = new URLSearchParams({ date_from: from, date_to: to });
  const data = await apiRequest(`/app/admin/payments?${query}`, { signal });
  return data.payments.map(toTransaction);
}

export async function fetchBookingDetail(bookingCode) {
  const data = await apiRequest(`/app/admin/bookings/${encodeURIComponent(bookingCode)}`);
  return toBooking(data.booking);
}

// Loads a list for a date range and exposes loading / error / reload.
export function useRangeData(loader, from, to) {
  const [state, setState] = useState({ rows: [], loading: true, error: null });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    setState((current) => ({ ...current, loading: true, error: null }));
    loader({ from, to }, controller.signal)
      .then((rows) => setState({ rows, loading: false, error: null }))
      .catch((error) => {
        if (error.name === "AbortError") return;
        setState({ rows: [], loading: false, error });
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

  return booking;
}

export function uniqueLocations(rows) {
  return [...new Set(rows.map((row) => row.location).filter(Boolean))].sort();
}
