import axios from "axios";

const apiOrigin = (import.meta.env.VITE_API_ORIGIN || "").replace(/\/+$/, "");
export const API_BASE = `${apiOrigin}/api/v1`;

export function authHeaders(token) {
  return {
    Authorization: `Bearer ${token}`,
  };
}

export function getError(error) {
  const status = error.response?.status;
  if (
    status === 502 ||
    status === 503 ||
    status === 504 ||
    error.code === "ECONNABORTED" ||
    error.code === "ERR_NETWORK"
  ) {
    return (
      error.response?.data?.error ||
      "Server is waking up. Please wait a moment and try again."
    );
  }
  return (
    error.response?.data?.message ||
    error.response?.data?.error ||
    error.response?.data?.detail ||
    error.message ||
    "Something went wrong. Please try again."
  );
}

export const apiClient = axios.create({
  baseURL: API_BASE,
  timeout: 180000,
});
