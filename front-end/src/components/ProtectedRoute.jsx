import React from 'react';
import { Navigate, Outlet } from 'react-router-dom';
import { useAuthStore } from '../store/authStore';

const ProtectedRoute = ({ role: requiredRole }) => {
  const { token, role } = useAuthStore();

  if (!token) {
    return <Navigate to="/login" replace />;
  }

  if (requiredRole && role !== requiredRole) {
    // Redirect to their correct portal root
    const portalRoot = `/${role}`;
    return <Navigate to={portalRoot} replace />;
  }

  return <Outlet />;
};

export default ProtectedRoute;
