import React, { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export const Dashboard = () => {
  const { token, logout } = useAuth();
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
        // Fetch applications list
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

        // Fetch eligibility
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

  const getStatusClass = (statusStr) => {
    return statusStr.toLowerCase().replace(/ /g, "-");
  };

  const formatCurrency = (val) => {
    return new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
    }).format(val);
  };

  const formatDate = (dateStr) => {
    const d = new Date(dateStr);
    return d.toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
  };

  if (loading) {
    return (
      <div style={{ display: "flex", justifyContent: "center", alignItems: "center", height: "100%" }}>
        <p>Loading your dashboard details...</p>
      </div>
    );
  }

  return (
    <div className="content-wrapper">
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "2rem" }}>
        <div>
          <h1 className="page-title" style={{ fontSize: "2rem", marginBottom: "5px" }}>Welcome Back</h1>
          <p style={{ color: "var(--text-muted)", margin: 0 }}>Track and manage your active loan applications</p>
        </div>
        
        <Link 
          to="/apply" 
          className={`btn btn-primary ${!eligibility.is_eligible ? "disabled" : ""}`}
          onClick={(e) => {
            if (!eligibility.is_eligible) {
              e.preventDefault();
            }
          }}
          style={{ textDecoration: "none" }}
        >
          <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ marginRight: "8px" }}>
            <line x1="12" y1="5" x2="12" y2="19"></line>
            <line x1="5" y1="12" x2="19" y2="12"></line>
          </svg>
          Apply for New Loan
        </Link>
      </div>

      {error && <div className="alert alert-danger">{error}</div>}

      {/* Re-Application Restriction Alert */}
      {!eligibility.is_eligible && (
        <div className="alert alert-warning" style={{ display: "flex", gap: "12px", alignItems: "center" }}>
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

      {/* Applications list */}
      <div className="card">
        <h3 className="card-title" style={{ borderBottom: "1px solid var(--border-color)", paddingBottom: "1rem" }}>My Loan Applications</h3>
        
        {applications.length === 0 ? (
          <div style={{ textAlign: "center", padding: "3rem 1.5rem" }}>
            <svg xmlns="http://www.w3.org/2000/svg" width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1" strokeLinecap="round" strokeLinejoin="round" style={{ color: "var(--text-muted)", marginBottom: "1rem" }}>
              <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path>
              <polyline points="14 2 14 8 20 8"></polyline>
            </svg>
            <p style={{ fontSize: "1.1rem", color: "var(--text-muted)", margin: 0 }}>No active loan applications found.</p>
            {eligibility.is_eligible && (
              <p style={{ fontSize: "0.9rem", color: "var(--text-dark)", marginTop: "8px" }}>
                Click the "Apply for New Loan" button above to start your first application.
              </p>
            )}
          </div>
        ) : (
          <div className="table-container">
            <table className="data-table">
              <thead>
                <tr>
                  <th>App ID</th>
                  <th>Loan Type</th>
                  <th>Applicant Name</th>
                  <th>Amount Requested</th>
                  <th>Tenure</th>
                  <th>Status</th>
                  <th>Submitted On</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {applications.map((app) => (
                  <tr key={app.id}>
                    <td>#{app.id}</td>
                    <td><strong>{app.loan_type}</strong></td>
                    <td>{app.full_name}</td>
                    <td>{formatCurrency(app.requested_amount)}</td>
                    <td>{app.tenure_years} {app.tenure_years === 1 ? "Year" : "Years"}</td>
                    <td>
                      <span className={`status-badge ${getStatusClass(app.status)}`}>
                        {app.status}
                      </span>
                    </td>
                    <td>{formatDate(app.created_at)}</td>
                    <td>
                      <Link 
                        to={`/applications/${app.id}`} 
                        className="btn btn-secondary" 
                        style={{ padding: "0.4rem 0.8rem", fontSize: "0.85rem", textDecoration: "none" }}
                      >
                        Track Status
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
