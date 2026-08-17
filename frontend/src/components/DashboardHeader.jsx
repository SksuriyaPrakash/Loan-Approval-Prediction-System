import React, { useEffect, useState, useRef } from "react";
import { useNavigate, Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export const DashboardHeader = () => {
  const { user, token, logout } = useAuth();
  const navigate = useNavigate();
  const [unreadCount, setUnreadCount] = useState(0);
  const [showDropdown, setShowDropdown] = useState(false);
  const dropdownRef = useRef(null);

  useEffect(() => {
    if (!token || user?.role === "admin") return;

    const fetchNotifications = async () => {
      try {
        const response = await fetch("http://localhost:8000/api/notifications", {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });
        if (response.ok) {
          const data = await response.json();
          const unread = data.filter((n) => !n.is_read).length;
          setUnreadCount(unread);
        }
      } catch (err) {
        console.error("Error fetching unread count", err);
      }
    };

    fetchNotifications();
    const interval = setInterval(fetchNotifications, 15000);
    return () => clearInterval(interval);
  }, [token, user]);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setShowDropdown(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  return (
    <header className="top-bar-navy">
      <div className="header-left">
        <button className="menu-toggle-btn" aria-label="Toggle Sidebar">
          <svg xmlns="http://www.w3.org/2000/svg" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <line x1="3" y1="12" x2="21" y2="12"></line>
            <line x1="3" y1="6" x2="21" y2="6"></line>
            <line x1="3" y1="18" x2="21" y2="18"></line>
          </svg>
        </button>
        <div className="header-logo" onClick={() => navigate("/dashboard")}>
          <svg className="bank-logo-icon" xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M3 22h18"></path>
            <path d="M6 18V9h12v9"></path>
            <path d="M6 9l6-6 6 6"></path>
            <path d="M10 18v-4h4v4"></path>
          </svg>
          <span className="brand-name">Loan Approval System</span>
        </div>
      </div>

      <div className="header-right">
        {user?.role !== "admin" && (
          <Link to="/notifications" className="notification-bell-link" aria-label="View Notifications">
            <div className="bell-container">
              <svg xmlns="http://www.w3.org/2000/svg" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"></path>
                <path d="M13.73 21a2 2 0 0 1-3.46 0"></path>
              </svg>
              {unreadCount > 0 && <span className="bell-dot">{unreadCount}</span>}
            </div>
          </Link>
        )}

        <div className="user-profile-menu" ref={dropdownRef}>
          <button className="profile-trigger" onClick={() => setShowDropdown(!showDropdown)}>
            <div className="avatar-circle">
              {user?.name ? user.name.charAt(0).toUpperCase() : "U"}
            </div>
            <div className="profile-details-text">
              <span className="user-profile-name">{user?.name || "User"}</span>
              <span className="user-profile-role">{user?.role === "admin" ? "Admin" : "Applicant"}</span>
            </div>
            <svg className={`chevron-icon ${showDropdown ? "rotate" : ""}`} xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <polyline points="6 9 12 15 18 9"></polyline>
            </svg>
          </button>

          {showDropdown && (
            <div className="profile-dropdown-menu">
              <div className="dropdown-header">
                <strong>{user?.name}</strong>
                <span>{user?.email}</span>
              </div>
              <hr />
              <Link to="/dashboard" className="dropdown-item" onClick={() => setShowDropdown(false)}>Dashboard</Link>
              <Link to="/profile" className="dropdown-item" onClick={() => setShowDropdown(false)}>Edit Profile</Link>
              <Link to="/change-password" className="dropdown-item" onClick={() => setShowDropdown(false)}>Change Password</Link>
              <button onClick={handleLogout} className="dropdown-item logout-dropdown-btn">Logout</button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};
