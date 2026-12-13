import axios from "axios";

export const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || "http://localhost:4000/api",
  adapter: "fetch",
});
api.interceptors.request.use((config) => {
  const token = localStorage.getItem("ticket_token");
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (
      error.response?.status === 401 &&
      !window.location.pathname.startsWith("/login")
    ) {
      localStorage.removeItem("ticket_token");
      localStorage.removeItem("ticket_user");
      window.location.assign("/login");
    }
    return Promise.reject(error);
  },
);

export function getErrorMessage(error: unknown): string {
  if (axios.isAxiosError(error))
    return (
      error.response?.data?.error?.message ||
      "Unable to connect. Please try again."
    );
  return "Something went wrong. Please try again.";
}
