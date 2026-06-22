from pydantic import BaseModel, EmailStr, Field
from typing import List, Optional
from decimal import Decimal
from datetime import datetime, date

# --- AUTH SCHEMAS ---
class UserRegister(BaseModel):
    name: str = Field(..., min_length=2, max_length=100)
    email: EmailStr
    mobile: str = Field(..., min_length=10, max_length=15)
    password: str = Field(..., min_length=6)

class UserLogin(BaseModel):
    email: EmailStr
    password: str

class UserOut(BaseModel):
    id: int
    name: str
    email: EmailStr
    mobile: str
    role: str
    created_at: datetime

    class Config:
        from_attributes = True

class Token(BaseModel):
    access_token: str
    token_type: str
    role: str
    name: str

class TokenData(BaseModel):
    email: Optional[str] = None
    role: Optional[str] = None

# --- SUB-DETAILS SCHEMAS ---
class EmploymentDetailsCreate(BaseModel):
    company_name: str
    job_title: str
    work_experience: str
    monthly_salary: Decimal

class EmploymentDetailsOut(BaseModel):
    id: int
    company_name: str
    job_title: str
    work_experience: str
    monthly_salary: Decimal

    class Config:
        from_attributes = True

class AssetDetailsCreate(BaseModel):
    asset_type: str  # Gold, Land, House
    gold_weight: Optional[Decimal] = None
    gold_purity: Optional[str] = None
    estimated_value: Decimal
    property_address: Optional[str] = None
    survey_number: Optional[str] = None
    area_sqft: Optional[Decimal] = None
    market_rate_sqft: Optional[Decimal] = None
    total_property_value: Optional[Decimal] = None
    property_description: Optional[str] = None
    residential_assets_value: Optional[Decimal] = Decimal(0.0)
    commercial_assets_value: Optional[Decimal] = Decimal(0.0)
    luxury_assets_value: Optional[Decimal] = Decimal(0.0)
    bank_asset_value: Optional[Decimal] = Decimal(0.0)

class AssetDetailsOut(BaseModel):
    id: int
    asset_type: str
    gold_weight: Optional[Decimal] = None
    gold_purity: Optional[str] = None
    estimated_value: Decimal
    property_address: Optional[str] = None
    survey_number: Optional[str] = None
    area_sqft: Optional[Decimal] = None
    market_rate_sqft: Optional[Decimal] = None
    total_property_value: Optional[Decimal] = None
    property_description: Optional[str] = None
    residential_assets_value: Optional[Decimal] = None
    commercial_assets_value: Optional[Decimal] = None
    luxury_assets_value: Optional[Decimal] = None
    bank_asset_value: Optional[Decimal] = None

    class Config:
        from_attributes = True

# --- DOCUMENT SCHEMAS ---
class DocumentOut(BaseModel):
    id: int
    doc_type: str
    file_name: str
    file_path: str
    file_type: str
    is_verified: Optional[bool] = None
    verified_at: Optional[datetime] = None
    remarks: Optional[str] = None
    ocr_status: Optional[str] = None
    ocr_details: Optional[str] = None

    class Config:
        from_attributes = True

class DocumentVerify(BaseModel):
    is_verified: bool
    remarks: Optional[str] = None

# --- TIMELINE & REMARK SCHEMAS ---
class TimelineOut(BaseModel):
    id: int
    status: str
    description: str
    created_at: datetime

    class Config:
        from_attributes = True

class AdminRemarkCreate(BaseModel):
    remark: str

class AdminRemarkOut(BaseModel):
    id: int
    remark: str
    admin_name: str = Field(alias="admin_name", default="Admin")
    created_at: datetime

    class Config:
        from_attributes = True
        populate_by_name = True

# --- APPLICATION SCHEMAS ---
class LoanApplicationCreate(BaseModel):
    # Personal Details
    full_name: str
    dob: date
    gender: str
    address: str
    mobile: str
    email: EmailStr

    # Loan Details
    loan_type: str
    requested_amount: Decimal
    tenure_years: int
    purpose: str

    # Existing Loan
    existing_loan: bool
    existing_loan_amount: Optional[Decimal] = Decimal(0.0)
    monthly_emi: Optional[Decimal] = Decimal(0.0)

    # ML Fields
    pan_number: Optional[str] = None
    cibil_score: Optional[int] = None
    no_of_dependents: Optional[int] = None
    education: Optional[str] = None
    self_employed: Optional[str] = None

    # Sub forms
    employment: EmploymentDetailsCreate
    asset: AssetDetailsCreate

class LoanApplicationOut(BaseModel):
    id: int
    user_id: int
    full_name: str
    loan_type: str
    requested_amount: Decimal
    tenure_years: int
    status: str
    created_at: datetime
    updated_at: datetime
    
    pan_number: Optional[str] = None
    cibil_score: Optional[int] = None
    no_of_dependents: Optional[int] = None
    education: Optional[str] = None
    self_employed: Optional[str] = None

    predicted_status: Optional[str] = None
    predicted_prob_approved: Optional[Decimal] = None
    predicted_prob_rejected: Optional[Decimal] = None
    predicted_max_amount: Optional[Decimal] = None
    weak_factors: Optional[str] = None

    class Config:
        from_attributes = True

class LoanApplicationDetailOut(BaseModel):
    id: int
    user_id: int
    full_name: str
    dob: date
    gender: str
    address: str
    mobile: str
    email: str
    loan_type: str
    requested_amount: Decimal
    tenure_years: int
    purpose: str
    existing_loan: bool
    existing_loan_amount: Decimal
    monthly_emi: Decimal
    status: str
    created_at: datetime
    updated_at: datetime

    pan_number: Optional[str] = None
    cibil_score: Optional[int] = None
    no_of_dependents: Optional[int] = None
    education: Optional[str] = None
    self_employed: Optional[str] = None

    predicted_status: Optional[str] = None
    predicted_prob_approved: Optional[Decimal] = None
    predicted_prob_rejected: Optional[Decimal] = None
    predicted_max_amount: Optional[Decimal] = None
    weak_factors: Optional[str] = None
    
    employment_details: Optional[EmploymentDetailsOut] = None
    asset_details: Optional[AssetDetailsOut] = None
    documents: List[DocumentOut] = []
    timeline: List[TimelineOut] = []
    remarks: List[AdminRemarkOut] = []

    class Config:
        from_attributes = True

# --- NOTIFICATION SCHEMAS ---
class NotificationOut(BaseModel):
    id: int
    message: str
    is_read: bool
    created_at: datetime

    class Config:
        from_attributes = True

# --- ADMIN METRICS ---
class DashboardStats(BaseModel):
    total_users: int
    total_applications: int
    pending_applications: int
    approved_applications: int
    rejected_applications: int
