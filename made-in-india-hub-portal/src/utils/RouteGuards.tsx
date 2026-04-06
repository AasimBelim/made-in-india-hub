import { Navigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import type { UserRole } from "../types/auth.types";

export const RoleProtectedRoute = ({
  role,
  children,
}: {
  role: UserRole;
  children: React.ReactNode;
}) => {
  const { authLoading, isAuthenticated, user } = useAuth();

  if (authLoading) return null;

  if (!isAuthenticated || !user) {
    return <Navigate to="/login" replace />;
  }

  if (!user.roles.includes(role)) {
    return <Navigate to="/select-role" replace />;
  }

  return <>{children}</>;
};