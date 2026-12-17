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
function usePolling(path, intervalMs, refreshEvent, allowLegacyArchive = false) {
  const legacyUntil = useRef(0);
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
        const options = { signal: controller.signal };
        let data;
        const archiveList = path === inboxPath(true);
        if (!archiveList || !allowLegacyArchive || Date.now() >= legacyUntil.current) {
          try {
            data = await apiRequest(path, options);
          } catch (error) {
            if (!archiveList || error.status !== 404) throw error;
            if (!allowLegacyArchive)
              throw new Error("Arsip tiket belum tersedia di server. Backend perlu diperbarui.");
            legacyUntil.current = Date.now() + 60000;
          }
        }
        if (!data && archiveList && allowLegacyArchive) {
          const result = await apiRequest(inboxPath(false), options);
          data = { legacy: true, tickets: result.tickets.filter((ticket) => ticket.status === "resolved") };
        }
        if (!controller.signal.aborted) setState({ data, error: null, loading: false });
      } catch (error) {
        if (!controller.signal.aborted && error.name !== "AbortError")
          setState((current) => ({ ...current, error, loading: false }));
      }
    },
    [path, allowLegacyArchive],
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

export const reopenTicket = (ticketId) =>
  apiRequest(`${BASE}/archive/${ticketId}/reopen`, { method: "PATCH" });
const inboxPath = (archive) => (archive ? BASE + "/archive" : BASE + "/tickets");
export const useTickets = (archive, allowLegacyArchive) =>
  usePolling(inboxPath(archive), 5000, archive ? null : SUPPORT_READ_EVENT, allowLegacyArchive);
export const useTicket = (ticketId, archive) =>
  usePolling(ticketId ? inboxPath(archive) + "/" + ticketId : null, 3000);

export function useSupportUnread(enabled) {
  const { data } = usePolling(enabled ? `${BASE}/unread` : null, 5000, SUPPORT_READ_EVENT);
  return data?.unread_count ?? 0;
}
