import axios from "axios";

const api = axios.create({
  // baseURL: "/api/v1",            // Adjust the base URL as needed
  baseURL: import.meta.env.VITE_API_URL,
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem("token");

  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }

  return config;
});

export default api;
