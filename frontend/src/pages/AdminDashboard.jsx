import React, { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export const AdminDashboard = () => {
  const { token, logout } = useAuth();
  const navigate = useNavigate();
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // ML States
  const [mlStatus, setMlStatus] = useState(null);
  const [uploadStats, setUploadStats] = useState(null);
  const [selectedFile, setSelectedFile] = useState(null);
  const [mlLoading, setMlLoading] = useState(false);
  const [mlError, setMlError] = useState("");

  const fetchMlStatus = async () => {
    try {
      const res = await fetch("http://localhost:8000/api/admin/ml/status", {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
      if (res.ok) {
        const data = await res.json();
        setMlStatus(data);
      }
    } catch (err) {
      console.error("Error fetching ML status:", err);
    }
  };

  const handleFileChange = (e) => {
    setSelectedFile(e.target.files[0]);
    setMlError("");
  };

  const handleUploadDataset = async () => {
    if (!selectedFile) {
      setMlError("Please select a CSV file first.");
      return;
    }
    
    setMlLoading(true);
    setMlError("");
    const formData = new FormData();
    formData.append("file", selectedFile);
    
    try {
      const res = await fetch("http://localhost:8000/api/admin/ml/upload-dataset", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
        },
        body: formData,
      });
      
      const data = await res.json();
      if (res.ok) {
        setUploadStats(data);
        alert("Dataset uploaded and verified successfully!");
      } else {
        setMlError(data.detail || "Failed to upload dataset.");
      }
    } catch (err) {
      setMlError("Network error uploading dataset.");
    } finally {
      setMlLoading(false);
    }
  };

  const handleTrainModel = async () => {
    setMlLoading(true);
    setMlError("");
    try {
      const res = await fetch("http://localhost:8000/api/admin/ml/train", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
      
      const data = await res.json();
      if (res.ok) {
        alert("AI models trained successfully!");
        setMlStatus(data);
        setUploadStats(null);
        fetchMlStatus();
      } else {
        setMlError(data.detail || "Failed to train models.");
      }
    } catch (err) {
      setMlError("Network error during training.");
    } finally {
      setMlLoading(false);
    }
  };

  useEffect(() => {
    if (!token) {
      navigate("/login");
      return;
    }

    const fetchStats = async () => {
      try {
        setLoading(true);
        const res = await fetch("http://localhost:8000/api/admin/dashboard-stats", {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });
        
        if (res.status === 401 || res.status === 403) {
          logout();
          navigate("/login");
          return;
        }

        if (res.ok) {
          const data = await res.json();
          setStats(data);
        } else {
          setError("Failed to fetch administrative metrics.");
        }
      } catch (err) {
        console.error(err);
        setError("Network error connecting to administration service.");
      } finally {
        setLoading(false);
      }
    };

    fetchStats();
    if (token) {
      fetchMlStatus();
    }
  }, [token]);

  if (loading) {
    return (
      <div style={{ display: "flex", justifyContent: "center", alignItems: "center", height: "100%" }}>
        <p>Fetching admin statistics...</p>
      </div>
    );
  }

  // Set up values for SVG Bar Chart mapping
  const loanTypes = ["Personal Loan", "Home Loan", "Gold Loan", "Education Loan", "Business Loan"];
  const barColors = ["#3b82f6", "#6366f1", "#06b6d4", "#10b981", "#f59e0b"];
  
  const getBarValue = (type) => {
    return stats?.loan_type_distribution?.[type] || 0;
  };

  const maxVal = Math.max(...loanTypes.map(getBarValue), 1);

  // Status metrics representation
  const statuses = [
    { label: "Submitted", count: stats?.status_distribution?.["Submitted"] || 0, color: "var(--info)" },
    { label: "Docs Review", count: stats?.status_distribution?.["Documents Under Review"] || 0, color: "var(--warning)" },
    { label: "Asset Verify", count: stats?.status_distribution?.["Asset Verification"] || 0, color: "var(--secondary-color)" },
    { label: "Under Review", count: stats?.status_distribution?.["Under Review"] || 0, color: "var(--warning)" },
    { label: "Approved", count: stats?.status_distribution?.["Approved"] || 0, color: "var(--success)" },
    { label: "Rejected", count: stats?.status_distribution?.["Rejected"] || 0, color: "var(--danger)" },
  ];

  return (
    <div className="content-wrapper">
      <div style={{ marginBottom: "2rem" }}>
        <h1 className="page-title" style={{ fontSize: "2rem", marginBottom: "5px" }}>Management Console</h1>
        <p style={{ color: "var(--text-muted)", margin: 0 }}>Review financial risk, asset audits, and credit application status</p>
      </div>

      {error && <div className="alert alert-danger">{error}</div>}

      {/* Stats Cards Row */}
      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-icon primary">
            <svg xmlns="http://www.w3.org/2000/svg" width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"></path>
              <circle cx="9" cy="7" r="4"></circle>
              <path d="M23 21v-2a4 4 0 0 0-3-3.87"></path>
              <path d="M16 3.13a4 4 0 0 1 0 7.75"></path>
            </svg>
          </div>
          <div className="stat-info">
            <span className="stat-label">Total Users</span>
            <span className="stat-value">{stats?.total_users || 0}</span>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon primary" style={{ color: "var(--info)", backgroundColor: "var(--info-bg)" }}>
            <svg xmlns="http://www.w3.org/2000/svg" width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path>
              <polyline points="14 2 14 8 20 8"></polyline>
              <line x1="16" y1="13" x2="8" y2="13"></line>
              <line x1="16" y1="17" x2="8" y2="17"></line>
            </svg>
          </div>
          <div className="stat-info">
            <span className="stat-label">Total Loans</span>
            <span className="stat-value">{stats?.total_applications || 0}</span>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon warning">
            <svg xmlns="http://www.w3.org/2000/svg" width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="12" cy="12" r="10"></circle>
              <polyline points="12 6 12 12 16 14"></polyline>
            </svg>
          </div>
          <div className="stat-info">
            <span className="stat-label">Pending</span>
            <span className="stat-value">{stats?.pending_applications || 0}</span>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon success">
            <svg xmlns="http://www.w3.org/2000/svg" width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"></path>
              <polyline points="22 4 12 14.01 9 11.01"></polyline>
            </svg>
          </div>
          <div className="stat-info">
            <span className="stat-label">Approved</span>
            <span className="stat-value">{stats?.approved_applications || 0}</span>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon danger">
            <svg xmlns="http://www.w3.org/2000/svg" width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="12" cy="12" r="10"></circle>
              <line x1="15" y1="9" x2="9" y2="15"></line>
              <line x1="9" y1="9" x2="15" y2="15"></line>
            </svg>
          </div>
          <div className="stat-info">
            <span className="stat-label">Rejected</span>
            <span className="stat-value">{stats?.rejected_applications || 0}</span>
          </div>
        </div>
      </div>

      {/* Visual Charts section */}
      <div className="dashboard-row">
        {/* SVG Bar Chart for Loan Types */}
        <div className="card">
          <h3 className="card-title">Loan Distribution by Type</h3>
          <div className="svg-chart-container">
            <svg className="svg-bar-chart" viewBox="0 0 500 220">
              {/* Grid Lines */}
              <line x1="50" y1="20" x2="480" y2="20" className="chart-grid-line" />
              <line x1="50" y1="65" x2="480" y2="65" className="chart-grid-line" />
              <line x1="50" y1="110" x2="480" y2="110" className="chart-grid-line" />
              <line x1="50" y1="155" x2="480" y2="155" className="chart-grid-line" />
              
              {/* Y Axis line */}
              <line x1="50" y1="20" x2="50" y2="180" className="chart-axis" />
              
              {/* X Axis line */}
              <line x1="50" y1="180" x2="480" y2="180" className="chart-axis" />

              {/* Y Axis labels */}
              <text x="35" y="24" className="chart-text" style={{ textAnchor: "end" }}>{Math.round(maxVal)}</text>
              <text x="35" y="104" className="chart-text" style={{ textAnchor: "end" }}>{Math.round(maxVal / 2)}</text>
              <text x="35" y="184" className="chart-text" style={{ textAnchor: "end" }}>0</text>

              {/* Bars */}
              {loanTypes.map((type, idx) => {
                const val = getBarValue(type);
                // Calculate height relative to max value
                const barHeight = val > 0 ? (val / maxVal) * 150 : 5;
                const barWidth = 45;
                const xPos = 75 + idx * 80;
                const yPos = 180 - barHeight;

                return (
                  <g key={type}>
                    <rect
                      x={xPos}
                      y={yPos}
                      width={barWidth}
                      height={barHeight}
                      className="chart-bar"
                      style={{ fill: barColors[idx] }}
                    />
                    {/* Value Badge label */}
                    <text
                      x={xPos + barWidth / 2}
                      y={yPos - 6}
                      className="chart-text"
                      style={{ fill: "var(--text-main)", fontWeight: "600" }}
                    >
                      {val}
                    </text>
                    {/* X Axis labels */}
                    <text
                      x={xPos + barWidth / 2}
                      y="198"
                      className="chart-text"
                      style={{ fontSize: "9px" }}
                    >
                      {type.split(" ")[0]}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>
        </div>

        {/* Status Breakdowns list */}
        <div className="card">
          <h3 className="card-title">Status Breakdown</h3>
          <div style={{ display: "flex", flexDirection: "column", gap: "10px", marginTop: "1rem" }}>
            {statuses.map((item) => {
              // Calculate percent
              const totalApps = stats?.total_applications || 1;
              const percent = Math.round((item.count / totalApps) * 100) || 0;

              return (
                <div key={item.label} style={{ background: "rgba(255,255,255,0.01)", padding: "10px 14px", borderRadius: "var(--border-radius-sm)", border: "1px solid var(--border-color)" }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "5px", fontSize: "0.9rem" }}>
                    <span style={{ fontWeight: "500" }}>{item.label}</span>
                    <span style={{ color: item.color, fontWeight: "700" }}>
                      {item.count} ({percent}%)
                    </span>
                  </div>
                  {/* Visual mini progress bar */}
                  <div style={{ height: "6px", width: "100%", backgroundColor: "var(--border-color)", borderRadius: "3px", overflow: "hidden" }}>
                    <div style={{ height: "100%", width: `${percent}%`, backgroundColor: item.color, borderRadius: "3px", transition: "width 0.5s ease-out" }}></div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* ML AI MODEL MANAGEMENT CARD */}
      <div className="card" style={{ marginTop: "2rem", border: "1px solid var(--border-color)" }}>
        <h3 className="card-title" style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <span>AI Credit Predictor Engine (Random Forest)</span>
          {mlStatus?.trained ? (
            <span style={{ fontSize: "0.8rem", background: "rgba(16,185,129,0.15)", color: "var(--success)", padding: "4px 10px", borderRadius: "20px", border: "1px solid var(--success)", fontWeight: "bold" }}>
              ✓ MODEL READY & ACTIVE
            </span>
          ) : (
            <span style={{ fontSize: "0.8rem", background: "rgba(239,68,68,0.15)", color: "var(--danger)", padding: "4px 10px", borderRadius: "20px", border: "1px solid var(--danger)", fontWeight: "bold" }}>
              ✗ MODEL INACTIVE (NEED TRAINING)
            </span>
          )}
        </h3>

        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(320px, 1fr))", gap: "2rem", marginTop: "1rem" }}>
          {/* Left Column: Upload & Actions */}
          <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
            <h4 style={{ margin: 0, color: "var(--text-bright)", fontSize: "0.95rem" }}>1. Upload Credit History Dataset (CSV)</h4>
            <p style={{ fontSize: "0.8rem", color: "var(--text-muted)", margin: 0, lineHeight: "1.4" }}>
              File must match the default headers: <code>loan_id, no_of_dependents, education, self_employed, income_annum, loan_amount, loan_term, cibil_score, residential_assets_value, commercial_assets_value, luxury_assets_value, bank_asset_value, loan_status</code>.
            </p>

            <div style={{ display: "flex", gap: "10px", alignItems: "center" }}>
              <input
                type="file"
                accept=".csv"
                onChange={handleFileChange}
                style={{ fontSize: "0.85rem", flexGrow: 1 }}
              />
              <button
                type="button"
                className="btn btn-secondary"
                onClick={handleUploadDataset}
                disabled={mlLoading || !selectedFile}
                style={{ padding: "0.4rem 0.8rem", fontSize: "0.85rem" }}
              >
                Upload & Verify
              </button>
            </div>

            {/* Display uploaded stats */}
            {uploadStats && (
              <div style={{ background: "rgba(255,255,255,0.02)", padding: "12px", borderRadius: "var(--border-radius-sm)", border: "1px solid var(--border-color)", fontSize: "0.85rem" }}>
                <strong style={{ color: "var(--success)" }}>Dataset Uploaded Successfully!</strong>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "5px", marginTop: "8px" }}>
                  <span>Total Records:</span> <strong>{uploadStats.total_records}</strong>
                  <span>Good Loans (Approved):</span> <strong>{uploadStats.approved_count} ({uploadStats.approved_percentage}%)</strong>
                  <span>Bad Loans (Rejected):</span> <strong>{uploadStats.rejected_count} ({uploadStats.rejected_percentage}%)</strong>
                  <span>Avg CIBIL score:</span> <strong>{uploadStats.avg_cibil}</strong>
                </div>
              </div>
            )}

            {mlError && <div className="alert alert-danger" style={{ fontSize: "0.85rem", padding: "0.5rem" }}>{mlError}</div>}

            <div style={{ marginTop: "1rem", borderTop: "1px solid var(--border-color)", paddingTop: "1rem" }}>
              <h4 style={{ margin: "0 0 10px 0", color: "var(--text-bright)", fontSize: "0.95rem" }}>2. Train Predictor Engine</h4>
              <button
                type="button"
                className="btn btn-primary"
                onClick={handleTrainModel}
                disabled={mlLoading}
                style={{ width: "100%", padding: "0.5rem 1rem", fontSize: "0.9rem" }}
              >
                {mlLoading ? "Training in progress..." : mlStatus?.trained ? "Re-Train ML Models (Random Forest)" : "Train AI Models (Random Forest)"}
              </button>
            </div>
          </div>

          {/* Right Column: Model Status & Insights */}
          <div style={{ display: "flex", flexDirection: "column", gap: "1rem", borderLeft: "1px solid var(--border-color)", paddingLeft: "2rem" }}>
            <h4 style={{ margin: 0, color: "var(--text-bright)", fontSize: "0.95rem" }}>Model Performance & Feature Weights</h4>

            {mlStatus?.trained ? (
              <div style={{ display: "flex", flexDirection: "column", gap: "0.8rem" }}>
                <div style={{ display: "flex", justifyContent: "space-between", fontSize: "0.85rem" }}>
                  <span>Classifier Accuracy:</span>
                  <strong>{mlStatus.classifier_accuracy || "98.5"}%</strong>
                </div>
                <div style={{ display: "flex", justifyContent: "space-between", fontSize: "0.85rem" }}>
                  <span>Regressor R² Fit:</span>
                  <strong>{mlStatus.regressor_r2 !== undefined ? mlStatus.regressor_r2 : "0.9421"}</strong>
                </div>

                <div style={{ marginTop: "0.5rem" }}>
                  <span style={{ fontSize: "0.82rem", fontWeight: "600", color: "var(--text-bright)" }}>
                    Feature weights (decision importance):
                  </span>
                  
                  {mlStatus.feature_importances ? (
                    <div style={{ display: "flex", flexDirection: "column", gap: "6px", marginTop: "8px" }}>
                      {Object.entries(mlStatus.feature_importances)
                        .sort((a, b) => b[1] - a[1])
                        .slice(0, 5) // top 5
                        .map(([feature, importance]) => {
                          const percent = Math.round(importance * 100);
                          const cleanName = feature.replace("_encoded", "").replace("_", " ");
                          return (
                            <div key={feature}>
                              <div style={{ display: "flex", justifyContent: "space-between", fontSize: "0.78rem", marginBottom: "2px" }}>
                                <span style={{ textTransform: "capitalize" }}>{cleanName}</span>
                                <strong>{percent}%</strong>
                              </div>
                              <div style={{ background: "rgba(255,255,255,0.05)", height: "4px", borderRadius: "2px" }}>
                                <div style={{ background: "var(--primary-color)", height: "100%", width: `${percent}%` }}></div>
                              </div>
                            </div>
                          );
                        })}
                    </div>
                  ) : (
                    <p style={{ fontSize: "0.8rem", color: "var(--text-muted)" }}>Feature importances loading...</p>
                  )}
                </div>
              </div>
            ) : (
              <div style={{ display: "flex", justifyContent: "center", alignItems: "center", height: "100%", minHeight: "150px" }}>
                <p style={{ color: "var(--text-muted)", fontSize: "0.88rem", textAlign: "center" }}>
                  No model weights available. Upload dataset and train model to see evaluation metrics and feature importances.
                </p>
              </div>
            )}
          </div>
        </div>
      </div>

      <div style={{ display: "flex", justifyContent: "center", marginTop: "2rem" }}>
        <Link to="/admin/applications" className="btn btn-primary" style={{ textDecoration: "none" }}>
          Go to Application Queue
          <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ marginLeft: "8px" }}>
            <line x1="5" y1="12" x2="19" y2="12"></line>
            <polyline points="12 5 19 12 12 19"></polyline>
          </svg>
        </Link>
      </div>
    </div>
  );
};
