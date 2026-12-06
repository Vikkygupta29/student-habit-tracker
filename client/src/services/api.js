import axios from "axios";

const API = axios.create({
  baseURL: "/api",
  timeout: 10000,
});

// Attach Authorization Bearer token to all outgoing requests
API.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem("pulsetrack_token");
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Intercept 401 Unauthorized responses to clear stale sessions
API.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response && error.response.status === 401) {
      const currentPath = window.location.pathname;
      if (currentPath !== "/login" && currentPath !== "/register") {
        localStorage.removeItem("pulsetrack_token");
        localStorage.removeItem("pulsetrack_user");
        window.location.href = "/login?session_expired=true";
      }
    }
    return Promise.reject(error);
  }
);

// Auth endpoints
export const loginUser = async (credentials) => {
  const { data } = await API.post("/auth/login", credentials);
  return data;
};

export const registerUser = async (userData) => {
  const { data } = await API.post("/auth/register", userData);
  return data;
};

export const getMe = async () => {
  const { data } = await API.get("/auth/me");
  return data;
};

// Habit endpoints
export const getHabits = async () => {
  const { data } = await API.get("/habits");
  return data;
};

export const logHabit = async (habitData) => {
  const { data } = await API.post("/habits/log", habitData);
  return data;
};

export const simulateHabit = async (habitData) => {
  const { data } = await API.post("/habits/simulate", habitData);
  return data;
};

export const deleteHabit = async (id) => {
  const { data } = await API.delete(`/habits/${id}`);
  return data;
};

export const clearAllHabits = async () => {
  const { data } = await API.delete("/habits/clear-all");
  return data;
};

export const bulkImportHabits = async (records) => {
  const { data } = await API.post("/habits/bulk-import", { records });
  return data;
};

export const getModelMetrics = async () => {
  const { data } = await API.get("/habits/model-metrics");
  return data;
};

export default API;
