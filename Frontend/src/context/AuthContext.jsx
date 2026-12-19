import { createContext, useContext, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import API from "../Api/api";

const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(localStorage.getItem("token") || null);
  const navigate = useNavigate();

  useEffect(() => {
    if (token) {
      const storedUser = localStorage.getItem("user");
      if (storedUser) {
        try {
          setUser(JSON.parse(storedUser));
        } catch {
          localStorage.removeItem("user");
        }
      }
    }
  }, [token]);

// --------- REGISTER ---------
  const register = async (formData) => {
    try {
      const { data } = await API.post("/user/register", formData);
      navigate("/login");
      return data
    } catch (error) {
      throw error
    }
  };

  // --------- LOGIN ---------
  const login = async (formData) => {
    try {
      const { data } = await API.post("/user/login", formData);
  
      localStorage.setItem("token", data.token);
      localStorage.setItem("user", JSON.stringify(data.User));
  
      setUser(data.User);
      setToken(data.token);
      navigate("/dashboard"); // keep consistent
      return data;
    } catch (error) {
      throw error; // throw instead of returning raw error
    }
  };
  
  const logOut = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    localStorage.removeItem("novxx_weekly_summary");
    setUser(null);
    setToken(null);
    window.location.href = "/login";
  };
  
  const updateProfile = async (profileData) => {
    try {
      const { data } = await API.put("/profile", profileData);
      setUser(data.data);
      localStorage.setItem("user", JSON.stringify(data.data));
      return true;
    } catch (error) {
      throw error
      return false;
    }
  };

  const getProfile = async () => {
    try {
      const { data } = await API.get("/profile");
      setUser(data.data);
      localStorage.setItem("user", JSON.stringify(data.data));
      return data.data
    } catch (error) {
      throw error
      return null;
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        register,
        login,
        updateProfile,
        getProfile,
        logOut,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  return useContext(AuthContext);
};
