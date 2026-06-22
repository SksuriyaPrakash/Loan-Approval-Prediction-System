import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export const ApplyLoan = () => {
  const { token } = useAuth();
  const navigate = useNavigate();
  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  
  // Form States
  const [formData, setFormData] = useState({
    // Step 1: Personal
    fullName: "",
    dob: "",
    gender: "Male",
    address: "",
    mobile: "",
    email: "",
    panNumber: "", // Added

    // Step 2: Employment
    companyName: "",
    jobTitle: "",
    workExperience: "",
    monthlySalary: "",
    education: "Graduate", // Added
    selfEmployed: "No", // Added
    cibilScore: "720", // Added default
    noOfDependents: "0", // Added

    // Step 3: Loan Details
    loanType: "Personal Loan",
    requestedAmount: "",
    tenureYears: "",
    purpose: "",
    existingLoan: false,
    existingLoanAmount: "0",
    monthlyEmi: "0",

    // Step 4: Asset Details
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
    residentialAssetsValue: "0", // Added
    commercialAssetsValue: "0", // Added
    luxuryAssetsValue: "0", // Added
    bankAssetValue: "0", // Added
  });

  // Step 5: Document Upload Files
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
      // Validate file extension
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
      if (!formData.fullName || !formData.dob || !formData.address || !formData.mobile || !formData.email || !formData.panNumber) {
        setError("Please fill in all personal details, including PAN Number.");
        return false;
      }
      if (!/^\d{10,15}$/.test(formData.mobile)) {
        setError("Please enter a valid mobile number.");
        return false;
      }
      if (!/^[A-Za-z]{5}\d{4}[A-Za-z]{1}$/.test(formData.panNumber)) {
        setError("Please enter a valid 10-character PAN number (e.g. ABCDE1234F).");
        return false;
      }
    } else if (step === 2) {
      if (!formData.companyName || !formData.jobTitle || !formData.workExperience || !formData.monthlySalary || !formData.cibilScore || !formData.noOfDependents) {
        setError("Please fill in all profile and employment details.");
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
        setError("Please specify existing loan amount and current monthly EMI.");
        return false;
      }
    } else if (step === 4) {
      if (formData.assetType === "Gold") {
        if (!formData.goldWeight || !formData.estimatedValue) {
          setError("Please fill in weight and estimated value for gold collateral.");
          return false;
        }
      } else {
        if (!formData.propertyAddress || !formData.surveyNumber || !formData.areaSqft || !formData.marketRateSqft || !formData.estimatedValue) {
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
    }
  };

  const prevStep = () => {
    setError("");
    setStep((prev) => prev - 1);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    // Validate uploaded files
    if (!files.aadhaarCard || !files.panCard || !files.salarySlip || !files.bankStatement) {
      setError("Please upload all mandatory documents (Aadhaar, PAN, Salary Slip, and Bank Statement).");
      return;
    }

    try {
      setLoading(true);

      // Structure request payload matching Pydantic LoanApplicationCreate schema
      const applicationPayload = {
        full_name: formData.fullName,
        dob: formData.dob,
        gender: formData.gender,
        address: formData.address,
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

      // 1. Submit Application details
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

      // 2. Upload mandatory files sequentially
      const uploadList = [
        { file: files.aadhaarCard, label: "Aadhaar Card" },
        { file: files.panCard, label: "PAN Card" },
        { file: files.salarySlip, label: "Salary Slip" },
        { file: files.bankStatement, label: "Bank Statement" },
      ];

      // Add property document if uploaded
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
      setError(err.message || "An error occurred during submission. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="content-wrapper">
      <div style={{ marginBottom: "2rem" }}>
        <h1 className="page-title" style={{ fontSize: "2rem" }}>Apply for a Loan</h1>
        <p style={{ color: "var(--text-muted)", margin: 0 }}>Complete the 5-step form to file your credit request</p>
      </div>

      {/* Progress Indicators */}
      <div className="wizard-steps" style={{ maxWidth: "800px", margin: "0 auto 3rem auto" }}>
        {[
          { num: 1, label: "Personal" },
          { num: 2, label: "Employment" },
          { num: 3, label: "Loan Info" },
          { num: 4, label: "Collateral" },
          { num: 5, label: "Documents" },
        ].map((item) => (
          <div key={item.num} className={`wizard-step ${step === item.num ? "active" : step > item.num ? "completed" : ""}`}>
            <div className="step-num">{step > item.num ? "✓" : item.num}</div>
            <span className="step-label">{item.label}</span>
          </div>
        ))}
      </div>

      {error && <div className="alert alert-danger" style={{ maxWidth: "800px", margin: "0 auto 1.5rem auto" }}>{error}</div>}

      <div className="card" style={{ maxWidth: "800px", margin: "0 auto" }}>
        <form onSubmit={(e) => e.preventDefault()}>
          {/* STEP 1: PERSONAL DETAILS */}
          {step === 1 && (
            <div>
              <h3 className="detail-section-title">Step 1: Personal Identification Details</h3>
              <div className="form-group">
                <label>Full Name (as in Aadhaar/PAN)</label>
                <input
                  type="text"
                  name="fullName"
                  className="form-control"
                  value={formData.fullName}
                  onChange={handleChange}
                  placeholder="e.g. Suriya Narayanan"
                  required
                />
              </div>

              <div className="form-grid">
                <div className="form-group">
                  <label>Date of Birth</label>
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
                  <label>Gender</label>
                  <select name="gender" className="form-control" value={formData.gender} onChange={handleChange}>
                    <option value="Male">Male</option>
                    <option value="Female">Female</option>
                    <option value="Other">Other</option>
                  </select>
                </div>
              </div>

              <div className="form-group">
                <label>Permanent Residential Address</label>
                <textarea
                  name="address"
                  className="form-control"
                  rows="3"
                  value={formData.address}
                  onChange={handleChange}
                  placeholder="Street, City, State, PIN code"
                  required
                ></textarea>
              </div>

              <div className="form-grid">
                <div className="form-group">
                  <label>Mobile Number</label>
                  <input
                    type="tel"
                    name="mobile"
                    className="form-control"
                    placeholder="10 digit number"
                    value={formData.mobile}
                    onChange={handleChange}
                    required
                  />
                </div>
                <div className="form-group">
                  <label>Email Address</label>
                  <input
                    type="email"
                    name="email"
                    className="form-control"
                    placeholder="e.g. name@domain.com"
                    value={formData.email}
                    onChange={handleChange}
                    required
                  />
                </div>
              </div>

              <div className="form-group" style={{ marginTop: "1rem" }}>
                <label>PAN Card Number (Permanent Account Number)</label>
                <input
                  type="text"
                  name="panNumber"
                  className="form-control"
                  value={formData.panNumber}
                  onChange={handleChange}
                  placeholder="e.g. ABCDE1234F"
                  style={{ textTransform: "uppercase" }}
                  required
                />
              </div>
            </div>
          )}

          {/* STEP 2: EMPLOYMENT DETAILS */}
          {step === 2 && (
            <div>
              <h3 className="detail-section-title">Step 2: Profile, Employment & Income</h3>
              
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
                    placeholder="e.g. 720"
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
                    placeholder="e.g. 2"
                    value={formData.noOfDependents}
                    onChange={handleChange}
                    min="0"
                    required
                  />
                </div>
              </div>

              <div className="form-group" style={{ borderTop: "1px solid var(--border-color)", paddingTop: "1.5rem", marginTop: "1rem" }}>
                <label>Company / Employer Name</label>
                <input
                  type="text"
                  name="companyName"
                  className="form-control"
                  placeholder="e.g. Tata Consultancy Services"
                  value={formData.companyName}
                  onChange={handleChange}
                  required
                />
              </div>

              <div className="form-group">
                <label>Job Title / Designation</label>
                <input
                  type="text"
                  name="jobTitle"
                  className="form-control"
                  placeholder="e.g. Senior Software Engineer"
                  value={formData.jobTitle}
                  onChange={handleChange}
                  required
                />
              </div>

              <div className="form-grid">
                <div className="form-group">
                  <label>Work Experience (e.g. '3 Years', '5 Years')</label>
                  <input
                    type="text"
                    name="workExperience"
                    className="form-control"
                    placeholder="e.g. 4.5 Years"
                    value={formData.workExperience}
                    onChange={handleChange}
                    required
                  />
                </div>
                <div className="form-group">
                  <label>Monthly Take-home Salary (₹)</label>
                  <input
                    type="number"
                    name="monthlySalary"
                    className="form-control"
                    placeholder="In Rupees"
                    value={formData.monthlySalary}
                    onChange={handleChange}
                    min="1"
                    required
                  />
                </div>
              </div>
            </div>
          )}

          {/* STEP 3: LOAN DETAILS */}
          {step === 3 && (
            <div>
              <h3 className="detail-section-title">Step 3: Loan Details & Financial Liability</h3>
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
                    placeholder="Amount in ₹"
                    value={formData.requestedAmount}
                    onChange={handleChange}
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
                  placeholder="e.g. 5"
                  value={formData.tenureYears}
                  onChange={handleChange}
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

              <div className="form-group" style={{ borderTop: "1px solid var(--border-color)", paddingTop: "1rem", marginTop: "1rem" }}>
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
            </div>
          )}

          {/* STEP 4: COLLATERAL ASSET DETAILS */}
          {step === 4 && (
            <div>
              <h3 className="detail-section-title">Step 4: Collateral Asset Security Details</h3>
              <div className="form-group">
                <label>Asset Type Used as Collateral</label>
                <select 
                  name="assetType" 
                  className="form-control" 
                  value={formData.assetType} 
                  onChange={(e) => {
                    const type = e.target.value;
                    setFormData(prev => ({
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
                      propertyDescription: ""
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
                      placeholder="e.g. 50"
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
                      placeholder="Approx market value"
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
                        placeholder="Land survey number"
                        value={formData.surveyNumber}
                        onChange={handleChange}
                        required
                      />
                    </div>
                    <div className="form-group">
                      <label>Area in Sq.ft</label>
                      <input
                        type="number"
                        name="areaSqft"
                        className="form-control"
                        placeholder="e.g. 1200"
                        value={formData.areaSqft}
                        onChange={(e) => handlePropertyCalc("areaSqft", e.target.value)}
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
                        placeholder="Rate in ₹"
                        value={formData.marketRateSqft}
                        onChange={(e) => handlePropertyCalc("marketRateSqft", e.target.value)}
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
                        placeholder="Auto-calculated (Area * Rate)"
                        style={{ backgroundColor: "rgba(255,255,255,0.01)", cursor: "not-allowed" }}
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
                      placeholder="Valuation input"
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
                      placeholder="Details about building construction, land boundary, road connectivity, etc."
                    ></textarea>
                  </div>
                </div>
              )}

              {/* Asset Net-Worth Breakdown */}
              <div style={{ marginTop: "2.5rem", borderTop: "1px solid var(--border-color)", paddingTop: "1.5rem" }}>
                <h4 style={{ fontSize: "1.05rem", marginBottom: "0.5rem", color: "var(--text-bright)" }}>
                  General Asset Valuation (Required for Credit Scoring Model)
                </h4>
                <p style={{ fontSize: "0.82rem", color: "var(--text-muted)", marginBottom: "1.2rem" }}>
                  Provide estimates of your holdings across these standard categories. <em>The system will auto-fill matching collateral values.</em>
                </p>
                <div className="form-grid">
                  <div className="form-group">
                    <label>Residential Assets Value (₹)</label>
                    <input
                      type="number"
                      name="residentialAssetsValue"
                      className="form-control"
                      value={formData.residentialAssetsValue}
                      onChange={handleChange}
                      placeholder="e.g. 2000000"
                    />
                  </div>
                  <div className="form-group">
                    <label>Commercial Assets Value (₹)</label>
                    <input
                      type="number"
                      name="commercialAssetsValue"
                      className="form-control"
                      value={formData.commercialAssetsValue}
                      onChange={handleChange}
                      placeholder="e.g. 1500000"
                    />
                  </div>
                </div>
                <div className="form-grid" style={{ marginTop: "1rem" }}>
                  <div className="form-group">
                    <label>Luxury Assets Value (₹) (incl. Vehicles, Gold, etc.)</label>
                    <input
                      type="number"
                      name="luxuryAssetsValue"
                      className="form-control"
                      value={formData.luxuryAssetsValue}
                      onChange={handleChange}
                      placeholder="e.g. 500000"
                    />
                  </div>
                  <div className="form-group">
                    <label>Bank/Liquid Asset Value (₹) (Balances, Deposits)</label>
                    <input
                      type="number"
                      name="bankAssetValue"
                      className="form-control"
                      value={formData.bankAssetValue}
                      onChange={handleChange}
                      placeholder="e.g. 300000"
                    />
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* STEP 5: DOCUMENT UPLOAD */}
          {step === 5 && (
            <div>
              <h3 className="detail-section-title">Step 5: Upload Supporting Documents</h3>
              <p style={{ fontSize: "0.85rem", color: "var(--text-muted)", marginBottom: "1.5rem" }}>
                Files must be in <strong>PDF</strong> format only. All items except property deeds are mandatory.
              </p>

              {/* Aadhaar Card */}
              <div className="form-group" style={{ marginBottom: "2rem" }}>
                <label>Aadhaar Card (Mandatory)</label>
                <div className="file-upload-zone">
                  <svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className="file-upload-icon">
                    <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path>
                    <polyline points="17 8 12 3 7 8"></polyline>
                    <line x1="12" y1="3" x2="12" y2="15"></line>
                  </svg>
                  <div className="file-upload-text">
                    {files.aadhaarCard ? (
                      <strong style={{ color: "var(--success)" }}>Selected: {files.aadhaarCard.name}</strong>
                    ) : (
                      "Click or Drag file here to upload Aadhaar (PDF Only)"
                    )}
                  </div>
                  <input
                    type="file"
                    className="file-upload-input"
                    onChange={(e) => handleFileChange(e, "aadhaarCard")}
                    accept=".pdf"
                    required
                  />
                </div>
              </div>

              {/* PAN Card */}
              <div className="form-group" style={{ marginBottom: "2rem" }}>
                <label>PAN Card (Mandatory)</label>
                <div className="file-upload-zone">
                  <svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className="file-upload-icon">
                    <rect x="3" y="4" width="18" height="16" rx="2"></rect>
                    <line x1="7" y1="8" x2="17" y2="8"></line>
                    <line x1="7" y1="12" x2="17" y2="12"></line>
                    <line x1="7" y1="16" x2="13" y2="16"></line>
                  </svg>
                  <div className="file-upload-text">
                    {files.panCard ? (
                      <strong style={{ color: "var(--success)" }}>Selected: {files.panCard.name}</strong>
                    ) : (
                      "Click or Drag file here to upload PAN Card (PDF Only)"
                    )}
                  </div>
                  <input
                    type="file"
                    className="file-upload-input"
                    onChange={(e) => handleFileChange(e, "panCard")}
                    accept=".pdf"
                    required
                  />
                </div>
              </div>

              {/* Salary Slip */}
              <div className="form-group" style={{ marginBottom: "2rem" }}>
                <label>Salary Slip (Last 3 Months) (Mandatory)</label>
                <div className="file-upload-zone">
                  <svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className="file-upload-icon">
                    <line x1="12" y1="1" x2="12" y2="23"></line>
                    <path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"></path>
                  </svg>
                  <div className="file-upload-text">
                    {files.salarySlip ? (
                      <strong style={{ color: "var(--success)" }}>Selected: {files.salarySlip.name}</strong>
                    ) : (
                      "Click or Drag file here to upload Salary Slip (PDF Only)"
                    )}
                  </div>
                  <input
                    type="file"
                    className="file-upload-input"
                    onChange={(e) => handleFileChange(e, "salarySlip")}
                    accept=".pdf"
                    required
                  />
                </div>
              </div>

              {/* Bank Statement */}
              <div className="form-group" style={{ marginBottom: "2rem" }}>
                <label>Bank Statement (Last 6 Months) (Mandatory)</label>
                <div className="file-upload-zone">
                  <svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className="file-upload-icon">
                    <path d="M22 12h-4l-3 9L9 3l-3 9H2"></path>
                  </svg>
                  <div className="file-upload-text">
                    {files.bankStatement ? (
                      <strong style={{ color: "var(--success)" }}>Selected: {files.bankStatement.name}</strong>
                    ) : (
                      "Click or Drag file here to upload Bank Statement (PDF Only)"
                    )}
                  </div>
                  <input
                    type="file"
                    className="file-upload-input"
                    onChange={(e) => handleFileChange(e, "bankStatement")}
                    accept=".pdf"
                    required
                  />
                </div>
              </div>

              {/* Property Documents */}
              {(formData.assetType === "Land" || formData.assetType === "House") && (
                <div className="form-group" style={{ marginBottom: "2rem" }}>
                  <label>Property Documents / Deeds (Optional)</label>
                  <div className="file-upload-zone">
                    <svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className="file-upload-icon">
                      <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"></path>
                      <polyline points="9 22 9 12 15 12 15 22"></polyline>
                    </svg>
                    <div className="file-upload-text">
                      {files.propertyDoc ? (
                        <strong style={{ color: "var(--success)" }}>Selected: {files.propertyDoc.name}</strong>
                      ) : (
                        "Click or Drag file here to upload Property deeds (PDF Only)"
                      )}
                    </div>
                    <input
                      type="file"
                      className="file-upload-input"
                      onChange={(e) => handleFileChange(e, "propertyDoc")}
                      accept=".pdf"
                    />
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Navigation Controls */}
          <div style={{ display: "flex", justifyContent: "space-between", borderTop: "1px solid var(--border-color)", paddingTop: "1.5rem", marginTop: "2rem" }}>
            {step > 1 ? (
              <button type="button" className="btn btn-secondary" onClick={prevStep} disabled={loading}>
                Previous Step
              </button>
            ) : (
              <div></div>
            )}

            {step < 5 ? (
              <button type="button" className="btn btn-primary" onClick={nextStep}>
                Next Step
              </button>
            ) : (
              <button type="button" className="btn btn-success" onClick={handleSubmit} disabled={loading}>
                {loading ? "Submitting Application & Uploads..." : "Submit Application"}
              </button>
            )}
          </div>
        </form>
      </div>
    </div>
  );
};
