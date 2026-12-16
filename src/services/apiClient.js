// Golfzon-Services base URL. Set VITE_API_BASE_URL in .env.local to point
// elsewhere; by default the API is the same host on port 8000, as in Golfzon-ID.
const configuredApiUrl = import.meta.env.VITE_API_BASE_URL || import.meta.env.VITE_API_URL;
const { protocol, hostname } = window.location;

export const API_BASE_URL = (configuredApiUrl || `${protocol}//${hostname}:8000`).replace(/\/$/, "");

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
