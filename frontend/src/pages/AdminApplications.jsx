import React, { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export const AdminApplications = () => {
  const { token, logout } = useAuth();
  const navigate = useNavigate();

  // Query Params States
  const [statusFilter, setStatusFilter] = useState("All");
  const [searchTerm, setSearchTerm] = useState("");
  const [page, setPage] = useState(1);
  const [pageSize] = useState(10);

  // Response States
  const [items, setItems] = useState([]);
  const [metadata, setMetadata] = useState({ total_count: 0, page: 1, page_size: 10, total_pages: 1 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchApplications = async () => {
    try {
      setLoading(true);
      let queryUrl = `http://localhost:8000/api/admin/applications?page=${page}&page_size=${pageSize}`;
      
      if (statusFilter && statusFilter !== "All") {
        queryUrl += `&status=${statusFilter}`;
      }
      
      if (searchTerm) {
        queryUrl += `&search=${encodeURIComponent(searchTerm)}`;
      }

      const res = await fetch(queryUrl, {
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
        setItems(data.items || []);
        setMetadata(data.metadata || { total_count: 0, page: 1, page_size: 10, total_pages: 1 });
      } else {
        setError("Failed to fetch application records.");
      }
    } catch (err) {
      console.error(err);
      setError("Network error connecting to administration service.");
    } finally {
      setLoading(false);
    }
  };

  // Fetch when page, search, or status filter changes
  useEffect(() => {
    fetchApplications();
  }, [page, statusFilter]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    setPage(1); // Reset page on new search
    fetchApplications();
  };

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

  return (
    <div className="content-wrapper">
      <div style={{ marginBottom: "2rem" }}>
        <h1 className="page-title" style={{ fontSize: "2rem", marginBottom: "5px" }}>Applications Management Queue</h1>
        <p style={{ color: "var(--text-muted)", margin: 0 }}>Review, verify details, audit collateral, and process loan outcomes</p>
      </div>

      {error && <div className="alert alert-danger">{error}</div>}

      {/* Filter and Search Bar */}
      <div className="card" style={{ padding: "1.5rem", marginBottom: "1.5rem" }}>
        <form onSubmit={handleSearchSubmit} className="filters-bar">
          <div className="flex-grow" style={{ position: "relative" }}>
            <input
              type="text"
              placeholder="Search applicants by name..."
              className="form-control"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              style={{ paddingRight: "40px" }}
            />
            <button 
              type="submit" 
              style={{ position: "absolute", right: "12px", top: "50%", transform: "translateY(-50%)", background: "none", border: "none", color: "var(--text-muted)", cursor: "pointer" }}
            >
              <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="11" cy="11" r="8"></circle>
                <line x1="21" y1="21" x2="16.65" y2="16.65"></line>
              </svg>
            </button>
          </div>

          <div style={{ minWidth: "200px" }}>
            <select 
              className="form-control" 
              value={statusFilter} 
              onChange={(e) => {
                setStatusFilter(e.target.value);
                setPage(1);
              }}
            >
              <option value="All">All Statuses</option>
              <option value="Submitted">Submitted</option>
              <option value="Documents Under Review">Documents Under Review</option>
              <option value="Asset Verification">Asset Verification</option>
              <option value="Under Review">Under Review</option>
              <option value="Approved">Approved</option>
              <option value="Rejected">Rejected</option>
            </select>
          </div>
        </form>
      </div>

      {/* Data Table Card */}
      <div className="card">
        {loading ? (
          <div style={{ textAlign: "center", padding: "3rem" }}>
            <p>Loading application queue...</p>
          </div>
        ) : items.length === 0 ? (
          <div style={{ textAlign: "center", padding: "3rem 1.5rem" }}>
            <svg xmlns="http://www.w3.org/2000/svg" width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1" strokeLinecap="round" strokeLinejoin="round" style={{ color: "var(--text-muted)", marginBottom: "1rem" }}>
              <circle cx="12" cy="12" r="10"></circle>
              <line x1="8" y1="12" x2="16" y2="12"></line>
            </svg>
            <p style={{ fontSize: "1.1rem", color: "var(--text-muted)", margin: 0 }}>No matching loan applications found.</p>
          </div>
        ) : (
          <div className="table-container">
            <table className="data-table">
              <thead>
                <tr>
                  <th>App ID</th>
                  <th>Applicant Name</th>
                  <th>Loan Type</th>
                  <th>Requested Amount</th>
                  <th>Tenure</th>
                  <th>Status</th>
                  <th>Submitted Date</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {items.map((app) => (
                  <tr key={app.id}>
                    <td>#{app.id}</td>
                    <td><strong>{app.full_name}</strong></td>
                    <td>{app.loan_type}</td>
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
                        to={`/admin/applications/${app.id}`} 
                        className="btn btn-primary" 
                        style={{ padding: "0.4rem 0.8rem", fontSize: "0.85rem", textDecoration: "none" }}
                      >
                        Open Details
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>

            {/* Pagination Controls */}
            {metadata.total_pages > 1 && (
              <div className="pagination">
                <button
                  type="button"
                  className="btn btn-secondary"
                  style={{ padding: "0.4rem 0.8rem" }}
                  disabled={page === 1}
                  onClick={() => setPage((prev) => Math.max(prev - 1, 1))}
                >
                  Previous
                </button>
                <span className="pagination-info">
                  Page <strong>{metadata.page}</strong> of <strong>{metadata.total_pages}</strong> (Total: {metadata.total_count})
                </span>
                <button
                  type="button"
                  className="btn btn-secondary"
                  style={{ padding: "0.4rem 0.8rem" }}
                  disabled={page === metadata.total_pages}
                  onClick={() => setPage((prev) => Math.min(prev + 1, metadata.total_pages))}
                >
                  Next
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
