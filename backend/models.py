import datetime
from sqlalchemy import Column, Integer, String, Boolean, DateTime, Date, Numeric, ForeignKey, Text
from sqlalchemy.orm import relationship
from backend.database import Base

class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String, nullable=False)
    email = Column(String, unique=True, index=True, nullable=False)
    mobile = Column(String, nullable=False)
    password_hash = Column(String, nullable=False)
    role = Column(String, default="user")  # "admin" or "user"
    created_at = Column(DateTime, default=datetime.datetime.utcnow)

    applications = relationship("LoanApplication", back_populates="user", cascade="all, delete-orphan")
    notifications = relationship("Notification", back_populates="user", cascade="all, delete-orphan")
    remarks = relationship("AdminRemark", back_populates="admin")

class LoanApplication(Base):
    __tablename__ = "loan_applications"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    
    # Personal Details
    full_name = Column(String, nullable=False)
    dob = Column(Date, nullable=False)
    gender = Column(String, nullable=False)
    address = Column(Text, nullable=False)
    mobile = Column(String, nullable=False)
    email = Column(String, nullable=False)

    # Loan Details
    loan_type = Column(String, nullable=False)  # Personal Loan, Home Loan, Gold Loan, Education Loan, Business Loan
    requested_amount = Column(Numeric(precision=15, scale=2), nullable=False)
    tenure_years = Column(Integer, nullable=False)
    purpose = Column(Text, nullable=False)

    # Existing Loan Info
    existing_loan = Column(Boolean, default=False)
    existing_loan_amount = Column(Numeric(precision=15, scale=2), default=0.0)
    monthly_emi = Column(Numeric(precision=15, scale=2), default=0.0)

    # Added fields for ML model and OCR matching
    pan_number = Column(String, nullable=True)
    cibil_score = Column(Integer, nullable=True)
    no_of_dependents = Column(Integer, nullable=True)
    education = Column(String, nullable=True)  # "Graduate" or "Not Graduate"
    self_employed = Column(String, nullable=True)  # "Yes" or "No"

    # ML Prediction Columns
    predicted_status = Column(String, nullable=True)  # "Approved" or "Rejected"
    predicted_prob_approved = Column(Numeric(precision=5, scale=2), nullable=True)
    predicted_prob_rejected = Column(Numeric(precision=5, scale=2), nullable=True)
    predicted_max_amount = Column(Numeric(precision=15, scale=2), nullable=True)
    weak_factors = Column(Text, nullable=True)

    status = Column(String, default="Submitted")  # Submitted, Documents Under Review, Asset Verification, Under Review, Approved, Rejected
    created_at = Column(DateTime, default=datetime.datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.datetime.utcnow, onupdate=datetime.datetime.utcnow)

    # Relationships
    user = relationship("User", back_populates="applications")
    employment_details = relationship("EmploymentDetails", uselist=False, back_populates="application", cascade="all, delete-orphan")
    asset_details = relationship("AssetDetails", uselist=False, back_populates="application", cascade="all, delete-orphan")
    documents = relationship("Document", back_populates="application", cascade="all, delete-orphan")
    timeline = relationship("ApplicationTimeline", back_populates="application", cascade="all, delete-orphan")
    remarks = relationship("AdminRemark", back_populates="application", cascade="all, delete-orphan")

class EmploymentDetails(Base):
    __tablename__ = "employment_details"

    id = Column(Integer, primary_key=True, index=True)
    application_id = Column(Integer, ForeignKey("loan_applications.id", ondelete="CASCADE"), nullable=False, unique=True)
    
    company_name = Column(String, nullable=False)
    job_title = Column(String, nullable=False)
    work_experience = Column(String, nullable=False)  # e.g., "3 years" or "3.5"
    monthly_salary = Column(Numeric(precision=15, scale=2), nullable=False)

    application = relationship("LoanApplication", back_populates="employment_details")

class AssetDetails(Base):
    __tablename__ = "asset_details"

    id = Column(Integer, primary_key=True, index=True)
    application_id = Column(Integer, ForeignKey("loan_applications.id", ondelete="CASCADE"), nullable=False, unique=True)

    asset_type = Column(String, nullable=False)  # Gold, Land, House

    # If Gold
    gold_weight = Column(Numeric(precision=10, scale=2), nullable=True)
    gold_purity = Column(String, nullable=True)  # 22K/24K
    
    # If Land or House
    property_address = Column(Text, nullable=True)
    survey_number = Column(String, nullable=True)
    area_sqft = Column(Numeric(precision=12, scale=2), nullable=True)
    market_rate_sqft = Column(Numeric(precision=12, scale=2), nullable=True)
    total_property_value = Column(Numeric(precision=15, scale=2), nullable=True)
    property_description = Column(Text, nullable=True)

    estimated_value = Column(Numeric(precision=15, scale=2), nullable=False)  # Applicable to all collateral types

    # Specific Asset Values for ML inputs
    residential_assets_value = Column(Numeric(precision=15, scale=2), nullable=True, default=0.0)
    commercial_assets_value = Column(Numeric(precision=15, scale=2), nullable=True, default=0.0)
    luxury_assets_value = Column(Numeric(precision=15, scale=2), nullable=True, default=0.0)
    bank_asset_value = Column(Numeric(precision=15, scale=2), nullable=True, default=0.0)

    application = relationship("LoanApplication", back_populates="asset_details")

class Document(Base):
    __tablename__ = "documents"

    id = Column(Integer, primary_key=True, index=True)
    application_id = Column(Integer, ForeignKey("loan_applications.id", ondelete="CASCADE"), nullable=False)
    
    doc_type = Column(String, nullable=False)  # Aadhaar Card, PAN Card, Salary Slip, Bank Statement, Property Documents
    file_name = Column(String, nullable=False)
    file_path = Column(String, nullable=False)
    file_type = Column(String, nullable=False)  # pdf, png, jpg

    # Verification
    is_verified = Column(Boolean, nullable=True)  # True = valid, False = invalid, None = pending
    verified_at = Column(DateTime, nullable=True)
    remarks = Column(Text, nullable=True)

    # OCR Matching
    ocr_status = Column(String, default="Pending", nullable=True)  # Match, Mismatch, Pending, Failed, Not Applicable
    ocr_details = Column(Text, nullable=True)

    application = relationship("LoanApplication", back_populates="documents")

class Notification(Base):
    __tablename__ = "notifications"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    message = Column(Text, nullable=False)
    is_read = Column(Boolean, default=False)
    created_at = Column(DateTime, default=datetime.datetime.utcnow)

    user = relationship("User", back_populates="notifications")

class ApplicationTimeline(Base):
    __tablename__ = "application_timeline"

    id = Column(Integer, primary_key=True, index=True)
    application_id = Column(Integer, ForeignKey("loan_applications.id", ondelete="CASCADE"), nullable=False)
    status = Column(String, nullable=False)
    description = Column(Text, nullable=False)
    created_at = Column(DateTime, default=datetime.datetime.utcnow)

    application = relationship("LoanApplication", back_populates="timeline")

class AdminRemark(Base):
    __tablename__ = "admin_remarks"

    id = Column(Integer, primary_key=True, index=True)
    application_id = Column(Integer, ForeignKey("loan_applications.id", ondelete="CASCADE"), nullable=False)
    admin_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    remark = Column(Text, nullable=False)
    created_at = Column(DateTime, default=datetime.datetime.utcnow)

    application = relationship("LoanApplication", back_populates="remarks")
    admin = relationship("User", back_populates="remarks")
