import React, { useState, useEffect } from "react";
import { useParams, Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { Timeline } from "../components/Timeline";

export const ApplicationDetail = () => {
  const { id } = useParams();
  const { token, user, logout } = useAuth();
  const navigate = useNavigate();

  const [app, setApp] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [refreshTrigger, setRefreshTrigger] = useState(0);

  // Admin Inputs
  const [docRemarks, setDocRemarks] = useState({});
  const [assetRemark, setAssetRemark] = useState("");
  const [statusVal, setStatusVal] = useState("Under Review");
  const [statusRemark, setStatusRemark] = useState("");
  const [submittingAction, setSubmittingAction] = useState(false);
  const [previews, setPreviews] = useState({});

  // Dynamic preview loader for documents
  useEffect(() => {
    if (!app || !app.documents || app.documents.length === 0) return;

    let active = true;
    const loadedUrls = {};

    const loadPreviews = async () => {
      for (const doc of app.documents) {
        if (!active) break;
        if (previews[doc.id]) continue; // Already loaded

        try {
          const response = await fetch(`http://localhost:8000/api/documents/download/${doc.file_path}`, {
            headers: {
              Authorization: `Bearer ${token}`,
            },
          });
          if (response.ok && active) {
            const blob = await response.blob();
            const url = URL.createObjectURL(blob);
            loadedUrls[doc.id] = url;
            setPreviews((prev) => ({ ...prev, [doc.id]: url }));
          }
        } catch (err) {
          console.error("Failed to load preview for doc", doc.id, err);
        }
      }
    };

    loadPreviews();

    return () => {
      active = false;
      Object.values(loadedUrls).forEach((url) => URL.revokeObjectURL(url));
    };
  }, [app, token]);

  useEffect(() => {
    if (!token) {
      navigate("/login");
      return;
    }

    const fetchDetail = async () => {
      try {
        setLoading(true);
        const res = await fetch(`http://localhost:8000/api/applications/${id}`, {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });

        if (res.status === 401) {
          logout();
          navigate("/login");
          return;
        }

        if (res.status === 403) {
          setError("You are not authorized to view this application.");
          return;
        }

        if (res.ok) {
          const data = await res.json();
          setApp(data);
          setStatusVal(data.status); // Default status select value to current status
        } else {
          setError("Loan application details not found.");
        }
      } catch (err) {
        console.error(err);
        setError("Network error fetching application detail.");
      } finally {
        setLoading(false);
      }
    };

    fetchDetail();
  }, [id, token, refreshTrigger]);

  const handleDownload = async (filePath, originalName) => {
    try {
      const response = await fetch(`http://localhost:8000/api/documents/download/${filePath}`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
      if (!response.ok) throw new Error("Failed to download file");
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = originalName;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(url);
    } catch (err) {
      alert("Error downloading file: " + err.message);
    }
  };

  const handleVerifyDocument = async (docId, isVerified) => {
    const remark = docRemarks[docId] || "";
    try {
      setSubmittingAction(true);
      const res = await fetch(`http://localhost:8000/api/admin/documents/${docId}/verify`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ is_verified: isVerified, remarks: remark }),
      });

      if (res.ok) {
        alert(`Document marked as ${isVerified ? "VALID" : "INVALID"}`);
        // Clear remark input
        setDocRemarks(prev => ({ ...prev, [docId]: "" }));
        setRefreshTrigger(prev => prev + 1);
      } else {
        const errData = await res.json();
        alert(`Failed to verify document: ${errData.detail || "Error"}`);
      }
    } catch (err) {
      alert("Network error updating document status.");
    } finally {
      setSubmittingAction(false);
    }
  };

  const handleVerifyAsset = async () => {
    if (!assetRemark) {
      alert("Please add verification remarks for the asset.");
      return;
    }
    try {
      setSubmittingAction(true);
      const res = await fetch(`http://localhost:8000/api/admin/applications/${id}/verify-asset`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ remark: assetRemark }),
      });

      if (res.ok) {
        alert("Collateral asset verification remark logged successfully.");
        setAssetRemark("");
        setRefreshTrigger(prev => prev + 1);
      } else {
        const errData = await res.json();
        alert(`Failed to log asset verification: ${errData.detail || "Error"}`);
      }
    } catch (err) {
      alert("Network error.");
    } finally {
      setSubmittingAction(false);
    }
  };

  const handleUpdateStatus = async () => {
    try {
      setSubmittingAction(true);
      let queryUrl = `http://localhost:8000/api/admin/applications/${id}/update-status?status_val=${encodeURIComponent(statusVal)}`;
      
      const res = await fetch(queryUrl, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ remark: statusRemark }),
      });

      if (res.ok) {
        alert(`Application status updated to: ${statusVal}`);
        setStatusRemark("");
        setRefreshTrigger(prev => prev + 1);
      } else {
        const errData = await res.json();
        alert(`Failed to update status: ${errData.detail || "Error"}`);
      }
    } catch (err) {
      alert("Network error.");
    } finally {
      setSubmittingAction(false);
    }
  };

  const getStatusClass = (statusStr) => {
    if (!statusStr) return "";
    return statusStr.toLowerCase().replace(/ /g, "-");
  };

  const formatCurrency = (val) => {
    return new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
    }).format(val || 0);
  };

  const formatDate = (dateStr) => {
    if (!dateStr) return "";
    const d = new Date(dateStr);
    return d.toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
  };

  const handleDocRemarkChange = (docId, val) => {
    setDocRemarks(prev => ({
      ...prev,
      [docId]: val
    }));
  };

  if (loading) {
    return (
      <div style={{ display: "flex", justifyContent: "center", alignItems: "center", height: "100%" }}>
        <p>Loading application detailed profile...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="content-wrapper">
        <div className="alert alert-danger">{error}</div>
        <Link to={user?.role === "admin" ? "/admin/applications" : "/dashboard"} className="btn btn-secondary">
          Back to List
        </Link>
      </div>
    );
  }

  return (
    <div className="content-wrapper">
      {/* Header */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "2rem", borderBottom: "1px solid var(--border-color)", paddingBottom: "1rem" }}>
        <div>
          <span style={{ fontSize: "0.9rem", color: "var(--primary-color)", fontWeight: "600", textTransform: "uppercase" }}>
            Application ID #{app.id}
          </span>
          <h2 style={{ margin: "5px 0 0 0", fontFamily: "var(--font-heading)" }}>{app.full_name}'s {app.loan_type}</h2>
        </div>

        <div style={{ display: "flex", gap: "10px", alignItems: "center" }}>
          <span className={`status-badge ${getStatusClass(app.status)}`} style={{ padding: "0.5rem 1rem", fontSize: "0.9rem" }}>
            {app.status}
          </span>
          <Link to={user?.role === "admin" ? "/admin/applications" : "/dashboard"} className="btn btn-secondary" style={{ textDecoration: "none" }}>
            Back to Queue
          </Link>
        </div>
      </div>

      <div className="detail-grid">
        {/* PERSONAL DETAILS CARD */}
        <div className="card">
          <h3 className="detail-section-title">Personal Details</h3>
          <div className="detail-item">
            <span className="detail-item-label">Full Name</span>
            <span className="detail-item-value">{app.full_name}</span>
          </div>
          <div className="detail-item">
            <span className="detail-item-label">Date of Birth</span>
            <span className="detail-item-value">{formatDate(app.dob)}</span>
          </div>
          <div className="detail-item">
            <span className="detail-item-label">Gender</span>
            <span className="detail-item-value">{app.gender}</span>
          </div>
          {app.pan_number && (
            <div className="detail-item">
              <span className="detail-item-label">PAN Number</span>
              <span className="detail-item-value" style={{ textTransform: "uppercase", fontWeight: "bold", color: "var(--text-bright)" }}>{app.pan_number}</span>
            </div>
          )}
          <div className="detail-item">
            <span className="detail-item-label">Mobile Number</span>
            <span className="detail-item-value">{app.mobile}</span>
          </div>
          <div className="detail-item">
            <span className="detail-item-label">Email Address</span>
            <span className="detail-item-value">{app.email}</span>
          </div>
          <div className="detail-item" style={{ flexDirection: "column", alignItems: "flex-start", border: "none" }}>
            <span className="detail-item-label" style={{ marginBottom: "4px" }}>Residential Address</span>
            <span className="detail-item-value" style={{ fontWeight: "normal", color: "var(--text-muted)", fontSize: "0.9rem" }}>
              {app.address}
            </span>
          </div>
        </div>

        {/* EMPLOYMENT DETAILS CARD */}
        <div className="card">
          <h3 className="detail-section-title">Employment & Income</h3>
          {app.employment_details ? (
            <>
              <div className="detail-item">
                <span className="detail-item-label">Education Status</span>
                <span className="detail-item-value">{app.education || "N/A"}</span>
              </div>
              <div className="detail-item">
                <span className="detail-item-label">Self Employed?</span>
                <span className="detail-item-value">{app.self_employed || "N/A"}</span>
              </div>
              <div className="detail-item">
                <span className="detail-item-label">CIBIL Credit Score</span>
                <span className="detail-item-value" style={{ fontWeight: "bold", color: app.cibil_score >= 700 ? "var(--success)" : app.cibil_score >= 600 ? "var(--warning)" : "var(--danger)" }}>
                  {app.cibil_score || "N/A"}
                </span>
              </div>
              <div className="detail-item">
                <span className="detail-item-label">Dependents Count</span>
                <span className="detail-item-value">{app.no_of_dependents !== null ? app.no_of_dependents : "N/A"}</span>
              </div>
              <div className="detail-item">
                <span className="detail-item-label">Employer Name</span>
                <span className="detail-item-value">{app.employment_details.company_name}</span>
              </div>
              <div className="detail-item">
                <span className="detail-item-label">Designation</span>
                <span className="detail-item-value">{app.employment_details.job_title}</span>
              </div>
              <div className="detail-item">
                <span className="detail-item-label">Experience</span>
                <span className="detail-item-value">{app.employment_details.work_experience}</span>
              </div>
              <div className="detail-item">
                <span className="detail-item-label">Monthly Net Salary</span>
                <span className="detail-item-value">{formatCurrency(app.employment_details.monthly_salary)}</span>
              </div>
            </>
          ) : (
            <p style={{ color: "var(--text-muted)" }}>No employment data available.</p>
          )}
        </div>

        {/* LOAN INFO CARD */}
        <div className="card">
          <h3 className="detail-section-title">Loan Request & Liabilities</h3>
          <div className="detail-item">
            <span className="detail-item-label">Loan Program</span>
            <span className="detail-item-value" style={{ color: "var(--primary-color)" }}>{app.loan_type}</span>
          </div>
          <div className="detail-item">
            <span className="detail-item-label">Requested Principal</span>
            <span className="detail-item-value" style={{ fontSize: "1.1rem" }}>{formatCurrency(app.requested_amount)}</span>
          </div>
          <div className="detail-item">
            <span className="detail-item-label">Tenure Duration</span>
            <span className="detail-item-value">{app.tenure_years} Years</span>
          </div>
          <div className="detail-item" style={{ flexDirection: "column", alignItems: "flex-start", border: "none", marginBottom: "1rem" }}>
            <span className="detail-item-label" style={{ marginBottom: "4px" }}>Purpose of Funds</span>
            <span className="detail-item-value" style={{ fontWeight: "normal", color: "var(--text-muted)", fontSize: "0.9rem" }}>
              {app.purpose}
            </span>
          </div>

          <div style={{ borderTop: "1px solid var(--border-color)", paddingTop: "1rem" }}>
            <div className="detail-item">
              <span className="detail-item-label">Has Existing Loans?</span>
              <span className="detail-item-value">{app.existing_loan ? "Yes" : "No"}</span>
            </div>
            {app.existing_loan && (
              <>
                <div className="detail-item">
                  <span className="detail-item-label">Outstanding Liability</span>
                  <span className="detail-item-value">{formatCurrency(app.existing_loan_amount)}</span>
                </div>
                <div className="detail-item">
                  <span className="detail-item-label">Current Monthly EMI</span>
                  <span className="detail-item-value">{formatCurrency(app.monthly_emi)}</span>
                </div>
              </>
            )}
          </div>
        </div>
      </div>

      {/* COLLATERAL ASSET CARD */}
      <div className="card" style={{ marginBottom: "2rem" }}>
        <h3 className="detail-section-title">Collateral Security Details</h3>
        {app.asset_details ? (
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))", gap: "1.5rem" }}>
            <div>
              <div className="detail-item">
                <span className="detail-item-label">Security Asset Type</span>
                <span className="detail-item-value" style={{ color: "var(--info)", textTransform: "uppercase" }}>
                  {app.asset_details.asset_type}
                </span>
              </div>
              <div className="detail-item">
                <span className="detail-item-label">Applicant Estimated Valuation</span>
                <span className="detail-item-value" style={{ fontSize: "1.1rem" }}>{formatCurrency(app.asset_details.estimated_value)}</span>
              </div>
              
              {app.asset_details.asset_type === "Gold" ? (
                <>
                  <div className="detail-item">
                    <span className="detail-item-label">Gold Weight (grams)</span>
                    <span className="detail-item-value">{app.asset_details.gold_weight} g</span>
                  </div>
                  <div className="detail-item">
                    <span className="detail-item-label">Gold Purity</span>
                    <span className="detail-item-value">{app.asset_details.gold_purity}</span>
                  </div>
                </>
              ) : (
                <>
                  <div className="detail-item">
                    <span className="detail-item-label">Survey / Khata Number</span>
                    <span className="detail-item-value">{app.asset_details.survey_number}</span>
                  </div>
                  <div className="detail-item">
                    <span className="detail-item-label">Property Area (Sq.ft)</span>
                    <span className="detail-item-value">{app.asset_details.area_sqft} sq.ft</span>
                  </div>
                  <div className="detail-item">
                    <span className="detail-item-label">Market rate per sq.ft</span>
                    <span className="detail-item-value">{formatCurrency(app.asset_details.market_rate_sqft)}/sq.ft</span>
                  </div>
                  <div className="detail-item">
                    <span className="detail-item-label font-bold">Total Property Value</span>
                    <span className="detail-item-value">{formatCurrency(app.asset_details.total_property_value)}</span>
                  </div>
                </>
              )}
            </div>

            <div>
              {app.asset_details.asset_type !== "Gold" && (
                <div style={{ display: "flex", flexDirection: "column", height: "100%" }}>
                  <span className="detail-item-label" style={{ marginBottom: "5px" }}>Property Address Location</span>
                  <p style={{ margin: "0 0 1rem 0", fontSize: "0.9rem", color: "var(--text-muted)" }}>{app.asset_details.property_address}</p>
                  
                  <span className="detail-item-label" style={{ marginBottom: "5px" }}>Property Description</span>
                  <p style={{ margin: 0, fontSize: "0.9rem", color: "var(--text-muted)", flexGrow: 1 }}>
                    {app.asset_details.property_description || "No description provided."}
                  </p>
                </div>
              )}
            </div>

            {/* Asset Audit Actions for Admin */}
            {user?.role === "admin" && (
              <div style={{ borderLeft: "1px solid var(--border-color)", paddingLeft: "1.5rem" }}>
                <h4 style={{ margin: "0 0 10px 0" }}>Asset Auditing (Admin)</h4>
                <div className="form-group" style={{ marginBottom: "10px" }}>
                  <textarea
                    className="form-control"
                    placeholder="Input asset verification comments, weights verify, structural/title deed notes..."
                    value={assetRemark}
                    onChange={(e) => setAssetRemark(e.target.value)}
                    rows="3"
                  ></textarea>
                </div>
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={handleVerifyAsset}
                  disabled={submittingAction || !assetRemark}
                  style={{ width: "100%", padding: "0.5rem 1rem", fontSize: "0.85rem" }}
                >
                  Submit Asset Verification Logs
                </button>
              </div>
            )}
          </div>
        ) : (
          <p style={{ color: "var(--text-muted)" }}>No collateral details found.</p>
        )}
      </div>

      {/* UPLOADED DOCUMENTS & VALIDATIONS */}
      <div className="card" style={{ marginBottom: "2rem" }}>
        <h3 className="detail-section-title">Submitted Supporting Documents</h3>
        {app.documents.length === 0 ? (
          <p style={{ color: "var(--text-muted)" }}>No files uploaded yet.</p>
        ) : (
          <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
            {app.documents.map((doc) => (
              <div 
                key={doc.id} 
                style={{ 
                  display: "grid", 
                  gridTemplateColumns: user?.role === "admin" ? "1.5fr 1fr 1fr" : "2fr 1fr", 
                  gap: "1.5rem", 
                  alignItems: "center", 
                  padding: "1rem", 
                  border: "1px solid var(--border-color)", 
                  borderRadius: "var(--border-radius-md)", 
                  background: "rgba(255,255,255,0.01)" 
                }}
              >
                {/* Col 1: Doc Details, Preview & Downloader */}
                <div style={{ display: "flex", gap: "1.5rem", alignItems: "center" }}>
                  {/* Document Preview Thumbnail */}
                  <div style={{ width: "90px", height: "90px", flexShrink: 0, borderRadius: "var(--border-radius-sm)", border: "1px solid var(--border-color)", background: "rgba(0,0,0,0.3)", overflow: "hidden", display: "flex", alignItems: "center", justifyContent: "center" }}>
                    {previews[doc.id] ? (
                      ["png", "jpg", "jpeg"].includes(doc.file_type.toLowerCase()) ? (
                        <img src={previews[doc.id]} alt="Preview" style={{ width: "100%", height: "100%", objectFit: "cover" }} />
                      ) : doc.file_type.toLowerCase() === "pdf" ? (
                        <object data={previews[doc.id]} type="application/pdf" style={{ width: "100%", height: "100%", overflow: "hidden" }}>
                          <span style={{ fontSize: "0.75rem", color: "var(--text-muted)" }}>PDF</span>
                        </object>
                      ) : (
                        <span style={{ fontSize: "0.8rem", color: "var(--text-dark)" }}>Doc</span>
                      )
                    ) : (
                      <span style={{ fontSize: "0.7rem", color: "var(--text-dark)", textAlign: "center" }}>Loading...</span>
                    )}
                  </div>

                  {/* Doc Metadata & Actions */}
                  <div style={{ flexGrow: 1 }}>
                    <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                      <strong style={{ fontSize: "1rem" }}>{doc.doc_type}</strong>
                      <span style={{ fontSize: "0.8rem", color: "var(--text-dark)", textTransform: "uppercase" }}>({doc.file_type})</span>
                    </div>
                    <p style={{ margin: "5px 0", fontSize: "0.85rem", color: "var(--text-muted)" }}>
                      Original File: {doc.file_name}
                    </p>
                    <button 
                      onClick={() => handleDownload(doc.file_path, doc.file_name)}
                      className="btn btn-secondary"
                      style={{ padding: "0.3rem 0.6rem", fontSize: "0.8rem", marginTop: "5px" }}
                    >
                      <svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" style={{ marginRight: "4px" }}>
                        <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path>
                        <polyline points="7 10 12 15 17 10"></polyline>
                        <line x1="12" y1="15" x2="12" y2="3"></line>
                      </svg>
                      Download File Sec-Blob
                    </button>
                  </div>
                </div>

                {/* Col 2: Verification Status Label */}
                <div>
                  <div style={{ display: "flex", flexDirection: "column", gap: "4px" }}>
                    <span className="detail-item-label">Verification Status:</span>
                    {doc.is_verified === true ? (
                      <span style={{ color: "var(--success)", fontWeight: "700" }}>✓ VERIFIED VALID</span>
                    ) : doc.is_verified === false ? (
                      <span style={{ color: "var(--danger)", fontWeight: "700" }}>✗ INVALID / FLAGGED</span>
                    ) : (
                      <span style={{ color: "var(--warning)", fontWeight: "700" }}>⏳ PENDING AUDIT</span>
                    )}

                    {doc.remarks && (
                      <span style={{ fontSize: "0.85rem", color: "var(--text-muted)", background: "rgba(255,255,255,0.02)", padding: "4px 8px", borderRadius: "4px", border: "1px solid var(--border-color)", marginTop: "4px" }}>
                        <strong>Remarks:</strong> {doc.remarks}
                      </span>
                    )}

                    {/* OCR verification match output */}
                    {doc.ocr_status && (
                      <div style={{ marginTop: "8px", borderTop: "1px dashed var(--border-color)", paddingTop: "6px" }}>
                        <span style={{ fontSize: "0.75rem", textTransform: "uppercase", color: "var(--text-muted)", display: "block" }}>
                          OCR Match Check:
                        </span>
                        <span 
                          style={{ 
                            fontSize: "0.82rem", 
                            fontWeight: "700", 
                            color: doc.ocr_status === "Match" ? "var(--success)" : doc.ocr_status === "Mismatch" ? "var(--danger)" : "var(--text-bright)",
                            display: "inline-block",
                            marginTop: "2px"
                          }}
                        >
                          {doc.ocr_status === "Match" ? "✓ MATCH" : doc.ocr_status === "Mismatch" ? "⚠ MISMATCH" : doc.ocr_status}
                        </span>
                        {doc.ocr_details && (
                          <p style={{ margin: "2px 0 0 0", fontSize: "0.78rem", color: "var(--text-muted)", fontStyle: "italic", lineHeight: "1.2" }}>
                            {doc.ocr_details}
                          </p>
                        )}
                      </div>
                    )}
                  </div>
                </div>

                {/* Col 3: Admin verification fields */}
                {user?.role === "admin" && (
                  <div style={{ borderLeft: "1px solid var(--border-color)", paddingLeft: "1.5rem" }}>
                    <div className="form-group" style={{ marginBottom: "6px" }}>
                      <input
                        type="text"
                        className="form-control"
                        placeholder="Add reasons/flag details..."
                        style={{ padding: "0.4rem", fontSize: "0.85rem" }}
                        value={docRemarks[doc.id] || ""}
                        onChange={(e) => handleDocRemarkChange(doc.id, e.target.value)}
                      />
                    </div>
                    <div style={{ display: "flex", gap: "6px" }}>
                      <button
                        type="button"
                        className="btn btn-success"
                        style={{ flexGrow: 1, padding: "0.3rem", fontSize: "0.75rem" }}
                        disabled={submittingAction}
                        onClick={() => handleVerifyDocument(doc.id, true)}
                      >
                        Approve
                      </button>
                      <button
                        type="button"
                        className="btn btn-danger"
                        style={{ flexGrow: 1, padding: "0.3rem", fontSize: "0.75rem" }}
                        disabled={submittingAction}
                        onClick={() => handleVerifyDocument(doc.id, false)}
                      >
                        Flag Invalid
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* AI CREDIT DECISION MODEL PREDICTIONS (ADMIN ONLY) */}
      {user?.role === "admin" && app.predicted_status && (
        <div className="card" style={{ marginBottom: "2rem", border: "1px solid var(--info)", background: "rgba(14, 165, 233, 0.02)" }}>
          <h3 className="detail-section-title" style={{ color: "var(--info)", borderBottom: "1px solid var(--info)" }}>
            AI Credit Risk & Prediction Analysis (Random Forest Model)
          </h3>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))", gap: "2rem", marginTop: "1rem" }}>
            
            {/* Classification Prediction */}
            <div>
              <h4 style={{ margin: "0 0 10px 0", fontSize: "1rem", color: "var(--text-bright)" }}>AI Decision Recommendation</h4>
              <div 
                style={{ 
                  display: "inline-block", 
                  padding: "0.5rem 1rem", 
                  borderRadius: "var(--border-radius-sm)", 
                  fontWeight: "bold",
                  fontSize: "1.1rem",
                  background: app.predicted_status === "Approved" ? "rgba(16, 185, 129, 0.15)" : "rgba(239, 68, 68, 0.15)",
                  color: app.predicted_status === "Approved" ? "var(--success)" : "var(--danger)",
                  border: app.predicted_status === "Approved" ? "1px solid var(--success)" : "1px solid var(--danger)",
                  marginBottom: "1rem"
                }}
              >
                {app.predicted_status === "Approved" ? "RECOMMENDED FOR APPROVAL" : "RECOMMENDED FOR REJECTION"}
              </div>
              
              <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
                <div>
                  <div style={{ display: "flex", justifyContent: "space-between", fontSize: "0.85rem", marginBottom: "4px" }}>
                    <span>Approval Confidence:</span>
                    <strong>{app.predicted_prob_approved}%</strong>
                  </div>
                  <div style={{ background: "rgba(255,255,255,0.05)", height: "8px", borderRadius: "4px", overflow: "hidden" }}>
                    <div style={{ background: "var(--success)", height: "100%", width: `${app.predicted_prob_approved}%` }}></div>
                  </div>
                </div>
                <div>
                  <div style={{ display: "flex", justifyContent: "space-between", fontSize: "0.85rem", marginBottom: "4px" }}>
                    <span>Risk/Rejection Probability:</span>
                    <strong>{app.predicted_prob_rejected}%</strong>
                  </div>
                  <div style={{ background: "rgba(255,255,255,0.05)", height: "8px", borderRadius: "4px", overflow: "hidden" }}>
                    <div style={{ background: "var(--danger)", height: "100%", width: `${app.predicted_prob_rejected}%` }}></div>
                  </div>
                </div>
              </div>
            </div>

            {/* Regression Prediction */}
            <div>
              <h4 style={{ margin: "0 0 10px 0", fontSize: "1rem", color: "var(--text-bright)" }}>AI Approved Amount Limit</h4>
              <div style={{ fontSize: "1.8rem", fontWeight: "800", color: "var(--text-bright)", margin: "5px 0" }}>
                {formatCurrency(app.predicted_max_amount)}
              </div>
              <p style={{ fontSize: "0.82rem", color: "var(--text-muted)", margin: "0 0 10px 0", lineHeight: "1.4" }}>
                This represents the maximum loan principal this applicant is eligible for based on their income, assets, and credit profile history.
              </p>
              <div style={{ fontSize: "0.85rem", color: "var(--text-muted)" }}>
                Requested Amount: <strong style={{ color: "var(--text-bright)" }}>{formatCurrency(app.requested_amount)}</strong>
                {parseFloat(app.requested_amount) <= parseFloat(app.predicted_max_amount) ? (
                  <span style={{ color: "var(--success)", display: "block", marginTop: "4px", fontWeight: "600" }}>
                    ✓ Requested amount is within the AI limit.
                  </span>
                ) : (
                  <span style={{ color: "var(--danger)", display: "block", marginTop: "4px", fontWeight: "600" }}>
                    ⚠ Requested amount exceeds AI limit by {formatCurrency(parseFloat(app.requested_amount) - parseFloat(app.predicted_max_amount))}.
                  </span>
                )}
              </div>
            </div>
            
            {/* Risk factors list */}
            <div style={{ gridColumn: "1 / -1", borderTop: "1px solid var(--border-color)", paddingTop: "1rem" }}>
              <h4 style={{ margin: "0 0 8px 0", fontSize: "0.95rem", color: "var(--text-bright)" }}>Key Risk & Weakness Factors:</h4>
              <ul style={{ margin: 0, paddingLeft: "1.2rem", fontSize: "0.88rem", color: "var(--text-muted)" }}>
                {app.weak_factors ? app.weak_factors.split(";").map((factor, i) => (
                  <li key={i} style={{ marginBottom: "4px", color: factor.trim().startsWith("None") ? "var(--success)" : "var(--danger)" }}>
                    {factor.trim()}
                  </li>
                )) : (
                  <li>No analysis generated. Try re-training the model.</li>
                )}
              </ul>
            </div>

          </div>
        </div>
      )}

      {/* ADMIN FINAL APPROVAL WORKFLOW SECTION */}
      {user?.role === "admin" && (
        <div className="card" style={{ marginBottom: "2rem", border: "1px solid var(--primary-color)", background: "rgba(59, 130, 246, 0.02)" }}>
          <h3 className="detail-section-title" style={{ color: "var(--text-inverse)", borderBottom: "1px solid var(--primary-color)" }}>
            Credit Approval Workflow Decision
          </h3>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 2fr", gap: "2rem", marginTop: "1rem" }}>
            <div className="form-group">
              <label>Set Process State Status</label>
              <select 
                className="form-control" 
                value={statusVal} 
                onChange={(e) => setStatusVal(e.target.value)}
              >
                <option value="Documents Under Review">Documents Under Review</option>
                <option value="Asset Verification">Asset Verification</option>
                <option value="Under Review">Under Review</option>
                <option value="Approved">Approved</option>
                <option value="Rejected">Rejected</option>
              </select>
            </div>

            <div>
              <div className="form-group">
                <label>Admin Remarks / Comments (User Facing & logged into Audit Trail)</label>
                <textarea
                  className="form-control"
                  rows="3"
                  placeholder="State the reasons for approval, rejection or required improvements..."
                  value={statusRemark}
                  onChange={(e) => setStatusRemark(e.target.value)}
                ></textarea>
              </div>
              <button
                type="button"
                className="btn btn-primary"
                style={{ width: "100%", marginTop: "10px" }}
                disabled={submittingAction}
                onClick={handleUpdateStatus}
              >
                {submittingAction ? "Processing outcome state..." : "Execute Status Change & Remark Notification"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ADMIN REMARKS LOG */}
      <div className="card">
        <h3 className="card-title">Historical Admin Comments Log</h3>
        {app.remarks.length === 0 ? (
          <p style={{ color: "var(--text-muted)" }}>No comments logged yet.</p>
        ) : (
          <div style={{ display: "flex", flexDirection: "column", gap: "0.75rem", marginTop: "1rem" }}>
            {app.remarks.map((rem) => {
              const date = new Date(rem.created_at);
              return (
                <div key={rem.id} style={{ padding: "10px 14px", border: "1px solid var(--border-color)", borderRadius: "var(--border-radius-sm)", background: "rgba(255,255,255,0.01)" }}>
                  <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "4px", fontSize: "0.8rem", color: "var(--text-muted)" }}>
                    <strong>{rem.admin_name || "Admin"}</strong>
                    <span>
                      {date.toLocaleDateString("en-IN", {
                        day: "2-digit",
                        month: "short",
                        year: "numeric",
                        hour: "2-digit",
                        minute: "2-digit"
                      })}
                    </span>
                  </div>
                  <p style={{ margin: 0, fontSize: "0.95rem" }}>{rem.remark}</p>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* TIMELINE COMPONENT */}
      <Timeline timelineData={app.timeline} currentStatus={app.status} />
    </div>
  );
};
