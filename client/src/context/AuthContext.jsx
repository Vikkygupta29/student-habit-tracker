import React, { createContext, useContext, useState, useEffect } from "react";
import { loginUser, registerUser, getMe } from "../services/api";
import toast from "react-hot-toast";

const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(() => {
    const saved = localStorage.getItem("pulsetrack_user");
    return saved ? JSON.parse(saved) : null;
  });
  const [token, setToken] = useState(() => localStorage.getItem("pulsetrack_token") || null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const verifySession = async () => {
      const storedToken = localStorage.getItem("pulsetrack_token");
      if (storedToken) {
        try {
          const res = await getMe();
          setUser(res.user);
          localStorage.setItem("pulsetrack_user", JSON.stringify(res.user));
        } catch (err) {
          console.warn("Session validation failed. Clearing local storage.");
          localStorage.removeItem("pulsetrack_token");
          localStorage.removeItem("pulsetrack_user");
          setToken(null);
          setUser(null);
        }
      }
      setLoading(false);
    };

    verifySession();
  }, []);

  const login = async (email, password) => {
    try {
      const res = await loginUser({ email, password });
      setToken(res.token);
      setUser(res.user);
      localStorage.setItem("pulsetrack_token", res.token);
      localStorage.setItem("pulsetrack_user", JSON.stringify(res.user));
      toast.success(`Welcome back, ${res.user.name}!`);
      return res.user;
    } catch (err) {
      const msg = err.response?.data?.error || "Login failed. Please check credentials.";
      toast.error(msg);
      throw new Error(msg);
    }
  };

  const register = async (name, email, password) => {
    try {
      const res = await registerUser({ name, email, password });
      setToken(res.token);
      setUser(res.user);
      localStorage.setItem("pulsetrack_token", res.token);
      localStorage.setItem("pulsetrack_user", JSON.stringify(res.user));
      toast.success(`Account created! Welcome, ${res.user.name}.`);
      return res.user;
    } catch (err) {
      const msg = err.response?.data?.error || "Registration failed. Please try again.";
      toast.error(msg);
      throw new Error(msg);
    }
  };

  const demoLogin = async () => {
    return login("demo@pulsetrack.ai", "Demo@1234");
  };

  const logout = () => {
    localStorage.removeItem("pulsetrack_token");
    localStorage.removeItem("pulsetrack_user");
    setToken(null);
    setUser(null);
    toast.success("Successfully logged out.");
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        isAuthenticated: !!token,
        loading,
        login,
        register,
        demoLogin,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
};
