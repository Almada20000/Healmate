import axios from "axios";

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || "http://10.0.2.2:8000",
  timeout: 12000,
});

// ─────────────────────────────────────────────
// REQUEST INTERCEPTOR — attach auth token
// ─────────────────────────────────────────────

api.interceptors.request.use((config) => {
  try {
    const token = localStorage.getItem("healmate:access_token");
    if (token) config.headers.Authorization = `Bearer ${token}`;
  } catch {
    // Ignore storage access failures; request will still proceed without auth.
  }
  return config;
});

// ─────────────────────────────────────────────
// RESPONSE INTERCEPTOR — handle auth errors
// ─────────────────────────────────────────────

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      try {
        localStorage.removeItem("healmate:access_token");
        localStorage.removeItem("healmate:user_id");
        localStorage.removeItem("healmate:username");
      } catch {
        // Ignore storage cleanup failures.
      }
      if (typeof window !== "undefined") {
        window.dispatchEvent(new Event("healmate:logout"));
      }
    }
    return Promise.reject(error);
  }
);

export default api;