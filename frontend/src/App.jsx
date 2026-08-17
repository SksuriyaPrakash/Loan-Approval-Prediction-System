import React from "react";
import { BrowserRouter, Routes, Route, Navigate, Outlet } from "react-router-dom";
import { AuthProvider, useAuth } from "./context/AuthContext";
import { Sidebar } from "./components/Sidebar";
import { DashboardHeader } from "./components/DashboardHeader";

// Pages
import { Login } from "./pages/Login";
import { Register } from "./pages/Register";
import { Dashboard } from "./pages/Dashboard";
import { ApplyLoan } from "./pages/ApplyLoan";
import { ApplicationDetail } from "./pages/ApplicationDetail";
import { Notifications } from "./pages/Notifications";
import { AdminDashboard } from "./pages/AdminDashboard";
import { AdminApplications } from "./pages/AdminApplications";
import { Home } from "./pages/Home";
import { Profile } from "./pages/Profile";
import { ChangePassword } from "./pages/ChangePassword";

// Route Guard for Authenticated Users
const PrivateRoute = ({ children, allowedRoles }) => {
  const { isAuthenticated, user, loading } = useAuth();

  if (loading) {
    return (
      <div style={{ display: "flex", justifyContent: "center", alignItems: "center", height: "100vh" }}>
        <h3>Authenticating session...</h3>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  if (allowedRoles && !allowedRoles.includes(user?.role)) {
    // Redirect role-violators to their default homepage
    return <Navigate to={user?.role === "admin" ? "/admin" : "/dashboard"} replace />;
  }

  return children;
};

// Layout with Sidebar
const DashboardLayout = () => {
  React.useEffect(() => {
    document.documentElement.setAttribute("data-theme", "light");
  }, []);

  return (
    <div className="dashboard-root">
      <DashboardHeader />
      <div className="app-container">
        <Sidebar />
        <main className="main-content">
          <Outlet />
        </main>
      </div>
    </div>
  );
};

function AppRoutes() {
  const { isAuthenticated, user } = useAuth();

  return (
    <Routes>
      {/* Public Landing Page */}
      <Route path="/" element={<Home />} />

      {/* Public Auth Routes */}
      <Route 
        path="/login" 
        element={
          isAuthenticated ? (
            <Navigate to={user?.role === "admin" ? "/admin" : "/dashboard"} replace />
          ) : (
            <Login />
          )
        } 
      />
      <Route 
        path="/register" 
        element={
          isAuthenticated ? (
            <Navigate to={user?.role === "admin" ? "/admin" : "/dashboard"} replace />
          ) : (
            <Register />
          )
        } 
      />

      {/* Authenticated Dashboard Pages */}
      <Route element={<DashboardLayout />}>
        {/* User Specific Pages */}
        <Route
          path="/dashboard"
          element={
            <PrivateRoute allowedRoles={["user"]}>
              <Dashboard />
            </PrivateRoute>
          }
        />
        <Route
          path="/profile"
          element={
            <PrivateRoute allowedRoles={["user", "admin"]}>
              <Profile />
            </PrivateRoute>
          }
        />
        <Route
          path="/change-password"
          element={
            <PrivateRoute allowedRoles={["user", "admin"]}>
              <ChangePassword />
            </PrivateRoute>
          }
        />
        <Route
          path="/apply"
          element={
            <PrivateRoute allowedRoles={["user"]}>
              <ApplyLoan />
            </PrivateRoute>
          }
        />
        <Route
          path="/notifications"
          element={
            <PrivateRoute allowedRoles={["user"]}>
              <Notifications />
            </PrivateRoute>
          }
        />
        <Route
          path="/applications/:id"
          element={
            <PrivateRoute allowedRoles={["user", "admin"]}>
              <ApplicationDetail />
            </PrivateRoute>
          }
        />

        {/* Admin Specific Pages */}
        <Route
          path="/admin"
          element={
            <PrivateRoute allowedRoles={["admin"]}>
              <AdminDashboard />
            </PrivateRoute>
          }
        />
        <Route
          path="/admin/applications"
          element={
            <PrivateRoute allowedRoles={["admin"]}>
              <AdminApplications />
            </PrivateRoute>
          }
        />
        <Route
          path="/admin/applications/:id"
          element={
            <PrivateRoute allowedRoles={["admin"]}>
              <ApplicationDetail />
            </PrivateRoute>
          }
        />
      </Route>

      {/* Catch-all Fallback route */}
      <Route
        path="*"
        element={<Navigate to={isAuthenticated ? (user?.role === "admin" ? "/admin" : "/dashboard") : "/login"} replace />}
      />
    </Routes>
  );
}

function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <AppRoutes />
      </AuthProvider>
    </BrowserRouter>
  );
}

export default App;
