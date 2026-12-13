import { Navigate, Outlet } from "react-router-dom";
import toast from "react-hot-toast";
import { useAuth } from "../context/AuthContext";
import { useEffect } from "react";
export function ProtectedRoute() {
  const { token } = useAuth();
  return token ? <Outlet /> : <Navigate to="/login" replace />;
}
export function AdminRoute() {
  const { isAdmin } = useAuth();
  useEffect(() => {
    if (!isAdmin) toast.error("Administrator access required");
  }, [isAdmin]);
  return isAdmin ? <Outlet /> : <Navigate to="/" replace />;
}
