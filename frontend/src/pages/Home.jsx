import React, { useState, useEffect } from "react";
import { Link, useLocation } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { Navbar } from "../components/Navbar";

export const Home = () => {
  const { isAuthenticated, user } = useAuth();
  const location = useLocation();

  // Contact Form States
  const [contactForm, setContactForm] = useState({ name: "", email: "", message: "" });
  const [submitted, setSubmitted] = useState(false);

  // Hero Section Image Slider States
  const [currentSlide, setCurrentSlide] = useState(0);
  
  const slides = [
    {
      url: "https://images.unsplash.com/photo-1559526324-4b87b5e36e44?auto=format&fit=crop&w=800&q=80",
      title: "Digital Loan Approvals",
      caption: "Experience 100% paperless loan requests with decisions in as fast as 24 hours.",
      badge: "Fast & Convenient"
    },
    {
      url: "https://images.unsplash.com/photo-1560518883-ce09059eeffa?auto=format&fit=crop&w=800&q=80",
      title: "Home Finance Solutions",
      caption: "Low interest home loans with tenures up to 30 years and flexible EMIs.",
      badge: "Real Estate"
    },
    {
      url: "https://images.unsplash.com/photo-1601597111158-2fceff292cdc?auto=format&fit=crop&w=800&q=80",
      title: "Secured Collateral Vaults",
      caption: "Instant credit against gold assets (22K/24K) and verified land properties.",
      badge: "Safe & Vaulted"
    }
  ];

  // Auto play slides
  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentSlide((prev) => (prev + 1) % slides.length);
    }, 5000);
    return () => clearInterval(timer);
  }, []);

  // Intersection Observer for scroll animations
  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("active");
          }
        });
      },
      { threshold: 0.1 }
    );

    const elements = document.querySelectorAll(".reveal");
    elements.forEach((el) => observer.observe(el));

    return () => observer.disconnect();
  }, []);

  // Handle anchor scroll on mount if URL has a hash
  useEffect(() => {
    if (location.hash) {
      const id = location.hash.replace("#", "");
      const element = document.getElementById(id);
      if (element) {
        setTimeout(() => {
          element.scrollIntoView({ behavior: "smooth" });
        }, 100);
      }
    }
  }, [location]);

  const handleContactSubmit = (e) => {
    e.preventDefault();
    if (!contactForm.name || !contactForm.email || !contactForm.message) {
      alert("Please fill in all contact fields.");
      return;
    }
    setSubmitted(true);
    setContactForm({ name: "", email: "", message: "" });
    setTimeout(() => {
      setSubmitted(false);
    }, 4000);
  };

  const handleContactChange = (e) => {
    const { name, value } = e.target;
    setContactForm((prev) => ({ ...prev, [name]: value }));
  };

  const scrollToSection = (id) => {
    const element = document.getElementById(id);
    if (element) {
      element.scrollIntoView({ behavior: "smooth" });
    }
  };

  return (
    <div style={{ backgroundColor: "#080c14", color: "var(--text-main)", minHeight: "100vh" }}>
      {/* SHARED LANDING NAVBAR */}
      <Navbar />

      {/* HERO SECTION WITH SLIDESHOW */}
      <section id="home" style={{
        padding: "6rem 2.5rem 5rem 2.5rem",
        background: "radial-gradient(circle at 80% 20%, rgba(59, 130, 246, 0.12), transparent 55%), radial-gradient(circle at 10% 80%, rgba(99, 102, 241, 0.08), transparent 50%)",
      }}>
        <div style={{ maxWidth: "1250px", margin: "0 auto", display: "grid", gridTemplateColumns: "1.1fr 0.9fr", gap: "4rem", alignItems: "center" }}>
          
          {/* Left Text details */}
          <div>
            <span style={{ 
              backgroundColor: "rgba(59, 130, 246, 0.1)", 
              color: "var(--primary-color)", 
              padding: "0.5rem 1.2rem", 
              borderRadius: "50px", 
              fontSize: "0.85rem", 
              fontWeight: "600", 
              letterSpacing: "1px", 
              textTransform: "uppercase",
              border: "1px solid rgba(59, 130, 246, 0.2)",
              display: "inline-block",
              marginBottom: "1.5rem"
            }}>
              ✨ Digital Credit Management System
            </span>
            <h1 style={{
              fontFamily: "var(--font-heading)",
              fontSize: "3.5rem",
              fontWeight: "800",
              lineHeight: "1.15",
              color: "#fff",
              marginBottom: "1.5rem",
              letterSpacing: "-1.5px"
            }}>
              Empowering Your Financial Growth With <span style={{ background: "linear-gradient(90deg, #3b82f6, #06b6d4, #10b981)", WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent" }}>Instant Approvals</span>
            </h1>
            <p style={{ fontSize: "1.15rem", color: "var(--text-muted)", marginBottom: "2.5rem", lineHeight: "1.6" }}>
              Submit loan applications, verify secure document credentials, and track collateral valuation reviews. Enjoy transparent, paperless processing for Personal, Home, Gold, Education, and Business loans.
            </p>
            
            <div style={{ display: "flex", gap: "1.5rem" }}>
              {isAuthenticated ? (
                <Link to={user?.role === "admin" ? "/admin" : "/dashboard"} className="btn btn-primary" style={{ padding: "1rem 2.2rem", fontSize: "1.05rem", textDecoration: "none" }}>
                  Go to Dashboard
                </Link>
              ) : (
                <Link to="/register" className="btn btn-primary" style={{ padding: "1rem 2.2rem", fontSize: "1.05rem", textDecoration: "none" }}>
                  Apply For Loan Now
                </Link>
              )}
              <button onClick={() => scrollToSection("services")} className="btn btn-secondary" style={{ padding: "1rem 2.2rem", fontSize: "1.05rem" }}>
                Explore Services
              </button>
            </div>

            {/* Quick Metrics */}
            <div style={{ display: "flex", gap: "3rem", marginTop: "3.5rem", borderTop: "1px solid var(--border-color)", paddingTop: "2rem" }}>
              <div>
                <h4 style={{ fontSize: "2.2rem", fontWeight: "800", color: "#fff", margin: 0, fontFamily: "var(--font-heading)" }}>8.45%</h4>
                <span style={{ fontSize: "0.85rem", color: "var(--text-muted)", fontWeight: "500" }}>Interest Rates From</span>
              </div>
              <div>
                <h4 style={{ fontSize: "2.2rem", fontWeight: "800", color: "#fff", margin: 0, fontFamily: "var(--font-heading)" }}>24 Hrs</h4>
                <span style={{ fontSize: "0.85rem", color: "var(--text-muted)", fontWeight: "500" }}>Avg. Decision Time</span>
              </div>
              <div>
                <h4 style={{ fontSize: "2.2rem", fontWeight: "800", color: "#fff", margin: 0, fontFamily: "var(--font-heading)" }}>100%</h4>
                <span style={{ fontSize: "0.85rem", color: "var(--text-muted)", fontWeight: "500" }}>Secure Vault Storage</span>
              </div>
            </div>
          </div>

          {/* Right slideshow widget */}
          <div style={{ position: "relative" }}>
            <div style={{
              width: "100%",
              height: "440px",
              borderRadius: "var(--border-radius-lg)",
              overflow: "hidden",
              border: "1px solid var(--border-color)",
              boxShadow: "0 20px 40px rgba(0,0,0,0.4)",
              position: "relative"
            }}>
              {slides.map((slide, idx) => (
                <div 
                  key={idx} 
                  style={{
                    position: "absolute",
                    top: 0,
                    left: 0,
                    width: "100%",
                    height: "100%",
                    opacity: currentSlide === idx ? 1 : 0,
                    transition: "opacity 0.8s ease-in-out",
                    zIndex: currentSlide === idx ? 1 : 0
                  }}
                >
                  <img 
                    src={slide.url} 
                    alt={slide.title} 
                    style={{
                      width: "100%",
                      height: "100%",
                      objectFit: "cover",
                      filter: "brightness(0.55)"
                    }}
                  />
                  {/* Slider Texts Overlay */}
                  <div style={{
                    position: "absolute",
                    bottom: 0,
                    left: 0,
                    right: 0,
                    padding: "2.5rem",
                    background: "linear-gradient(to top, rgba(8,12,20,0.9) 0%, rgba(8,12,20,0.4) 60%, transparent 100%)",
                    color: "#fff"
                  }}>
                    <span style={{
                      backgroundColor: "var(--primary-color)",
                      color: "#fff",
                      fontSize: "0.75rem",
                      fontWeight: "700",
                      padding: "0.25rem 0.75rem",
                      borderRadius: "50px",
                      textTransform: "uppercase",
                      letterSpacing: "0.5px",
                      display: "inline-block",
                      marginBottom: "0.75rem"
                    }}>{slide.badge}</span>
                    <h3 style={{ fontSize: "1.8rem", fontWeight: "700", margin: "0 0 8px 0", fontFamily: "var(--font-heading)" }}>{slide.title}</h3>
                    <p style={{ fontSize: "0.95rem", color: "var(--text-muted)", margin: 0, lineHeight: "1.4" }}>{slide.caption}</p>
                  </div>
                </div>
              ))}

              {/* Slider Indicator Dots */}
              <div style={{
                position: "absolute",
                top: "20px",
                right: "20px",
                zIndex: 10,
                display: "flex",
                gap: "8px"
              }}>
                {slides.map((_, idx) => (
                  <button
                    key={idx}
                    onClick={() => setCurrentSlide(idx)}
                    style={{
                      width: "10px",
                      height: "10px",
                      borderRadius: "50%",
                      backgroundColor: currentSlide === idx ? "var(--primary-color)" : "rgba(255,255,255,0.3)",
                      border: "none",
                      cursor: "pointer",
                      padding: 0,
                      transition: "background-color 0.2s"
                    }}
                  />
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ABOUT US SECTION */}
      <section id="about" style={{
        padding: "6rem 2.5rem",
        borderTop: "1px solid var(--border-color)",
        backgroundColor: "rgba(21, 30, 47, 0.2)"
      }}>
        <div style={{ maxWidth: "1200px", margin: "0 auto" }}>
          <div style={{ textAlign: "center", marginBottom: "4.5rem" }}>
            <span style={{ color: "var(--primary-color)", fontWeight: "600", fontSize: "0.9rem", textTransform: "uppercase", letterSpacing: "1px" }}>Who We Are</span>
            <h2 style={{ fontFamily: "var(--font-heading)", fontSize: "2.5rem", fontWeight: "700", color: "#fff", marginTop: "5px" }}>About Apex Credit Systems</h2>
            <p style={{ color: "var(--text-muted)", maxWidth: "650px", margin: "10px auto 0 auto", fontSize: "1.05rem" }}>
              We merge digital validation techniques with responsible financial values to deliver smooth retail credit decisions.
            </p>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))", gap: "2.5rem" }}>
            <div className="card reveal" style={{ padding: "2.5rem", background: "rgba(21, 30, 47, 0.5)", border: "1px solid rgba(255,255,255,0.03)", transitionDelay: "0.1s" }}>
              <div style={{ color: "var(--primary-color)", marginBottom: "1.5rem" }}>
                <svg xmlns="http://www.w3.org/2000/svg" width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <polyline points="22 12 18 12 15 21 9 3 6 12 2 12"></polyline>
                </svg>
              </div>
              <h3 style={{ color: "#fff", fontSize: "1.4rem", margin: "0 0 12px 0", fontFamily: "var(--font-heading)" }}>Responsible Borrowing (90-Day Lock)</h3>
              <p style={{ color: "var(--text-muted)", margin: 0, fontSize: "0.95rem", lineHeight: "1.6" }}>
                To support financial well-being and protect borrowers from excessive debts, our system limits submissions to once every 90 days. We compute eligibility dates dynamically.
              </p>
            </div>

            <div className="card reveal" style={{ padding: "2.5rem", background: "rgba(21, 30, 47, 0.5)", border: "1px solid rgba(255,255,255,0.03)", transitionDelay: "0.2s" }}>
              <div style={{ color: "var(--success)", marginBottom: "1.5rem" }}>
                <svg xmlns="http://www.w3.org/2000/svg" width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <rect x="3" y="11" width="18" height="11" rx="2" ry="2"></rect>
                  <path d="M7 11V7a5 5 0 0 1 10 0v4"></path>
                </svg>
              </div>
              <h3 style={{ color: "#fff", fontSize: "1.4rem", margin: "0 0 12px 0", fontFamily: "var(--font-heading)" }}>Collateral Audits</h3>
              <p style={{ color: "var(--text-muted)", margin: 0, fontSize: "0.95rem", lineHeight: "1.6" }}>
                Submit gold items (22K/24K weights) or real estate (Land/House survey values) as collateral. Admins audit files and assets to verify realistic loan-to-value calculations.
              </p>
            </div>

            <div className="card reveal" style={{ padding: "2.5rem", background: "rgba(21, 30, 47, 0.5)", border: "1px solid rgba(255,255,255,0.03)", transitionDelay: "0.3s" }}>
              <div style={{ color: "var(--info)", marginBottom: "1.5rem" }}>
                <svg xmlns="http://www.w3.org/2000/svg" width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <circle cx="12" cy="12" r="10"></circle>
                  <polyline points="12 6 12 12 16 14"></polyline>
                </svg>
              </div>
              <h3 style={{ color: "#fff", fontSize: "1.4rem", margin: "0 0 12px 0", fontFamily: "var(--font-heading)" }}>Digital Stage Tracker</h3>
              <p style={{ color: "var(--text-muted)", margin: 0, fontSize: "0.95rem", lineHeight: "1.6" }}>
                Stay informed with our stage-based status tracker. Follow progress from document validation and collateral valuations up to final approval and admin feedback logs.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* LOAN SERVICES SECTION */}
      <section id="services" style={{
        padding: "6rem 2.5rem",
        borderTop: "1px solid var(--border-color)"
      }}>
        <div style={{ maxWidth: "1200px", margin: "0 auto" }}>
          <div style={{ textAlign: "center", marginBottom: "4.5rem" }}>
            <span style={{ color: "var(--primary-color)", fontWeight: "600", fontSize: "0.9rem", textTransform: "uppercase", letterSpacing: "1px" }}>Our Products</span>
            <h2 style={{ fontFamily: "var(--font-heading)", fontSize: "2.5rem", fontWeight: "700", color: "#fff", marginTop: "5px" }}>Comprehensive Loan Schemes</h2>
            <p style={{ color: "var(--text-muted)", maxWidth: "650px", margin: "10px auto 0 auto", fontSize: "1.05rem" }}>
              Explore loan schemes customized to match your individual or commercial milestones.
            </p>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: "2rem" }}>
            {[
              { type: "Personal Loan", desc: "For retail purchases, travel, medical needs, or weddings. Minimal files, high processing speed.", icon: "👤", color: "#3b82f6" },
              { type: "Home Loan", desc: "Acquire real estate or build your home with tenures up to 30 years and easy EMIs.", icon: "🏠", color: "#6366f1" },
              { type: "Gold Loan", desc: "Unlock instant liquid cash against gold ornaments. Very low interest rates in secure vaults.", icon: "🏆", color: "#06b6d4" },
              { type: "Education Loan", desc: "Finance university or college expenses globally. Student repayment grace periods included.", icon: "🎓", color: "#10b981" },
              { type: "Business Loan", desc: "Fuel commercial setups, operations capital, or retail expansions seamlessly.", icon: "💼", color: "#f59e0b" },
            ].map((item, idx) => (
              <div className="card reveal" key={item.type} style={{ borderTop: `4px solid ${item.color}`, padding: "2rem", background: "rgba(21, 30, 47, 0.3)", transitionDelay: `${(idx + 1) * 0.1}s` }}>
                <span style={{ fontSize: "2.5rem" }}>{item.icon}</span>
                <h4 style={{ color: "#fff", fontSize: "1.2rem", margin: "15px 0 10px 0", fontFamily: "var(--font-heading)" }}>{item.type}</h4>
                <p style={{ color: "var(--text-muted)", fontSize: "0.9rem", lineHeight: "1.5", margin: 0 }}>{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CONTACT SECTION */}
      <section id="contact" style={{
        padding: "6rem 2.5rem",
        borderTop: "1px solid var(--border-color)",
        backgroundColor: "rgba(21, 30, 47, 0.2)"
      }}>
        <div style={{ maxWidth: "1100px", margin: "0 auto" }}>
          <div style={{ textAlign: "center", marginBottom: "4.5rem" }}>
            <span style={{ color: "var(--primary-color)", fontWeight: "600", fontSize: "0.9rem", textTransform: "uppercase", letterSpacing: "1px" }}>Get In Touch</span>
            <h2 style={{ fontFamily: "var(--font-heading)", fontSize: "2.5rem", fontWeight: "700", color: "#fff", marginTop: "5px" }}>We're Here to Support You</h2>
            <p style={{ color: "var(--text-muted)", maxWidth: "600px", margin: "10px auto 0 auto", fontSize: "1.05rem" }}>
              Our expert loan advisors are available to resolve your questions and walk you through filing requirements.
            </p>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "1fr 1.1fr", gap: "4rem" }}>
            {/* Contact details */}
            <div style={{ display: "flex", flexDirection: "column", gap: "2.5rem" }}>
              <div>
                <h4 style={{ color: "#fff", margin: "0 0 10px 0", fontSize: "1.1rem", fontFamily: "var(--font-heading)" }}>Headquarters Address</h4>
                <p style={{ color: "var(--text-muted)", margin: 0, fontSize: "1rem", lineHeight: "1.5" }}>
                  Apex Credit Corporate Tower,<br />
                  Suite 400, Financial District Road,<br />
                  Chennai, Tamil Nadu - 600001
                </p>
              </div>

              <div>
                <h4 style={{ color: "#fff", margin: "0 0 10px 0", fontSize: "1.1rem", fontFamily: "var(--font-heading)" }}>Customer Support Helpline</h4>
                <p style={{ color: "var(--text-muted)", margin: 0, fontSize: "1rem", lineHeight: "1.5" }}>
                  Toll Free: 1800-420-9900<br />
                  Support Email: <strong style={{ color: "var(--primary-color)" }}>support@apexcredit.com</strong>
                </p>
              </div>

              <div>
                <h4 style={{ color: "#fff", margin: "0 0 10px 0", fontSize: "1.1rem", fontFamily: "var(--font-heading)" }}>Desk Working Hours</h4>
                <p style={{ color: "var(--text-muted)", margin: 0, fontSize: "1rem", lineHeight: "1.5" }}>
                  Monday - Saturday: 09:30 AM to 06:00 PM IST<br />
                  Sunday: Closed (ATM and Online filing active 24/7)
                </p>
              </div>
            </div>

            {/* Quick Email Form */}
            <div className="card reveal" style={{ padding: "2.5rem", background: "rgba(21, 30, 47, 0.4)", transitionDelay: "0.15s" }}>
              <h4 style={{ color: "#fff", margin: "0 0 1.5rem 0", fontSize: "1.2rem", fontFamily: "var(--font-heading)" }}>Send an Enquiry</h4>
              
              {submitted && (
                <div className="alert alert-success" style={{ padding: "0.85rem", marginBottom: "1.5rem" }}>
                  ✓ enquiry message sent! Our retail desk will connect with you soon.
                </div>
              )}

              <form onSubmit={handleContactSubmit}>
                <div className="form-group">
                  <label>Full Name</label>
                  <input
                    type="text"
                    name="name"
                    className="form-control"
                    placeholder="e.g. Suriya Narayanan"
                    value={contactForm.name}
                    onChange={handleContactChange}
                    required
                  />
                </div>

                <div className="form-group">
                  <label>Email Address</label>
                  <input
                    type="email"
                    name="email"
                    className="form-control"
                    placeholder="name@domain.com"
                    value={contactForm.email}
                    onChange={handleContactChange}
                    required
                  />
                </div>

                <div className="form-group">
                  <label>Your Message</label>
                  <textarea
                    name="message"
                    className="form-control"
                    rows="3"
                    placeholder="How can we assist you with credit lines or assets?"
                    value={contactForm.message}
                    onChange={handleContactChange}
                    required
                  ></textarea>
                </div>

                <button type="submit" className="btn btn-primary" style={{ width: "100%", padding: "0.85rem", marginTop: "10px" }}>
                  Send Message
                </button>
              </form>
            </div>
          </div>
        </div>
      </section>

      {/* FOOTER */}
      <footer style={{
        padding: "3rem 2.5rem",
        borderTop: "1px solid var(--border-color)",
        textAlign: "center",
        backgroundColor: "var(--bg-sidebar)",
        color: "var(--text-dark)",
        fontSize: "0.95rem"
      }}>
        <p style={{ margin: 0, color: "var(--text-muted)" }}>© {new Date().getFullYear()} Apex Credit System. All rights reserved.</p>
        <p style={{ margin: "8px 0 0 0", fontSize: "0.8rem", color: "var(--text-dark)" }}>
          Apex Credit is a certified financial retail lending entity. Interest rates and limits depend on verification checks and collateral audits.
        </p>
      </footer>
    </div>
  );
};
