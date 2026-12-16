import { useEffect, useState } from "react";
import { apiRequest } from "../../../services/apiClient.js";

// Results of the Golfzon Analyst algorithms, served by Golfzon-Services at
// /app/analyst/dashboard (proxy to the Python inference API).
const BASE = "/app/analyst/dashboard";

function withQuery(path, params) {
  const query = new URLSearchParams(
    Object.entries(params || {}).filter(([, value]) => value !== undefined && value !== null && value !== ""),
  ).toString();
  return query ? `${BASE}${path}?${query}` : `${BASE}${path}`;
}

// Loads one endpoint; reloads when `params` change (compared by value).
// A null `params` skips the request.
export function useAnalyst(path, params = {}) {
  const key = params === null ? null : withQuery(path, params);
  const [state, setState] = useState({ data: null, error: null, loading: key !== null });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (key === null) {
      setState({ key, data: null, error: null, loading: false });
      return undefined;
    }
    const controller = new AbortController();
    setState({ key, data: null, error: null, loading: true });
    apiRequest(key, { signal: controller.signal })
      .then((data) => !controller.signal.aborted && setState({ key, data, error: null, loading: false }))
      .catch((error) => {
        if (!controller.signal.aborted && error.name !== "AbortError")
          setState({ key, data: null, error, loading: false });
      });
    return () => controller.abort();
  }, [key, attempt]);

  const visible = state.key === key ? state : { data: null, error: null, loading: key !== null };
  return { ...visible, reload: () => setAttempt((value) => value + 1) };
}
