import React from "react";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import Login from "./pages/Login";
import Register from "./pages/Register";
import Dashboard from "./pages/Dashboard";
import NewChallenge from "./pages/NewChallenge";
import AdminDashboard from "./pages/AdminDashboard";
import SocietyResidentPortal from "./pages/SocietyResidentPortal";
import SocietyManagerDashboard from "./pages/SocietyManagerDashboard";
import ProtectedRoute from "./components/ProtectedRoute";
import { getCurrentUser, isAuthenticated, getAuthorizedHomeRoute } from "./services/auth";

function RootRedirect() {
    const user = getCurrentUser();
    if (isAuthenticated() && user) {
        return <Navigate to={getAuthorizedHomeRoute(user.role)} replace />;
    }
    return <Navigate to="/login" replace />;
}

export default function App() {
    return (
        <BrowserRouter>
            <Routes>
                {/* 1. Public Authentication Routes */}
                <Route path="/login" element={<Login />} />
                <Route path="/register" element={<Register />} />

                {/* 2. Civic Citizen Portal (Strictly for Citizens & Gram Panchayat) */}
                <Route
                    path="/dashboard"
                    element={
                        <ProtectedRoute allowedRoles={["CITIZEN", "GRAM_PANCHAYAT"]}>
                            <Dashboard />
                        </ProtectedRoute>
                    }
                />
                <Route
                    path="/challenges/new"
                    element={
                        <ProtectedRoute allowedRoles={["CITIZEN", "GRAM_PANCHAYAT"]}>
                            <NewChallenge />
                        </ProtectedRoute>
                    }
                />

                {/* 3. Civic Administrative Portal (State Nodal Officers & Administrators Only) */}
                <Route
                    path="/admin"
                    element={
                        <ProtectedRoute allowedRoles={["NODAL_ADMIN", "ADMIN", "NODAL_OFFICER", "OFFICER"]}>
                            <AdminDashboard />
                        </ProtectedRoute>
                    }
                />

                {/* 4. Residential Society Portal - Residents */}
                <Route
                    path="/society/resident"
                    element={
                        <ProtectedRoute allowedRoles={["SOCIETY_RESIDENT"]}>
                            <SocietyResidentPortal />
                        </ProtectedRoute>
                    }
                />
                <Route
                    path="/society/submit"
                    element={
                        <ProtectedRoute allowedRoles={["SOCIETY_RESIDENT"]}>
                            <SocietyResidentPortal />
                        </ProtectedRoute>
                    }
                />

                {/* 6. Residential Society Portal - Facility & Operations Managers */}
                <Route
                    path="/society/manager"
                    element={
                        <ProtectedRoute allowedRoles={["SOCIETY_MANAGER", "NODAL_ADMIN", "ADMIN"]}>
                            <SocietyManagerDashboard />
                        </ProtectedRoute>
                    }
                />

                {/* Role-Aware Fallback Redirects */}
                <Route path="/" element={<RootRedirect />} />
                <Route path="*" element={<RootRedirect />} />
            </Routes>
        </BrowserRouter>
    );
}
