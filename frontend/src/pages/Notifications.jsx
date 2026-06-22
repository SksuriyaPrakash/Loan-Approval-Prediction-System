import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export const Notifications = () => {
  const { token, logout } = useAuth();
  const navigate = useNavigate();
  
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchNotifications = async () => {
    try {
      setLoading(true);
      const res = await fetch("http://localhost:8000/api/notifications", {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (res.status === 401) {
        logout();
        navigate("/login");
        return;
      }

      if (res.ok) {
        const data = await res.json();
        setNotifications(data);
      } else {
        setError("Failed to fetch notification items.");
      }
    } catch (err) {
      console.error(err);
      setError("Network error connecting to notifications feed.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!token) {
      navigate("/login");
      return;
    }
    fetchNotifications();
  }, [token]);

  const handleMarkRead = async (notifId) => {
    try {
      const res = await fetch(`http://localhost:8000/api/notifications/${notifId}/read`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
      if (res.ok) {
        setNotifications((prev) =>
          prev.map((n) => (n.id === notifId ? { ...n, is_read: true } : n))
        );
      }
    } catch (err) {
      console.error("Error marking read", err);
    }
  };

  const handleMarkAllRead = async () => {
    try {
      const res = await fetch("http://localhost:8000/api/notifications/read-all", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
      if (res.ok) {
        setNotifications((prev) => prev.map((n) => ({ ...n, is_read: true })));
      }
    } catch (err) {
      console.error("Error marking all read", err);
    }
  };

  const formatDateTime = (dateStr) => {
    const d = new Date(dateStr);
    return d.toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  const getNotifType = (message) => {
    const msg = message.toLowerCase();
    // Check danger first so that 'invalid' does not match 'valid'
    if (msg.includes("reject") || msg.includes("invalid") || msg.includes("flag")) {
      return "danger";
    }
    if (msg.includes("approve") || msg.includes("success") || msg.includes("valid")) {
      return "success";
    }
    if (msg.includes("remark") || msg.includes("verify") || msg.includes("update")) {
      return "warning";
    }
    return "info";
  };

  const getNotifIcon = (type) => {
    switch (type) {
      case "success":
        return (
          <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
            <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"></path>
            <polyline points="22 4 12 14.01 9 11.01"></polyline>
          </svg>
        );
      case "danger":
        return (
          <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="12" cy="12" r="10"></circle>
            <line x1="15" y1="9" x2="9" y2="15"></line>
            <line x1="9" y1="9" x2="15" y2="15"></line>
          </svg>
        );
      case "warning":
        return (
          <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
            <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"></path>
            <line x1="12" y1="9" x2="12" y2="13"></line>
            <line x1="12" y1="17" x2="12.01" y2="17"></line>
          </svg>
        );
      default:
        return (
          <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="12" cy="12" r="10"></circle>
            <line x1="12" y1="16" x2="12" y2="12"></line>
            <line x1="12" y1="8" x2="12.01" y2="8"></line>
          </svg>
        );
    }
  };

  return (
    <div className="content-wrapper">
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "2rem" }}>
        <div>
          <h1 className="page-title" style={{ fontSize: "2rem", marginBottom: "5px" }}>Inbox Notifications</h1>
          <p style={{ color: "var(--text-muted)", margin: 0 }}>Review updates on your active credit filings and loan processing approvals</p>
        </div>
        
        {notifications.some((n) => !n.is_read) && (
          <button onClick={handleMarkAllRead} className="btn btn-secondary">
            Mark All as Read
          </button>
        )}
      </div>

      {error && <div className="alert alert-danger">{error}</div>}

      <div className="card">
        {loading ? (
          <div style={{ textAlign: "center", padding: "2rem" }}><p>Fetching notifications...</p></div>
        ) : notifications.length === 0 ? (
          <div style={{ textAlign: "center", padding: "3rem" }}>
            <svg xmlns="http://www.w3.org/2000/svg" width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1" strokeLinecap="round" strokeLinejoin="round" style={{ color: "var(--text-muted)", marginBottom: "1rem" }}>
              <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"></path>
              <path d="M13.73 21a2 2 0 0 1-3.46 0"></path>
            </svg>
            <p style={{ color: "var(--text-muted)", margin: 0 }}>No notifications recorded yet.</p>
          </div>
        ) : (
          <div className="notif-container">
            {notifications.map((notif) => {
              const type = getNotifType(notif.message);
              return (
                <div key={notif.id} className={`notif-card ${!notif.is_read ? "unread" : ""} type-${type}`}>
                  <div className="notif-icon-container">
                    {getNotifIcon(type)}
                  </div>
                  <div style={{ flexGrow: 1 }}>
                    <div style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "6px" }}>
                      <span className={`notif-badge badge-${type}`}>
                        {type === "danger" ? "Rejected / Invalid" : type === "success" ? "Approved / Success" : type === "warning" ? "Remarks / Update" : "Info"}
                      </span>
                      {!notif.is_read && <span style={{ width: "6px", height: "6px", backgroundColor: "var(--primary-color)", borderRadius: "50%" }}></span>}
                    </div>
                    <p className="notif-message">{notif.message}</p>
                    <span className="notif-time">{formatDateTime(notif.created_at)}</span>
                  </div>
                  
                  {!notif.is_read && (
                    <button 
                      onClick={() => handleMarkRead(notif.id)} 
                      className="notif-close" 
                      title="Mark as Read"
                    >
                      <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <polyline points="20 6 9 17 4 12"></polyline>
                      </svg>
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
