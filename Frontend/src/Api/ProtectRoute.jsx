import { Navigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import toast from "react-hot-toast";

const ProtectedRoute = ({ children }) => {
  const token = localStorage.getItem("token")
  const { user } = useAuth()
  if (!user || !token) {
    toast.error("Please sign in to explore more features!", { id: "auth-required" })
    return <Navigate to="/login" replace />;
  }
  return children;
};

export default ProtectedRoute;