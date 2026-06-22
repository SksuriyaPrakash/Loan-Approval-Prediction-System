import React from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export const Navbar = () => {
  const { isAuthenticated, user } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const handleNavClick = (sectionId) => {
    if (location.pathname === "/") {
      const element = document.getElementById(sectionId);
      if (element) {
        element.scrollIntoView({ behavior: "smooth" });
      }
    } else {
      navigate(`/#${sectionId}`);
    }
  };

  return (
    <header style={{
      position: "sticky",
      top: 0,
      backgroundColor: "rgba(8, 12, 20, 0.95)",
      backdropFilter: "blur(12px)",
      borderBottom: "1px solid var(--border-color)",
      zIndex: 1000,
      padding: "1.2rem 2.5rem",
      display: "flex",
      justifyContent: "space-between",
      alignItems: "center"
    }}>
      <div 
        style={{ display: "flex", alignItems: "center", gap: "10px", fontSize: "1.4rem", fontFamily: "var(--font-heading)", fontWeight: "700", color: "#fff", cursor: "pointer" }} 
        onClick={() => {
          if (location.pathname === "/") {
            window.scrollTo({ top: 0, behavior: "smooth" });
          } else {
            navigate("/");
          }
        }}
      >
        <svg xmlns="http://www.w3.org/2000/svg" width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="var(--primary-color)" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
          <line x1="12" y1="1" x2="12" y2="23"></line>
          <path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"></path>
        </svg>
        <span>Apex Credit</span>
      </div>

      <nav style={{ display: "flex", gap: "2rem", alignItems: "center" }}>
        <button onClick={() => handleNavClick("home")} style={{ background: "none", border: "none", color: "var(--text-muted)", cursor: "pointer", fontSize: "1rem", fontWeight: "600", transition: "color 0.2s" }} onMouseEnter={(e) => e.target.style.color = "#fff"} onMouseLeave={(e) => e.target.style.color = "var(--text-muted)"}>Home</button>
        <button onClick={() => handleNavClick("about")} style={{ background: "none", border: "none", color: "var(--text-muted)", cursor: "pointer", fontSize: "1rem", fontWeight: "600", transition: "color 0.2s" }} onMouseEnter={(e) => e.target.style.color = "#fff"} onMouseLeave={(e) => e.target.style.color = "var(--text-muted)"}>About Us</button>
        <button onClick={() => handleNavClick("services")} style={{ background: "none", border: "none", color: "var(--text-muted)", cursor: "pointer", fontSize: "1rem", fontWeight: "600", transition: "color 0.2s" }} onMouseEnter={(e) => e.target.style.color = "#fff"} onMouseLeave={(e) => e.target.style.color = "var(--text-muted)"}>Loan Services</button>
        <button onClick={() => handleNavClick("contact")} style={{ background: "none", border: "none", color: "var(--text-muted)", cursor: "pointer", fontSize: "1rem", fontWeight: "600", transition: "color 0.2s" }} onMouseEnter={(e) => e.target.style.color = "#fff"} onMouseLeave={(e) => e.target.style.color = "var(--text-muted)"}>Contact</button>
      </nav>

      <div>
        {isAuthenticated ? (
          <Link to={user?.role === "admin" ? "/admin" : "/dashboard"} className="btn btn-primary" style={{ textDecoration: "none" }}>
            Go to Dashboard
          </Link>
        ) : (
          <div style={{ display: "flex", gap: "1rem" }}>
            <Link to="/login" className="btn btn-secondary" style={{ textDecoration: "none" }}>Sign In</Link>
            <Link to="/register" className="btn btn-primary" style={{ textDecoration: "none" }}>Get Started</Link>
          </div>
        )}
      </div>
    </header>
  );
};
