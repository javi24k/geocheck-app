import React from 'react';
import { Navigate } from 'react-router-dom';

interface ProtectedRouteProps {
  children: React.ReactNode;
  rolPermitido: number;
  userRol: number | null;
}

const ProtectedRoute: React.FC<ProtectedRouteProps> = ({ children, rolPermitido, userRol }) => {
  // Si el rol no coincide, redirigimos al login o a una página de acceso denegado
  if (userRol !== rolPermitido) {
    return <Navigate to="/" replace />;
  }

  return children;
};

export default ProtectedRoute;