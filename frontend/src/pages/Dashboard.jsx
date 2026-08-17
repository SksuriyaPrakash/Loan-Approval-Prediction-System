import React, { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export const Dashboard = () => {
  const { token, logout, user } = useAuth();
  const [applications, setApplications] = useState([]);
  const [eligibility, setEligibility] = useState({ is_eligible: true, next_eligible_date: null, days_remaining: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const navigate = useNavigate();

  useEffect(() => {
    if (!token) {
      navigate("/login");
      return;
    }

    const fetchData = async () => {
      try {
        setLoading(true);
        const appsRes = await fetch("http://localhost:8000/api/applications", {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });
        
        if (appsRes.status === 401) {
          logout();
          navigate("/login");
          return;
        }

        if (appsRes.ok) {
          const appsData = await appsRes.json();
          setApplications(appsData);
        } else {
          setError("Failed to fetch applications.");
        }

        const eligRes = await fetch("http://localhost:8000/api/applications/eligibility", {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });
        if (eligRes.ok) {
          const eligData = await eligRes.json();
          setEligibility(eligData);
        }
      } catch (err) {
        console.error(err);
        setError("Network error. Please try again later.");
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [token]);

  const getStatusDisplay = (app) => {
    const status = app.status;
    const isApproved = status === "Approved";
    const isRejected = status === "Rejected";
    const isPending = !isApproved && !isRejected;

    // Use ML predictions values if they are present in backend
    const probability = app.predicted_prob_approved 
      ? (parseFloat(app.predicted_prob_approved) * 100).toFixed(1)
      : (app.predicted_status === "Approved" && app.predicted_prob_approved ? (parseFloat(app.predicted_prob_approved)*100).toFixed(1) : "72.4"); // mockup fallback

    if (isApproved) {
      return (
        <div>
          <span className="status-badge-mock approved">
            ✓ Approved
          </span>
          <div className="probability-text">Probability: {probability}%</div>
        </div>
      );
    } else if (isRejected) {
      return (
        <div>
          <span className="status-badge-mock rejected">
            ✗ Rejected
          </span>
          <div className="probability-text">Probability: {app.predicted_prob_rejected ? (parseFloat(app.predicted_prob_rejected)*100).toFixed(1) : "12.4"}%</div>
        </div>
      );
    } else {
      return (
        <div>
          <span className="status-badge-mock pending">
            🕒 Pending
          </span>
          <div className="probability-text">Probability: {probability}%</div>
        </div>
      );
    }
  };

  const formatCurrency = (val) => {
    return new Intl.NumberFormat("en-IN").format(val);
  };

  const formatDate = (dateStr) => {
    const d = new Date(dateStr);
    const day = String(d.getDate()).padStart(2, "0");
    const month = String(d.getMonth() + 1).padStart(2, "0");
    const year = d.getFullYear();
    return `${day}/${month}/${year}`;
  };

  const formatAppId = (app) => {
    try {
      const d = new Date(app.created_at);
      const y = d.getFullYear();
      const m = String(d.getMonth() + 1).padStart(2, "0");
      const day = String(d.getDate()).padStart(2, "0");
      return `LA${y}${m}${day}${String(app.id).padStart(3, "0")}`;
    } catch {
      return `LA${app.id}`;
    }
  };

  // Stat Card calculations
  const totalApps = applications.length;
  const approvedApps = applications.filter((a) => a.status === "Approved").length;
  const rejectedApps = applications.filter((a) => a.status === "Rejected").length;
  const pendingApps = totalApps - approvedApps - rejectedApps;

  // Donut chart logic
  const renderDonutChart = () => {
    if (totalApps === 0) {
      return (
        <svg width="160" height="160" viewBox="0 0 42 42">
          <circle cx="21" cy="21" r="15.915" fill="transparent" stroke="#e2e8f0" strokeWidth="5.5" />
          <text x="50%" y="55%" dominantBaseline="middle" textAnchor="middle" fill="#64748b" fontSize="4.5" fontWeight="600">No Data</text>
        </svg>
      );
    }

    const pApproved = (approvedApps / totalApps) * 100;
    const pPending = (pendingApps / totalApps) * 100;
    const pRejected = (rejectedApps / totalApps) * 100;

    const r = 15.91549430918954; // circumference = 100
    const strokeDashArray1 = `${pApproved} ${100 - pApproved}`;
    const strokeDashArray2 = `${pPending} ${100 - pPending}`;
    const strokeDashArray3 = `${pRejected} ${100 - pRejected}`;

    return (
      <div style={{ position: "relative", width: "160px", height: "160px" }}>
        <svg width="100%" height="100%" viewBox="0 0 42 42" style={{ transform: "rotate(-90deg)" }}>
          <circle cx="21" cy="21" r={r} fill="transparent" stroke="#f1f5f9" strokeWidth="5.5" />
          
          {approvedApps > 0 && (
            <circle cx="21" cy="21" r={r} fill="transparent" stroke="#22c55e" strokeWidth="5.5" strokeDasharray={strokeDashArray1} strokeDashoffset={25} />
          )}
          {pendingApps > 0 && (
            <circle cx="21" cy="21" r={r} fill="transparent" stroke="#f59e0b" strokeWidth="5.5" strokeDasharray={strokeDashArray2} strokeDashoffset={25 - pApproved} />
          )}
          {rejectedApps > 0 && (
            <circle cx="21" cy="21" r={r} fill="transparent" stroke="#ef4444" strokeWidth="5.5" strokeDasharray={strokeDashArray3} strokeDashoffset={25 - pApproved - pPending} />
          )}
        </svg>
        <div style={{ position: "absolute", top: "50%", left: "50%", transform: "translate(-50%, -50%)", display: "flex", flexDirection: "column", alignItems: "center" }}>
          {pApproved > 0 && <span style={{ fontSize: "1.1rem", fontWeight: "700", color: "#22c55e" }}>{Math.round(pApproved)}%</span>}
          {pApproved === 0 && pPending > 0 && <span style={{ fontSize: "1.1rem", fontWeight: "700", color: "#f59e0b" }}>{Math.round(pPending)}%</span>}
        </div>
      </div>
    );
  };

  if (loading) {
    return (
      <div style={{ display: "flex", justifyContent: "center", alignItems: "center", height: "100%" }}>
        <p>Loading your dashboard details...</p>
      </div>
    );
  }

  return (
    <div className="content-wrapper" style={{ backgroundColor: "#f8fafc", minHeight: "100%", padding: "2rem" }}>
      {/* Title block */}
      <div style={{ marginBottom: "2rem" }}>
        <h1 className="page-title" style={{ fontSize: "1.8rem", color: "#1e293b", fontWeight: "700", marginBottom: "4px" }}>Dashboard</h1>
        <p style={{ color: "#64748b", margin: 0 }}>Welcome back, {user?.name || "User"}! Here's overview of your loan applications.</p>
      </div>

      {error && <div className="alert alert-danger">{error}</div>}

      {/* Row of Stat Cards */}
      <div className="dashboard-stats-row-mock">
        {/* Stat Card 1 */}
        <div className="stat-card-mock">
          <div className="stat-icon-container blue-bg">
            <svg xmlns="http://www.w3.org/2000/svg" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#002266" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path>
              <polyline points="14 2 14 8 20 8"></polyline>
              <line x1="16" y1="13" x2="8" y2="13"></line>
              <line x1="16" y1="17" x2="8" y2="17"></line>
            </svg>
          </div>
          <div className="stat-data-mock">
            <span className="stat-title-label">Total Applications</span>
            <span className="stat-number-val">{totalApps}</span>
            <span className="stat-subtext-label">All time applications</span>
          </div>
        </div>

        {/* Stat Card 2 */}
        <div className="stat-card-mock">
          <div className="stat-icon-container green-bg">
            <svg xmlns="http://www.w3.org/2000/svg" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#22c55e" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"></path>
              <polyline points="22 4 12 14.01 9 11.01"></polyline>
            </svg>
          </div>
          <div className="stat-data-mock">
            <span className="stat-title-label">Approved</span>
            <span className="stat-number-val">{approvedApps}</span>
            <span className="stat-subtext-label">Applications approved</span>
          </div>
        </div>

        {/* Stat Card 3 */}
        <div className="stat-card-mock">
          <div className="stat-icon-container orange-bg">
            <svg xmlns="http://www.w3.org/2000/svg" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#f59e0b" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="12" cy="12" r="10"></circle>
              <polyline points="12 6 12 12 16 14"></polyline>
            </svg>
          </div>
          <div className="stat-data-mock">
            <span className="stat-title-label">Pending</span>
            <span className="stat-number-val">{pendingApps}</span>
            <span className="stat-subtext-label">Applications pending</span>
          </div>
        </div>

        {/* Stat Card 4 */}
        <div className="stat-card-mock">
          <div className="stat-icon-container red-bg">
            <svg xmlns="http://www.w3.org/2000/svg" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#ef4444" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="12" cy="12" r="10"></circle>
              <line x1="15" y1="9" x2="9" y2="15"></line>
              <line x1="9" y1="9" x2="15" y2="15"></line>
            </svg>
          </div>
          <div className="stat-data-mock">
            <span className="stat-title-label">Rejected</span>
            <span className="stat-number-val">{rejectedApps}</span>
            <span className="stat-subtext-label">Applications rejected</span>
          </div>
        </div>
      </div>

      {/* Re-Application Restriction Alert */}
      {!eligibility.is_eligible && (
        <div className="alert alert-warning" style={{ display: "flex", gap: "12px", alignItems: "center", maxWidth: "100%", marginBottom: "2rem" }}>
          <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ flexShrink: 0 }}>
            <circle cx="12" cy="12" r="10"></circle>
            <line x1="12" y1="8" x2="12" y2="12"></line>
            <line x1="12" y1="16" x2="12.01" y2="16"></line>
          </svg>
          <div>
            <strong>Re-Application Restriction Active:</strong> You submitted an application recently. You will become eligible to apply again in <strong>{eligibility.days_remaining} days</strong>.
            <br />
            <span style={{ fontSize: "0.85rem", opacity: 0.9 }}>
              Next Eligible Application Date: <strong>{formatDate(eligibility.next_eligible_date)}</strong>
            </span>
          </div>
        </div>
      )}

      {/* Dashboard Chart and Actions Row */}
      <div className="dashboard-charts-row-mock" style={{ display: "grid", gridTemplateColumns: "1.2fr 1fr", gap: "1.5rem", marginBottom: "2rem" }}>
        
        {/* Left Card: Application Status Overview */}
        <div className="card" style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", borderRadius: "12px", border: "1px solid #e2e8f0", padding: "1.5rem" }}>
          <h3 style={{ fontSize: "1.05rem", fontWeight: "700", color: "#1e293b", margin: "0 0 1.5rem 0" }}>Application Status Overview</h3>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-around" }}>
            {renderDonutChart()}
            <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
              <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                <div style={{ width: "12px", height: "12px", borderRadius: "3px", backgroundColor: "#22c55e" }} />
                <span style={{ fontSize: "0.9rem", color: "#475569" }}>Approved ({approvedApps})</span>
              </div>
              <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                <div style={{ width: "12px", height: "12px", borderRadius: "3px", backgroundColor: "#f59e0b" }} />
                <span style={{ fontSize: "0.9rem", color: "#475569" }}>Pending ({pendingApps})</span>
              </div>
              <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                <div style={{ width: "12px", height: "12px", borderRadius: "3px", backgroundColor: "#ef4444" }} />
                <span style={{ fontSize: "0.9rem", color: "#475569" }}>Rejected ({rejectedApps})</span>
              </div>
            </div>
          </div>
        </div>

        {/* Right Card: Quick Actions */}
        <div className="card" style={{ borderRadius: "12px", border: "1px solid #e2e8f0", padding: "1.5rem", display: "flex", flexDirection: "column" }}>
          <h3 style={{ fontSize: "1.05rem", fontWeight: "700", color: "#1e293b", margin: "0 0 1.5rem 0" }}>Quick Actions</h3>
          <div style={{ display: "flex", flexDirection: "column", gap: "10px", flex: 1, justifyContent: "center" }}>
            
            {/* Quick Action 1 */}
            <Link to="/apply" style={{ textDecoration: "none", color: "inherit" }}>
              <div className="quick-action-item">
                <div className="action-icon-wrapper blue-icon">
                  <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#002266" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path>
                    <polyline points="14 2 14 8 20 8"></polyline>
                  </svg>
                </div>
                <div style={{ display: "flex", flexDirection: "column", flex: 1 }}>
                  <span className="action-title">Apply for New Loan</span>
                  <span className="action-sub">Start a new loan application</span>
                </div>
                <span style={{ color: "#64748b" }}>&rarr;</span>
              </div>
            </Link>

            {/* Quick Action 2 */}
            <Link to="/apply?step=4" style={{ textDecoration: "none", color: "inherit" }}>
              <div className="quick-action-item">
                <div className="action-icon-wrapper green-icon">
                  <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#22c55e" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path>
                    <polyline points="17 8 12 3 7 8"></polyline>
                  </svg>
                </div>
                <div style={{ display: "flex", flexDirection: "column", flex: 1 }}>
                  <span className="action-title">Upload Documents</span>
                  <span className="action-sub">Upload required documents</span>
                </div>
                <span style={{ color: "#64748b" }}>&rarr;</span>
              </div>
            </Link>

            {/* Quick Action 3 */}
            <a href="#applications-table" style={{ textDecoration: "none", color: "inherit" }}>
              <div className="quick-action-item">
                <div className="action-icon-wrapper purple-icon">
                  <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#8b5cf6" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M12 20h9"></path>
                    <path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"></path>
                  </svg>
                </div>
                <div style={{ display: "flex", flexDirection: "column", flex: 1 }}>
                  <span className="action-title">View My Applications</span>
                  <span className="action-sub">Track your application status</span>
                </div>
                <span style={{ color: "#64748b" }}>&rarr;</span>
              </div>
            </a>

          </div>
        </div>
      </div>

      {/* Applications list */}
      <div id="applications-table" className="card" style={{ borderRadius: "12px", border: "1px solid #e2e8f0", padding: "1.5rem" }}>
        <h3 style={{ fontSize: "1.05rem", fontWeight: "700", color: "#1e293b", margin: "0 0 1.5rem 0" }}>My Applications</h3>
        
        {applications.length === 0 ? (
          <div style={{ textAlign: "center", padding: "3rem 1.5rem" }}>
            <svg xmlns="http://www.w3.org/2000/svg" width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1" strokeLinecap="round" strokeLinejoin="round" style={{ color: "var(--text-muted)", marginBottom: "1rem" }}>
              <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path>
              <polyline points="14 2 14 8 20 8"></polyline>
            </svg>
            <p style={{ fontSize: "1.1rem", color: "var(--text-muted)", margin: 0 }}>No active loan applications found.</p>
          </div>
        ) : (
          <div className="table-container">
            <table className="data-table">
              <thead>
                <tr>
                  <th style={{ color: "#64748b", fontWeight: "600", fontSize: "0.85rem" }}>Application ID</th>
                  <th style={{ color: "#64748b", fontWeight: "600", fontSize: "0.85rem" }}>Loan Type</th>
                  <th style={{ color: "#64748b", fontWeight: "600", fontSize: "0.85rem" }}>Amount (₹)</th>
                  <th style={{ color: "#64748b", fontWeight: "600", fontSize: "0.85rem" }}>Status</th>
                  <th style={{ color: "#64748b", fontWeight: "600", fontSize: "0.85rem" }}>Applied On</th>
                  <th style={{ color: "#64748b", fontWeight: "600", fontSize: "0.85rem" }}>Action</th>
                </tr>
              </thead>
              <tbody>
                {applications.map((app) => (
                  <tr key={app.id}>
                    <td style={{ color: "#1e293b", fontWeight: "500" }}>{formatAppId(app)}</td>
                    <td style={{ color: "#1e293b", fontWeight: "500" }}>{app.loan_type}</td>
                    <td style={{ color: "#1e293b", fontWeight: "600" }}>{formatCurrency(app.requested_amount)}</td>
                    <td>{getStatusDisplay(app)}</td>
                    <td style={{ color: "#475569" }}>{formatDate(app.created_at)}</td>
                    <td>
                      <Link 
                        to={`/applications/${app.id}`} 
                        className="btn btn-secondary" 
                        style={{
                          padding: "0.45rem 1rem",
                          fontSize: "0.85rem",
                          textDecoration: "none",
                          border: "1px solid #0b57d0",
                          color: "#0b57d0",
                          borderRadius: "6px",
                          backgroundColor: "#ffffff",
                          fontWeight: "600"
                        }}
                      >
                        View Details
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            
            <div style={{ marginTop: "1.5rem", borderTop: "1px solid #e2e8f0", paddingTop: "1rem", display: "flex", justifyContent: "flex-end" }}>
              <span style={{ fontSize: "0.85rem", color: "#64748b" }}>
                Showing 1 to {applications.length} of {applications.length} applications
              </span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
