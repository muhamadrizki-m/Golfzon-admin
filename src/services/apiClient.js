// Golfzon-Services base URL. VITE_API_BASE_URL (in .env) wins when it is set at
// build time. Otherwise a local dev host talks to the backend on port 8000, and
// any deployed host talks to the production backend.
const PRODUCTION_API_URL = "https://services.rzkm.my.id";
const configuredApiUrl = import.meta.env.VITE_API_BASE_URL || import.meta.env.VITE_API_URL;
const { protocol, hostname } = window.location;
const isLocalHost = hostname === "localhost" || hostname === "127.0.0.1" || /^(10|192\.168)\./.test(hostname);

export const API_BASE_URL = (
  configuredApiUrl || (isLocalHost ? `${protocol}//${hostname}:8000` : PRODUCTION_API_URL)
).replace(/\/$/, "");

export const UNAUTHORIZED_EVENT = "golfzon-admin:unauthorized";

export class ApiError extends Error {
  constructor(status, message) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

// The session lives in the backend's httpOnly cookie, so every request is sent
// with credentials and no token is ever kept in JavaScript.
export async function apiRequest(path, { method = "GET", body, signal } = {}) {
  let response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      method,
      credentials: "include",
      headers: body ? { "Content-Type": "application/json" } : undefined,
      body: body ? JSON.stringify(body) : undefined,
      signal,
    });
  } catch (error) {
    if (error.name === "AbortError") throw error;
    throw new ApiError(0, "Tidak dapat terhubung ke server Golfzon-Services.");
  }

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    if (response.status === 401) window.dispatchEvent(new Event(UNAUTHORIZED_EVENT));
    throw new ApiError(response.status, data.message || "Permintaan ke server gagal.");
  }
  return data;
}
