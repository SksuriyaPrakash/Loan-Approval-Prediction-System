import React, { useState, useEffect } from "react";
import { useAuth } from "../context/AuthContext";

export const Profile = () => {
  const { user, token, fetchProfile } = useAuth();
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    mobile: "",
  });
  const [loading, setLoading] = useState(false);
  const [successMsg, setSuccessMsg] = useState("");
  const [errorMsg, setErrorMsg] = useState("");

  useEffect(() => {
    if (user) {
      setFormData({
        name: user.name || "",
        email: user.email || "",
        mobile: user.mobile || "",
      });
    }
  }, [user]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSuccessMsg("");
    setErrorMsg("");

    if (!formData.name || !formData.email || !formData.mobile) {
      setErrorMsg("All fields are mandatory.");
      return;
    }

    try {
      setLoading(true);
      const response = await fetch("http://localhost:8000/api/auth/profile", {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(formData),
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.detail || "Failed to update profile.");
      }

      setSuccessMsg("Profile details updated successfully!");
      fetchProfile(); // Sync user data with Context to update Navbar/Sidebar instantly
    } catch (err) {
      setErrorMsg(err.message || "An error occurred while updating profile.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="content-wrapper" style={{ backgroundColor: "#f8fafc", minHeight: "100%", padding: "2rem", display: "flex", flexDirection: "column", alignItems: "center" }}>
      <div style={{ marginBottom: "2rem", textAlign: "center" }}>
        <h1 className="page-title" style={{ fontSize: "1.8rem", color: "#1e293b", fontWeight: "700" }}>Account Profile</h1>
        <p style={{ color: "#64748b", margin: "4px 0 0 0" }}>Update your contact information and profile details</p>
      </div>

      {successMsg && <div className="alert alert-success" style={{ width: "100%", maxWidth: "600px", marginBottom: "1.5rem" }}>{successMsg}</div>}
      {errorMsg && <div className="alert alert-danger" style={{ width: "100%", maxWidth: "600px", marginBottom: "1.5rem" }}>{errorMsg}</div>}

      <div className="card" style={{ width: "100%", maxWidth: "600px", padding: "2rem", borderRadius: "12px", border: "1px solid #e2e8f0", boxShadow: "0 4px 6px -1px rgba(0, 0, 0, 0.05)" }}>
        <form onSubmit={handleSubmit}>
          
          <div className="form-group" style={{ marginBottom: "1.5rem" }}>
            <label style={{ display: "block", fontSize: "0.9rem", fontWeight: "600", color: "#475569", marginBottom: "0.5rem" }}>Full Name</label>
            <input
              type="text"
              name="name"
              className="form-control"
              value={formData.name}
              onChange={handleChange}
              placeholder="e.g. John Doe"
              required
            />
          </div>

          <div className="form-group" style={{ marginBottom: "1.5rem" }}>
            <label style={{ display: "block", fontSize: "0.9rem", fontWeight: "600", color: "#475569", marginBottom: "0.5rem" }}>Email Address</label>
            <input
              type="email"
              name="email"
              className="form-control"
              value={formData.email}
              onChange={handleChange}
              placeholder="e.g. john.doe@email.com"
              required
            />
          </div>

          <div className="form-group" style={{ marginBottom: "2rem" }}>
            <label style={{ display: "block", fontSize: "0.9rem", fontWeight: "600", color: "#475569", marginBottom: "0.5rem" }}>Mobile Number</label>
            <input
              type="tel"
              name="mobile"
              className="form-control"
              value={formData.mobile}
              onChange={handleChange}
              placeholder="e.g. 9876543210"
              required
            />
          </div>

          <button
            type="submit"
            className="btn btn-primary"
            disabled={loading}
            style={{ width: "100%", backgroundColor: "#0b57d0", color: "#ffffff", borderRadius: "6px", fontWeight: "600", padding: "0.85rem" }}
          >
            {loading ? "Saving Changes..." : "Save Changes"}
          </button>

        </form>
      </div>
    </div>
  );
};
