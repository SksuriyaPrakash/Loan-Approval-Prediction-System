import React, { useState } from "react";
import { useAuth } from "../context/AuthContext";

export const ChangePassword = () => {
  const { token } = useAuth();
  const [formData, setFormData] = useState({
    currentPassword: "",
    newPassword: "",
    confirmPassword: "",
  });
  const [loading, setLoading] = useState(false);
  const [successMsg, setSuccessMsg] = useState("");
  const [errorMsg, setErrorMsg] = useState("");

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSuccessMsg("");
    setErrorMsg("");

    if (!formData.currentPassword || !formData.newPassword || !formData.confirmPassword) {
      setErrorMsg("All fields are mandatory.");
      return;
    }

    if (formData.newPassword !== formData.confirmPassword) {
      setErrorMsg("New password and confirm password do not match.");
      return;
    }

    if (formData.newPassword.length < 6) {
      setErrorMsg("New password must be at least 6 characters long.");
      return;
    }

    try {
      setLoading(true);
      const response = await fetch("http://localhost:8000/api/auth/change-password", {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          current_password: formData.currentPassword,
          new_password: formData.newPassword,
        }),
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.detail || "Failed to change password.");
      }

      setSuccessMsg("Password changed successfully!");
      setFormData({
        currentPassword: "",
        newPassword: "",
        confirmPassword: "",
      });
    } catch (err) {
      setErrorMsg(err.message || "An error occurred while changing password.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="content-wrapper" style={{ backgroundColor: "#f8fafc", minHeight: "100%", padding: "2rem", display: "flex", flexDirection: "column", alignItems: "center" }}>
      <div style={{ marginBottom: "2rem", textAlign: "center" }}>
        <h1 className="page-title" style={{ fontSize: "1.8rem", color: "#1e293b", fontWeight: "700" }}>Change Password</h1>
        <p style={{ color: "#64748b", margin: "4px 0 0 0" }}>Ensure your account security by updating your password regularly</p>
      </div>

      {successMsg && <div className="alert alert-success" style={{ width: "100%", maxWidth: "600px", marginBottom: "1.5rem" }}>{successMsg}</div>}
      {errorMsg && <div className="alert alert-danger" style={{ width: "100%", maxWidth: "600px", marginBottom: "1.5rem" }}>{errorMsg}</div>}

      <div className="card" style={{ width: "100%", maxWidth: "600px", padding: "2rem", borderRadius: "12px", border: "1px solid #e2e8f0", boxShadow: "0 4px 6px -1px rgba(0, 0, 0, 0.05)" }}>
        <form onSubmit={handleSubmit}>
          
          <div className="form-group" style={{ marginBottom: "1.5rem" }}>
            <label style={{ display: "block", fontSize: "0.9rem", fontWeight: "600", color: "#475569", marginBottom: "0.5rem" }}>Current Password</label>
            <input
              type="password"
              name="currentPassword"
              className="form-control"
              value={formData.currentPassword}
              onChange={handleChange}
              placeholder="••••••••"
              required
            />
          </div>

          <div className="form-group" style={{ marginBottom: "1.5rem" }}>
            <label style={{ display: "block", fontSize: "0.9rem", fontWeight: "600", color: "#475569", marginBottom: "0.5rem" }}>New Password</label>
            <input
              type="password"
              name="newPassword"
              className="form-control"
              value={formData.newPassword}
              onChange={handleChange}
              placeholder="••••••••"
              required
            />
          </div>

          <div className="form-group" style={{ marginBottom: "2rem" }}>
            <label style={{ display: "block", fontSize: "0.9rem", fontWeight: "600", color: "#475569", marginBottom: "0.5rem" }}>Confirm New Password</label>
            <input
              type="password"
              name="confirmPassword"
              className="form-control"
              value={formData.confirmPassword}
              onChange={handleChange}
              placeholder="••••••••"
              required
            />
          </div>

          <button
            type="submit"
            className="btn btn-primary"
            disabled={loading}
            style={{ width: "100%", backgroundColor: "#0b57d0", color: "#ffffff", borderRadius: "6px", fontWeight: "600", padding: "0.85rem" }}
          >
            {loading ? "Changing Password..." : "Change Password"}
          </button>

        </form>
      </div>
    </div>
  );
};
