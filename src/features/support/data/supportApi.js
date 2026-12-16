import { useCallback, useEffect, useRef, useState } from "react";
import { apiRequest } from "../../../services/apiClient.js";

// Customer Service inbox: /app/admin/support (karyawan session, menu "cs").
const BASE = "/app/admin/support";
const SUPPORT_READ_EVENT = "golfzon-admin:support-read";

export const STATUS_LABELS = { open: "Baru", in_progress: "Diproses", resolved: "Selesai" };

export const sendReply = (ticketId, message) =>
  apiRequest(`${BASE}/tickets/${ticketId}/messages`, { method: "POST", body: { message } });

export const updateStatus = (ticketId, status, reason) =>
  apiRequest(`${BASE}/tickets/${ticketId}/status`, { method: "PATCH", body: { status, reason } });

export const claimTicket = (ticketId) => apiRequest(`${BASE}/tickets/${ticketId}/claim`, { method: "POST" });

export const releaseTicketClaim = (ticketId, reason) =>
  apiRequest(`${BASE}/tickets/${ticketId}/claim`, { method: "DELETE", body: { reason } });

export async function markTicketRead(ticketId, messageId) {
  await apiRequest(`${BASE}/tickets/${ticketId}/read`, {
    method: "PUT",
    body: { message_id: messageId },
  });
  window.dispatchEvent(new Event(SUPPORT_READ_EVENT));
}

// Fetches `path` now and every `intervalMs` while the tab is visible.
function usePolling(path, intervalMs, refreshEvent) {
  const [state, setState] = useState({ data: null, error: null, loading: Boolean(path) });
  const controllerRef = useRef(null);

  const load = useCallback(
    async (quiet = false) => {
      if (!path) return;
      controllerRef.current?.abort();
      const controller = new AbortController();
      controllerRef.current = controller;
      if (!quiet) setState((current) => ({ ...current, loading: true }));
      try {
        const data = await apiRequest(path, { signal: controller.signal });
        if (!controller.signal.aborted) setState({ data, error: null, loading: false });
      } catch (error) {
        if (!controller.signal.aborted && error.name !== "AbortError")
          setState((current) => ({ ...current, error, loading: false }));
      }
    },
    [path],
  );

  useEffect(() => {
    if (!path) {
      setState({ data: null, error: null, loading: false });
      return undefined;
    }
    setState({ data: null, error: null, loading: true });
    load(true);
    const timer = window.setInterval(() => {
      if (document.visibilityState === "visible") load(true);
    }, intervalMs);
    const refresh = () => load(true);
    if (refreshEvent) window.addEventListener(refreshEvent, refresh);
    return () => {
      if (refreshEvent) window.removeEventListener(refreshEvent, refresh);
      window.clearInterval(timer);
      controllerRef.current?.abort();
    };
  }, [path, intervalMs, load, refreshEvent]);

  const replace = useCallback((data) => {
    controllerRef.current?.abort();
    setState({ data, error: null, loading: false });
  }, []);
  return { ...state, reload: () => load(false), replace };
}

export const useTickets = () => usePolling(`${BASE}/tickets`, 5000);
export const useTicket = (ticketId) => usePolling(ticketId ? `${BASE}/tickets/${ticketId}` : null, 3000);

export function useSupportUnread(enabled) {
  const { data } = usePolling(enabled ? `${BASE}/unread` : null, 5000, SUPPORT_READ_EVENT);
  return data?.unread_count ?? 0;
}
