import React from "react";
import { Navigate, useLocation } from "react-router-dom";
import { getCurrentUser, isAuthenticated, getAuthorizedHomeRoute } from "../services/auth";

export default function ProtectedRoute({ allowedRoles, children }) {
    const location = useLocation();
    const authenticated = isAuthenticated();
    const user = getCurrentUser();

    if (!authenticated || !user) {
        // Redirect to login if unauthenticated or session expired
        return <Navigate to="/login" state={{ from: location }} replace />;
    }

    if (allowedRoles && Array.isArray(allowedRoles) && allowedRoles.length > 0) {
        const userRole = (user.role || "").toUpperCase();
        const hasAccess = allowedRoles.some((role) => role.toUpperCase() === userRole);

        if (!hasAccess) {
            // Role not authorized for this portal; redirect strictly to their own portal
            const homeRoute = getAuthorizedHomeRoute(userRole);
            return <Navigate to={homeRoute} replace />;
        }
    }

    return children;
}
