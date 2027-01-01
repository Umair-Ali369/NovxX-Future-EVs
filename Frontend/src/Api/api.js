// FILE: src/api/api.js

import axios from "axios";

const API = axios.create({
  baseURL:
  import.meta.env.VITE_API_URL ||
  (import.meta.env.PROD
    ? "https://novxx-api.vercel.app/ev/api"
    : "http://localhost:9000/ev/api"),
});

API.interceptors.request.use(
  (req) => {
    const token = localStorage.getItem("token");
    if (token) {
      req.headers.Authorization = `Bearer ${token}`;
    }
    return req;
  },
  (error) => Promise.reject(error)
);

// Expired / invalid token → clear session and send to login
API.interceptors.response.use(
  (res) => res,
  (error) => {
    const hadToken = !!localStorage.getItem("token");
    if (error.response?.status === 401 && hadToken) {
      localStorage.removeItem("token");
      localStorage.removeItem("user");
      localStorage.removeItem("novxx_weekly_summary");
      if (window.location.pathname !== "/login") { 
        window.location.href = "/login?expired=1";
      }
    }
    return Promise.reject(error);
  }
);

export default API;