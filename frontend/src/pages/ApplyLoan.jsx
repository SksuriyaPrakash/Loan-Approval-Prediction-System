import React, { useState, useEffect } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export const ApplyLoan = () => {
  const { token } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  // Sync step from search params (e.g. for sidebar upload link)
  useEffect(() => {
    const queryStep = parseInt(searchParams.get("step"));
    if (queryStep >= 1 && queryStep <= 4) {
      setStep(queryStep);
    }
  }, [searchParams]);

  // Form States
  const [formData, setFormData] = useState({
    // Step 1: Personal Details
    fullName: "",
    dob: "",
    gender: "Male",
    mobile: "",
    email: "",
    maritalStatus: "Single",
    panNumber: "",
    aadhaarNumber: "",
    nationality: "Indian",

    // Address
    addressLine1: "",
    addressLine2: "",
    city: "",
    state: "Tamil Nadu",
    pincode: "",
    residenceType: "Owned",

    // Step 2: Employment & Income
    companyName: "",
    jobTitle: "",
    workExperience: "",
    monthlySalary: "",
    education: "Graduate",
    selfEmployed: "No",
    cibilScore: "720",
    noOfDependents: "0",

    // Step 3: Loan & Collateral Details
    loanType: "Personal Loan",
    requestedAmount: "",
    tenureYears: "",
    purpose: "",
    existingLoan: false,
    existingLoanAmount: "0",
    monthlyEmi: "0",

    // Collateral Asset
    assetType: "Gold",
    goldWeight: "",
    goldPurity: "22K",
    estimatedValue: "",
    propertyAddress: "",
    surveyNumber: "",
    areaSqft: "",
    marketRateSqft: "",
    totalPropertyValue: "",
    propertyDescription: "",
    residentialAssetsValue: "0",
    commercialAssetsValue: "0",
    luxuryAssetsValue: "0",
    bankAssetValue: "0",
  });

  // Step 4: Documents Upload Files
  const [files, setFiles] = useState({
    aadhaarCard: null,
    panCard: null,
    salarySlip: null,
    bankStatement: null,
    propertyDoc: null,
  });

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData((prev) => {
      const updated = {
        ...prev,
        [name]: type === "checkbox" ? checked : value,
      };

      // Auto-sync collateral value to breakdown asset value to simplify user input
      if (name === "estimatedValue") {
        const val = value || "0";
        if (updated.assetType === "Gold") {
          updated.luxuryAssetsValue = val;
        } else if (updated.assetType === "House") {
          updated.residentialAssetsValue = val;
        } else if (updated.assetType === "Land") {
          updated.commercialAssetsValue = val;
        }
      }
      return updated;
    });
  };

  const handleFileChange = (e, key) => {
    const selectedFile = e.target.files[0];
    if (selectedFile) {
      const ext = selectedFile.name.split(".").pop().toLowerCase();
      if (ext !== "pdf") {
        alert("Only PDF files are allowed.");
        e.target.value = null;
        return;
      }
      setFiles((prev) => ({
        ...prev,
        [key]: selectedFile,
      }));
    }
  };

  // Auto calculate total property value if land or house is selected
  const handlePropertyCalc = (name, val) => {
    setFormData((prev) => {
      const updated = { ...prev, [name]: val };
      if (updated.assetType === "Land" || updated.assetType === "House") {
        const area = parseFloat(updated.areaSqft) || 0;
        const rate = parseFloat(updated.marketRateSqft) || 0;
        const total = area * rate;
        updated.totalPropertyValue = total.toString();
        updated.estimatedValue = total.toString(); // Default estimated value to property value
      }
      return updated;
    });
  };

  const validateStep = () => {
    setError("");
    if (step === 1) {
      if (
        !formData.fullName ||
        !formData.dob ||
        !formData.mobile ||
        !formData.email ||
        !formData.panNumber ||
        !formData.aadhaarNumber ||
        !formData.addressLine1 ||
        !formData.city ||
        !formData.state ||
        !formData.pincode
      ) {
        setError("Please fill in all mandatory (*) fields.");
        return false;
      }
      if (!/^\d{10,15}$/.test(formData.mobile)) {
        setError("Please enter a valid mobile number.");
        return false;
      }
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) {
        setError("Please enter a valid email address (e.g., name@domain.com).");
        return false;
      }
      if (!/^[A-Za-z]{5}\d{4}[A-Za-z]{1}$/.test(formData.panNumber)) {
        setError("Please enter a valid 10-character PAN number (e.g. ABCDE1234F).");
        return false;
      }
      if (!/^\d{12}$/.test(formData.aadhaarNumber.replace(/\s/g, ""))) {
        setError("Please enter a valid 12-digit Aadhaar number.");
        return false;
      }
    } else if (step === 2) {
      if (
        !formData.companyName ||
        !formData.jobTitle ||
        !formData.workExperience ||
        !formData.monthlySalary ||
        !formData.cibilScore ||
        !formData.noOfDependents
      ) {
        setError("Please fill in all employment and credit profile details.");
        return false;
      }
      const cibil = parseInt(formData.cibilScore);
      if (isNaN(cibil) || cibil < 300 || cibil > 900) {
        setError("CIBIL credit score must be between 300 and 900.");
        return false;
      }
    } else if (step === 3) {
      if (!formData.requestedAmount || !formData.tenureYears || !formData.purpose) {
        setError("Please specify requested amount, tenure, and loan purpose.");
        return false;
      }
      if (formData.existingLoan && (!formData.existingLoanAmount || !formData.monthlyEmi)) {
        setError("Please specify existing loan details.");
        return false;
      }
      if (formData.assetType === "Gold") {
        if (!formData.goldWeight || !formData.estimatedValue) {
          setError("Please fill in weight and estimated value for gold collateral.");
          return false;
        }
      } else {
        if (
          !formData.propertyAddress ||
          !formData.surveyNumber ||
          !formData.areaSqft ||
          !formData.marketRateSqft ||
          !formData.estimatedValue
        ) {
          setError("Please specify property details and market value for real estate collateral.");
          return false;
        }
      }
    }
    return true;
  };

  const nextStep = () => {
    if (validateStep()) {
      setStep((prev) => prev + 1);
      window.scrollTo(0, 0);
    }
  };

  const prevStep = () => {
    setError("");
    setStep((prev) => prev - 1);
    window.scrollTo(0, 0);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (!files.aadhaarCard || !files.panCard || !files.salarySlip || !files.bankStatement) {
      setError("Please upload all mandatory documents (Aadhaar, PAN, Salary Slip, and Bank Statement).");
      return;
    }

    try {
      setLoading(true);

      // Concatenate fields for the backend's single address string
      const fullAddress = `${formData.addressLine1}${formData.addressLine2 ? ", " + formData.addressLine2 : ""}, ${formData.city}, ${formData.state} - ${formData.pincode} (Type: ${formData.residenceType})`;

      const applicationPayload = {
        full_name: formData.fullName,
        dob: formData.dob,
        gender: formData.gender,
        address: fullAddress,
        mobile: formData.mobile,
        email: formData.email,
        loan_type: formData.loanType,
        requested_amount: parseFloat(formData.requestedAmount),
        tenure_years: parseInt(formData.tenureYears),
        purpose: formData.purpose,
        existing_loan: formData.existingLoan,
        existing_loan_amount: parseFloat(formData.existingLoanAmount) || 0.0,
        monthly_emi: parseFloat(formData.monthlyEmi) || 0.0,
        pan_number: formData.panNumber.toUpperCase(),
        cibil_score: parseInt(formData.cibilScore) || 600,
        no_of_dependents: parseInt(formData.noOfDependents) || 0,
        education: formData.education,
        self_employed: formData.selfEmployed,
        employment: {
          company_name: formData.companyName,
          job_title: formData.jobTitle,
          work_experience: formData.workExperience,
          monthly_salary: parseFloat(formData.monthlySalary),
        },
        asset: {
          asset_type: formData.assetType,
          gold_weight: formData.assetType === "Gold" ? parseFloat(formData.goldWeight) : null,
          gold_purity: formData.assetType === "Gold" ? formData.goldPurity : null,
          estimated_value: parseFloat(formData.estimatedValue),
          property_address: formData.assetType !== "Gold" ? formData.propertyAddress : null,
          survey_number: formData.assetType !== "Gold" ? formData.surveyNumber : null,
          area_sqft: formData.assetType !== "Gold" ? parseFloat(formData.areaSqft) : null,
          market_rate_sqft: formData.assetType !== "Gold" ? parseFloat(formData.marketRateSqft) : null,
          total_property_value: formData.assetType !== "Gold" ? parseFloat(formData.totalPropertyValue) : null,
          property_description: formData.assetType !== "Gold" ? formData.propertyDescription : null,
          residential_assets_value: parseFloat(formData.residentialAssetsValue) || 0.0,
          commercial_assets_value: parseFloat(formData.commercialAssetsValue) || 0.0,
          luxury_assets_value: parseFloat(formData.luxuryAssetsValue) || 0.0,
          bank_asset_value: parseFloat(formData.bankAssetValue) || 0.0,
        },
      };

      const appResponse = await fetch("http://localhost:8000/api/applications", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(applicationPayload),
      });

      const appData = await appResponse.json();

      if (!appResponse.ok) {
        throw new Error(appData.detail || "Failed to create loan application.");
      }

      const applicationId = appData.id;

      const uploadList = [
        { file: files.aadhaarCard, label: "Aadhaar Card" },
        { file: files.panCard, label: "PAN Card" },
        { file: files.salarySlip, label: "Salary Slip" },
        { file: files.bankStatement, label: "Bank Statement" },
      ];

      if (files.propertyDoc) {
        uploadList.push({ file: files.propertyDoc, label: "Property Documents" });
      }

      for (const item of uploadList) {
        const fileForm = new FormData();
        fileForm.append("doc_type", item.label);
        fileForm.append("file", item.file);

        const uploadRes = await fetch(`http://localhost:8000/api/applications/${applicationId}/upload-document`, {
          method: "POST",
          headers: {
            Authorization: `Bearer ${token}`,
          },
          body: fileForm,
        });

        if (!uploadRes.ok) {
          const uploadErr = await uploadRes.json();
          throw new Error(`Failed to upload ${item.label}: ${uploadErr.detail || "Error"}`);
        }
      }

      alert("Loan Application and documents submitted successfully!");
      navigate("/dashboard");
    } catch (err) {
      setError(err.message || "An error occurred during submission.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="content-wrapper" style={{ backgroundColor: "#f8fafc", minHeight: "100%", padding: "2rem" }}>
      <div style={{ marginBottom: "2rem" }}>
        <h1 className="page-title" style={{ fontSize: "1.8rem", color: "#1e293b", fontWeight: "700" }}>Loan Application Form</h1>
        <p style={{ color: "#64748b", margin: "4px 0 0 0" }}>Fill in the details below to apply for a loan</p>
      </div>

      {/* Mockup Wizard Progress Steps */}
      <div className="wizard-steps-container" style={{ display: "flex", justifyContent: "space-between", position: "relative", marginBottom: "2.5rem", maxWidth: "900px", margin: "0 auto 3rem auto" }}>
        <div style={{ position: "absolute", top: "18px", left: "10%", right: "10%", height: "2px", backgroundColor: "#e2e8f0", zIndex: 1 }} />
        {[
          { num: 1, label: "Personal Details" },
          { num: 2, label: "Employment & Income" },
          { num: 3, label: "Loan Details" },
          { num: 4, label: "Documents" },
        ].map((item) => {
          const isActive = step === item.num;
          const isCompleted = step > item.num;
          return (
            <div key={item.num} className={`wizard-step-mock`} style={{ display: "flex", flexDirection: "column", alignItems: "center", zIndex: 2, flex: 1 }}>
              <div style={{
                width: "36px",
                height: "36px",
                borderRadius: "50%",
                backgroundColor: isActive ? "#0b57d0" : isCompleted ? "#22c55e" : "#f1f5f9",
                border: `2px solid ${isActive ? "#0b57d0" : isCompleted ? "#22c55e" : "#cbd5e1"}`,
                color: isActive || isCompleted ? "#ffffff" : "#64748b",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontWeight: "600",
                fontSize: "0.95rem",
                marginBottom: "8px",
                boxShadow: isActive ? "0 0 0 4px rgba(11, 87, 208, 0.15)" : "none",
                transition: "all 0.3s"
              }}>
                {isCompleted ? "✓" : item.num}
              </div>
              <span style={{ fontSize: "0.85rem", fontWeight: isActive ? "600" : "500", color: isActive ? "#0b57d0" : "#64748b", textAlign: "center" }}>
                {item.label}
              </span>
            </div>
          );
        })}
      </div>

      {error && <div className="alert alert-danger" style={{ maxWidth: "900px", margin: "0 auto 1.5rem auto" }}>{error}</div>}

      <div className="card" style={{ maxWidth: "950px", margin: "0 auto", padding: "2rem", borderRadius: "12px", border: "1px solid #e2e8f0", boxShadow: "0 4px 6px -1px rgba(0, 0, 0, 0.05)" }}>
        <form onSubmit={(e) => e.preventDefault()}>
          
          {/* STEP 1: PERSONAL DETAILS */}
          {step === 1 && (
            <div>
              {/* Personal Info Sub-section */}
              <div style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "1.5rem", color: "#0b57d0" }}>
                <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"></path>
                  <circle cx="12" cy="7" r="4"></circle>
                </svg>
                <h3 style={{ margin: 0, fontSize: "1.1rem", fontWeight: "600" }}>Personal Information</h3>
              </div>

              <div className="form-grid" style={{ gridTemplateColumns: "repeat(3, 1fr)" }}>
                <div className="form-group">
                  <label>Full Name *</label>
                  <input
                    type="text"
                    name="fullName"
                    className="form-control"
                    value={formData.fullName}
                    onChange={handleChange}
                    placeholder="John Doe"
                    required
                  />
                </div>
                <div className="form-group">
                  <label>Date of Birth *</label>
                  <input
                    type="date"
                    name="dob"
                    className="form-control"
                    value={formData.dob}
                    onChange={handleChange}
                    required
                  />
                </div>
                <div className="form-group">
                  <label>Gender *</label>
                  <select name="gender" className="form-control" value={formData.gender} onChange={handleChange}>
                    <option value="Male">Male</option>
                    <option value="Female">Female</option>
                    <option value="Other">Other</option>
                  </select>
                </div>
              </div>

              <div className="form-grid" style={{ gridTemplateColumns: "repeat(3, 1fr)" }}>
                <div className="form-group">
                  <label>Mobile Number *</label>
                  <input
                    type="tel"
                    name="mobile"
                    className="form-control"
                    placeholder="9876543210"
                    value={formData.mobile}
                    onChange={handleChange}
                    required
                  />
                </div>
                <div className="form-group">
                  <label>Email Address *</label>
                  <input
                    type="email"
                    name="email"
                    className="form-control"
                    placeholder="john.doe@email.com"
                    value={formData.email}
                    onChange={handleChange}
                    autoComplete="email"
                    required
                  />
                </div>
                <div className="form-group">
                  <label>Marital Status *</label>
                  <select name="maritalStatus" className="form-control" value={formData.maritalStatus} onChange={handleChange}>
                    <option value="Single">Single</option>
                    <option value="Married">Married</option>
                    <option value="Divorced">Divorced</option>
                    <option value="Widowed">Widowed</option>
                  </select>
                </div>
              </div>

              <div className="form-grid" style={{ gridTemplateColumns: "repeat(3, 1fr)" }}>
                <div className="form-group">
                  <label>PAN Number *</label>
                  <input
                    type="text"
                    name="panNumber"
                    className="form-control"
                    value={formData.panNumber}
                    onChange={handleChange}
                    placeholder="ABCDE1234F"
                    style={{ textTransform: "uppercase" }}
                    required
                  />
                </div>
                <div className="form-group">
                  <label>Aadhaar Number *</label>
                  <input
                    type="text"
                    name="aadhaarNumber"
                    className="form-control"
                    value={formData.aadhaarNumber}
                    onChange={handleChange}
                    placeholder="1234 5678 9012"
                    required
                  />
                </div>
                <div className="form-group">
                  <label>Nationality *</label>
                  <select name="nationality" className="form-control" value={formData.nationality} onChange={handleChange}>
                    <option value="Indian">Indian</option>
                    <option value="NRI">NRI</option>
                    <option value="Other">Other</option>
                  </select>
                </div>
              </div>

              {/* Address Info Sub-section */}
              <div style={{ display: "flex", alignItems: "center", gap: "8px", marginTop: "2rem", marginBottom: "1.5rem", color: "#0b57d0" }}>
                <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"></path>
                  <circle cx="12" cy="10" r="3"></circle>
                </svg>
                <h3 style={{ margin: 0, fontSize: "1.1rem", fontWeight: "600" }}>Address Information</h3>
              </div>

              <div className="form-grid" style={{ gridTemplateColumns: "2fr 1fr" }}>
                <div className="form-group">
                  <label>Address Line 1 *</label>
                  <input
                    type="text"
                    name="addressLine1"
                    className="form-control"
                    value={formData.addressLine1}
                    onChange={handleChange}
                    placeholder="123, Main Street"
                    autoComplete="address-line1"
                    required
                  />
                </div>
                <div className="form-group">
                  <label>Address Line 2</label>
                  <input
                    type="text"
                    name="addressLine2"
                    className="form-control"
                    value={formData.addressLine2}
                    onChange={handleChange}
                    placeholder="Near City Center"
                    autoComplete="address-line2"
                    required={false}
                  />
                </div>
              </div>

              <div className="form-grid" style={{ gridTemplateColumns: "repeat(3, 1fr)" }}>
                <div className="form-group">
                  <label>City *</label>
                  <input
                    type="text"
                    name="city"
                    className="form-control"
                    value={formData.city}
                    onChange={handleChange}
                    placeholder="Chennai"
                    autoComplete="address-level2"
                    required
                  />
                </div>
                <div className="form-group">
                  <label>State *</label>
                  <select name="state" className="form-control" value={formData.state} onChange={handleChange}>
                    <option value="Tamil Nadu">Tamil Nadu</option>
                    <option value="Karnataka">Karnataka</option>
                    <option value="Maharashtra">Maharashtra</option>
                    <option value="Telangana">Telangana</option>
                    <option value="Andhra Pradesh">Andhra Pradesh</option>
                    <option value="Delhi">Delhi</option>
                    <option value="Kerala">Kerala</option>
                  </select>
                </div>
                <div className="form-group">
                  <label>Pincode *</label>
                  <input
                    type="text"
                    name="pincode"
                    className="form-control"
                    value={formData.pincode}
                    onChange={handleChange}
                    placeholder="600001"
                    autoComplete="postal-code"
                    required
                  />
                </div>
              </div>

              <div className="form-grid" style={{ gridTemplateColumns: "1fr 2fr" }}>
                <div className="form-group">
                  <label>Residence Type *</label>
                  <select name="residenceType" className="form-control" value={formData.residenceType} onChange={handleChange}>
                    <option value="Owned">Owned</option>
                    <option value="Rented">Rented</option>
                    <option value="Leased">Leased</option>
                    <option value="Parental">Parental</option>
                  </select>
                </div>
              </div>
            </div>
          )}

          {/* STEP 2: EMPLOYMENT & INCOME */}
          {step === 2 && (
            <div>
              <div style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "1.5rem", color: "#0b57d0" }}>
                <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                  <rect x="2" y="7" width="20" height="14" rx="2" ry="2"></rect>
                  <path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16"></path>
                </svg>
                <h3 style={{ margin: 0, fontSize: "1.1rem", fontWeight: "600" }}>Employment & Credit Details</h3>
              </div>

              <div className="form-grid">
                <div className="form-group">
                  <label>Education Status</label>
                  <select name="education" className="form-control" value={formData.education} onChange={handleChange}>
                    <option value="Graduate">Graduate</option>
                    <option value="Not Graduate">Not Graduate</option>
                  </select>
                </div>
                <div className="form-group">
                  <label>Self Employed?</label>
                  <select name="selfEmployed" className="form-control" value={formData.selfEmployed} onChange={handleChange}>
                    <option value="Yes">Yes</option>
                    <option value="No">No</option>
                  </select>
                </div>
              </div>

              <div className="form-grid">
                <div className="form-group">
                  <label>CIBIL Credit Score (300 - 900)</label>
                  <input
                    type="number"
                    name="cibilScore"
                    className="form-control"
                    value={formData.cibilScore}
                    onChange={handleChange}
                    min="300"
                    max="900"
                    required
                  />
                </div>
                <div className="form-group">
                  <label>Number of Dependents</label>
                  <input
                    type="number"
                    name="noOfDependents"
                    className="form-control"
                    value={formData.noOfDependents}
                    onChange={handleChange}
                    min="0"
                    required
                  />
                </div>
              </div>

              <div style={{ borderTop: "1px solid #e2e8f0", marginTop: "2rem", paddingTop: "1.5rem" }}>
                <div className="form-group">
                  <label>Company / Employer Name</label>
                  <input
                    type="text"
                    name="companyName"
                    className="form-control"
                    value={formData.companyName}
                    onChange={handleChange}
                    placeholder="e.g. Tata Consultancy Services"
                    required
                  />
                </div>

                <div className="form-group">
                  <label>Job Title / Designation</label>
                  <input
                    type="text"
                    name="jobTitle"
                    className="form-control"
                    value={formData.jobTitle}
                    onChange={handleChange}
                    placeholder="e.g. Senior Software Engineer"
                    required
                  />
                </div>

                <div className="form-grid">
                  <div className="form-group">
                    <label>Work Experience (e.g. '3 Years')</label>
                    <input
                      type="text"
                      name="workExperience"
                      className="form-control"
                      value={formData.workExperience}
                      onChange={handleChange}
                      placeholder="e.g. 4.5 Years"
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label>Monthly Take-home Salary (₹)</label>
                    <input
                      type="number"
                      name="monthlySalary"
                      className="form-control"
                      value={formData.monthlySalary}
                      onChange={handleChange}
                      placeholder="In Rupees"
                      min="1"
                      required
                    />
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* STEP 3: LOAN DETAILS & COLLATERAL */}
          {step === 3 && (
            <div>
              <div style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "1.5rem", color: "#0b57d0" }}>
                <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                  <line x1="12" y1="1" x2="12" y2="23"></line>
                  <path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"></path>
                </svg>
                <h3 style={{ margin: 0, fontSize: "1.1rem", fontWeight: "600" }}>Loan & Collateral Asset Security Details</h3>
              </div>

              <div className="form-grid">
                <div className="form-group">
                  <label>Loan Type</label>
                  <select name="loanType" className="form-control" value={formData.loanType} onChange={handleChange}>
                    <option value="Personal Loan">Personal Loan</option>
                    <option value="Home Loan">Home Loan</option>
                    <option value="Gold Loan">Gold Loan</option>
                    <option value="Education Loan">Education Loan</option>
                    <option value="Business Loan">Business Loan</option>
                  </select>
                </div>
                <div className="form-group">
                  <label>Requested Loan Amount (₹)</label>
                  <input
                    type="number"
                    name="requestedAmount"
                    className="form-control"
                    value={formData.requestedAmount}
                    onChange={handleChange}
                    placeholder="Amount in ₹"
                    min="1"
                    required
                  />
                </div>
              </div>

              <div className="form-group">
                <label>Loan Tenure (Years)</label>
                <input
                  type="number"
                  name="tenureYears"
                  className="form-control"
                  value={formData.tenureYears}
                  onChange={handleChange}
                  placeholder="e.g. 5"
                  min="1"
                  max="30"
                  required
                />
              </div>

              <div className="form-group">
                <label>Purpose of Loan</label>
                <textarea
                  name="purpose"
                  className="form-control"
                  rows="2"
                  value={formData.purpose}
                  onChange={handleChange}
                  placeholder="Provide brief details on what this loan will be used for..."
                  required
                ></textarea>
              </div>

              {/* Existing Loans */}
              <div className="form-group" style={{ margin: "1.5rem 0" }}>
                <label style={{ display: "flex", alignItems: "center", gap: "10px", cursor: "pointer" }}>
                  <input
                    type="checkbox"
                    name="existingLoan"
                    checked={formData.existingLoan}
                    onChange={handleChange}
                    style={{ width: "18px", height: "18px" }}
                  />
                  <span>Do you have any existing loans?</span>
                </label>
              </div>

              {formData.existingLoan && (
                <div className="form-grid">
                  <div className="form-group">
                    <label>Total Outstanding Loan Amount (₹)</label>
                    <input
                      type="number"
                      name="existingLoanAmount"
                      className="form-control"
                      value={formData.existingLoanAmount}
                      onChange={handleChange}
                      placeholder="Outstanding principal"
                    />
                  </div>
                  <div className="form-group">
                    <label>Total Monthly EMI Paid (₹)</label>
                    <input
                      type="number"
                      name="monthlyEmi"
                      className="form-control"
                      value={formData.monthlyEmi}
                      onChange={handleChange}
                      placeholder="Total active EMIs"
                    />
                  </div>
                </div>
              )}

              {/* Collateral Details */}
              <div style={{ borderTop: "1px solid #e2e8f0", marginTop: "2rem", paddingTop: "1.5rem" }}>
                <h4 style={{ fontSize: "1.05rem", fontWeight: "600", marginBottom: "1rem", color: "#1e293b" }}>Collateral Asset Details</h4>
                <div className="form-group">
                  <label>Asset Type Used as Collateral</label>
                  <select
                    name="assetType"
                    className="form-control"
                    value={formData.assetType}
                    onChange={(e) => {
                      const type = e.target.value;
                      setFormData((prev) => ({
                        ...prev,
                        assetType: type,
                        estimatedValue: "",
                        goldWeight: "",
                        goldPurity: "22K",
                        propertyAddress: "",
                        surveyNumber: "",
                        areaSqft: "",
                        marketRateSqft: "",
                        totalPropertyValue: "",
                        propertyDescription: "",
                      }));
                    }}
                  >
                    <option value="Gold">Gold</option>
                    <option value="Land">Land</option>
                    <option value="House">House</option>
                  </select>
                </div>

                {formData.assetType === "Gold" ? (
                  <div className="form-grid">
                    <div className="form-group">
                      <label>Gold Weight (in grams)</label>
                      <input
                        type="number"
                        name="goldWeight"
                        className="form-control"
                        placeholder="50"
                        value={formData.goldWeight}
                        onChange={handleChange}
                        required
                      />
                    </div>
                    <div className="form-group">
                      <label>Gold Purity</label>
                      <select name="goldPurity" className="form-control" value={formData.goldPurity} onChange={handleChange}>
                        <option value="22K">22K</option>
                        <option value="24K">24K</option>
                      </select>
                    </div>
                    <div className="form-group" style={{ gridColumn: "1 / -1" }}>
                      <label>Estimated Market Value of Gold (₹)</label>
                      <input
                        type="number"
                        name="estimatedValue"
                        className="form-control"
                        placeholder="Valuation in ₹"
                        value={formData.estimatedValue}
                        onChange={handleChange}
                        required
                      />
                    </div>
                  </div>
                ) : (
                  <div>
                    <div className="form-group">
                      <label>Property Address</label>
                      <textarea
                        name="propertyAddress"
                        className="form-control"
                        rows="2"
                        value={formData.propertyAddress}
                        onChange={handleChange}
                        placeholder="Full property location address"
                        required
                      ></textarea>
                    </div>

                    <div className="form-grid">
                      <div className="form-group">
                        <label>Survey Number / Khata No.</label>
                        <input
                          type="text"
                          name="surveyNumber"
                          className="form-control"
                          value={formData.surveyNumber}
                          onChange={handleChange}
                          placeholder="Land survey number"
                          required
                        />
                      </div>
                      <div className="form-group">
                        <label>Area in Sq.ft</label>
                        <input
                          type="number"
                          name="areaSqft"
                          className="form-control"
                          value={formData.areaSqft}
                          onChange={(e) => handlePropertyCalc("areaSqft", e.target.value)}
                          placeholder="1200"
                          required
                        />
                      </div>
                    </div>

                    <div className="form-grid">
                      <div className="form-group">
                        <label>Market Rate per Sq.ft (₹)</label>
                        <input
                          type="number"
                          name="marketRateSqft"
                          className="form-control"
                          value={formData.marketRateSqft}
                          onChange={(e) => handlePropertyCalc("marketRateSqft", e.target.value)}
                          placeholder="Rate per Sq.ft"
                          required
                        />
                      </div>
                      <div className="form-group">
                        <label>Calculated Total Property Value (₹)</label>
                        <input
                          type="number"
                          name="totalPropertyValue"
                          className="form-control"
                          value={formData.totalPropertyValue}
                          readOnly
                          style={{ backgroundColor: "#f8fafc", cursor: "not-allowed" }}
                        />
                      </div>
                    </div>

                    <div className="form-group">
                      <label>Estimated Valuation Requested (₹)</label>
                      <input
                        type="number"
                        name="estimatedValue"
                        className="form-control"
                        value={formData.estimatedValue}
                        onChange={handleChange}
                        placeholder="Valuation in ₹"
                        required
                      />
                    </div>

                    <div className="form-group">
                      <label>Property Description / Remarks</label>
                      <textarea
                        name="propertyDescription"
                        className="form-control"
                        rows="2"
                        value={formData.propertyDescription}
                        onChange={handleChange}
                        placeholder="Remarks about collateral..."
                      ></textarea>
                    </div>
                  </div>
                )}

                {/* Net Worth breakdown */}
                <div style={{ marginTop: "2rem", borderTop: "1px dashed #e2e8f0", paddingTop: "1.5rem" }}>
                  <h4 style={{ fontSize: "1rem", color: "#475569", marginBottom: "0.5rem" }}>General Asset Valuation</h4>
                  <p style={{ fontSize: "0.8rem", color: "#64748b", marginBottom: "1rem" }}>Required by Credit Scoring Prediction model</p>
                  <div className="form-grid">
                    <div className="form-group">
                      <label>Residential Assets (₹)</label>
                      <input type="number" name="residentialAssetsValue" className="form-control" value={formData.residentialAssetsValue} onChange={handleChange} />
                    </div>
                    <div className="form-group">
                      <label>Commercial Assets (₹)</label>
                      <input type="number" name="commercialAssetsValue" className="form-control" value={formData.commercialAssetsValue} onChange={handleChange} />
                    </div>
                  </div>
                  <div className="form-grid">
                    <div className="form-group">
                      <label>Luxury Assets (₹) (Gold, Vehicles)</label>
                      <input type="number" name="luxuryAssetsValue" className="form-control" value={formData.luxuryAssetsValue} onChange={handleChange} />
                    </div>
                    <div className="form-group">
                      <label>Bank/Liquid Assets (₹)</label>
                      <input type="number" name="bankAssetValue" className="form-control" value={formData.bankAssetValue} onChange={handleChange} />
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* STEP 4: DOCUMENTS UPLOAD */}
          {step === 4 && (
            <div>
              <div style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "1.5rem", color: "#0b57d0" }}>
                <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path>
                  <polyline points="17 8 12 3 7 8"></polyline>
                  <line x1="12" y1="3" x2="12" y2="15"></line>
                </svg>
                <h3 style={{ margin: 0, fontSize: "1.1rem", fontWeight: "600" }}>Upload Supporting Documents</h3>
              </div>
              <p style={{ fontSize: "0.85rem", color: "#64748b", marginBottom: "2rem" }}>
                Files must be in <strong>PDF</strong> format. All items except property deeds are mandatory.
              </p>

              {/* Aadhaar */}
              <div className="form-group" style={{ marginBottom: "2rem" }}>
                <label>Aadhaar Card (Mandatory)</label>
                <div className="file-upload-zone" style={{ border: "2px dashed #cbd5e1", padding: "2rem", borderRadius: "8px", textAlign: "center", position: "relative" }}>
                  <svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="#0b57d0" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" style={{ marginBottom: "10px" }}>
                    <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path>
                    <polyline points="17 8 12 3 7 8"></polyline>
                    <line x1="12" y1="3" x2="12" y2="15"></line>
                  </svg>
                  <div>
                    {files.aadhaarCard ? (
                      <strong style={{ color: "#22c55e" }}>Selected: {files.aadhaarCard.name}</strong>
                    ) : (
                      "Click or Drag file here to upload Aadhaar (PDF Only)"
                    )}
                  </div>
                  <input type="file" className="file-upload-input" onChange={(e) => handleFileChange(e, "aadhaarCard")} accept=".pdf" required />
                </div>
              </div>

              {/* PAN */}
              <div className="form-group" style={{ marginBottom: "2rem" }}>
                <label>PAN Card (Mandatory)</label>
                <div className="file-upload-zone" style={{ border: "2px dashed #cbd5e1", padding: "2rem", borderRadius: "8px", textAlign: "center", position: "relative" }}>
                  <svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="#0b57d0" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" style={{ marginBottom: "10px" }}>
                    <rect x="3" y="4" width="18" height="16" rx="2"></rect>
                    <line x1="7" y1="8" x2="17" y2="8"></line>
                    <line x1="7" y1="12" x2="17" y2="12"></line>
                    <line x1="7" y1="16" x2="13" y2="16"></line>
                  </svg>
                  <div>
                    {files.panCard ? (
                      <strong style={{ color: "#22c55e" }}>Selected: {files.panCard.name}</strong>
                    ) : (
                      "Click or Drag file here to upload PAN Card (PDF Only)"
                    )}
                  </div>
                  <input type="file" className="file-upload-input" onChange={(e) => handleFileChange(e, "panCard")} accept=".pdf" required />
                </div>
              </div>

              {/* Salary Slip */}
              <div className="form-group" style={{ marginBottom: "2rem" }}>
                <label>Salary Slip (Last 3 Months) (Mandatory)</label>
                <div className="file-upload-zone" style={{ border: "2px dashed #cbd5e1", padding: "2rem", borderRadius: "8px", textAlign: "center", position: "relative" }}>
                  <svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="#0b57d0" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" style={{ marginBottom: "10px" }}>
                    <line x1="12" y1="1" x2="12" y2="23"></line>
                    <path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"></path>
                  </svg>
                  <div>
                    {files.salarySlip ? (
                      <strong style={{ color: "#22c55e" }}>Selected: {files.salarySlip.name}</strong>
                    ) : (
                      "Click or Drag file here to upload Salary Slip (PDF Only)"
                    )}
                  </div>
                  <input type="file" className="file-upload-input" onChange={(e) => handleFileChange(e, "salarySlip")} accept=".pdf" required />
                </div>
              </div>

              {/* Bank Statement */}
              <div className="form-group" style={{ marginBottom: "2rem" }}>
                <label>Bank Statement (Last 6 Months) (Mandatory)</label>
                <div className="file-upload-zone" style={{ border: "2px dashed #cbd5e1", padding: "2rem", borderRadius: "8px", textAlign: "center", position: "relative" }}>
                  <svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="#0b57d0" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" style={{ marginBottom: "10px" }}>
                    <path d="M22 12h-4l-3 9L9 3l-3 9H2"></path>
                  </svg>
                  <div>
                    {files.bankStatement ? (
                      <strong style={{ color: "#22c55e" }}>Selected: {files.bankStatement.name}</strong>
                    ) : (
                      "Click or Drag file here to upload Bank Statement (PDF Only)"
                    )}
                  </div>
                  <input type="file" className="file-upload-input" onChange={(e) => handleFileChange(e, "bankStatement")} accept=".pdf" required />
                </div>
              </div>

              {/* Property Docs */}
              {(formData.assetType === "Land" || formData.assetType === "House") && (
                <div className="form-group" style={{ marginBottom: "2rem" }}>
                  <label>Property Documents / Deeds (Optional)</label>
                  <div className="file-upload-zone" style={{ border: "2px dashed #cbd5e1", padding: "2rem", borderRadius: "8px", textAlign: "center", position: "relative" }}>
                    <svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="#0b57d0" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" style={{ marginBottom: "10px" }}>
                      <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"></path>
                      <polyline points="9 22 9 12 15 12 15 22"></polyline>
                    </svg>
                    <div>
                      {files.propertyDoc ? (
                        <strong style={{ color: "#22c55e" }}>Selected: {files.propertyDoc.name}</strong>
                      ) : (
                        "Click or Drag file here to upload Property deeds (PDF Only)"
                      )}
                    </div>
                    <input type="file" className="file-upload-input" onChange={(e) => handleFileChange(e, "propertyDoc")} accept=".pdf" />
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Navigation controls */}
          <div style={{ display: "flex", justifyContent: "space-between", borderTop: "1px solid #e2e8f0", paddingTop: "1.5rem", marginTop: "2rem" }}>
            {step > 1 ? (
              <button type="button" className="btn btn-secondary" onClick={prevStep} disabled={loading} style={{ border: "1px solid #cbd5e1", color: "#475569", borderRadius: "6px" }}>
                Cancel
              </button>
            ) : (
              <button type="button" className="btn btn-secondary" onClick={() => navigate("/dashboard")} style={{ border: "1px solid #cbd5e1", color: "#475569", borderRadius: "6px" }}>
                Cancel
              </button>
            )}

            {step < 4 ? (
              <button type="button" className="btn btn-primary" onClick={nextStep} style={{ backgroundColor: "#0b57d0", color: "#ffffff", borderRadius: "6px" }}>
                Next &rarr;
              </button>
            ) : (
              <button type="button" className="btn btn-success" onClick={handleSubmit} disabled={loading} style={{ backgroundColor: "#22c55e", color: "#ffffff", borderRadius: "6px" }}>
                {loading ? "Submitting Application & Uploads..." : "Submit Application"}
              </button>
            )}
          </div>

        </form>
      </div>
    </div>
  );
};
