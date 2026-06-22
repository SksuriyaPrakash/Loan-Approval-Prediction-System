import os
import uuid
import datetime
from fastapi import APIRouter, Depends, HTTPException, status, UploadFile, File, Form
from sqlalchemy.orm import Session
from sqlalchemy import desc
from typing import List
from backend.database import get_db
from backend.models import User, LoanApplication, EmploymentDetails, AssetDetails, Document, Notification, ApplicationTimeline
from backend.schemas import LoanApplicationCreate, LoanApplicationOut, LoanApplicationDetailOut
from backend.auth import get_current_user
from backend.config import settings

router = APIRouter(prefix="/api/applications", tags=["Applications"])

# Helper to check eligibility
def check_reapply_eligibility(user_id: int, db: Session):
    # Find user's last application (by created_at desc)
    last_app = db.query(LoanApplication)\
        .filter(LoanApplication.user_id == user_id)\
        .order_by(desc(LoanApplication.created_at))\
        .first()
    
    if last_app:
        days_since_last = (datetime.datetime.utcnow() - last_app.created_at).days
        if days_since_last < 90:
            eligible_date = last_app.created_at + datetime.timedelta(days=90)
            return False, eligible_date
    return True, None

@router.get("/eligibility", status_code=status.HTTP_200_OK)
def get_eligibility(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    is_eligible, next_date = check_reapply_eligibility(current_user.id, db)
    return {
        "is_eligible": is_eligible,
        "next_eligible_date": next_date.date() if next_date else None,
        "days_remaining": (next_date - datetime.datetime.utcnow()).days if next_date else 0
    }

@router.post("", response_model=LoanApplicationOut, status_code=status.HTTP_201_CREATED)
def submit_application(
    app_data: LoanApplicationCreate, 
    current_user: User = Depends(get_current_user), 
    db: Session = Depends(get_db)
):
    # Enforce 90 days check
    is_eligible, next_date = check_reapply_eligibility(current_user.id, db)
    if not is_eligible:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"You are not eligible to re-apply. Next eligible date is {next_date.date()}."
        )

    # 1. Create Loan Application
    db_app = LoanApplication(
        user_id=current_user.id,
        full_name=app_data.full_name,
        dob=app_data.dob,
        gender=app_data.gender,
        address=app_data.address,
        mobile=app_data.mobile,
        email=app_data.email,
        loan_type=app_data.loan_type,
        requested_amount=app_data.requested_amount,
        tenure_years=app_data.tenure_years,
        purpose=app_data.purpose,
        existing_loan=app_data.existing_loan,
        existing_loan_amount=app_data.existing_loan_amount,
        monthly_emi=app_data.monthly_emi,
        status="Submitted"
    )
    db.add(db_app)
    db.commit()
    db.refresh(db_app)

    # 2. Create Employment Details
    db_employment = EmploymentDetails(
        application_id=db_app.id,
        company_name=app_data.employment.company_name,
        job_title=app_data.employment.job_title,
        work_experience=app_data.employment.work_experience,
        monthly_salary=app_data.employment.monthly_salary
    )
    db.add(db_employment)

    # 3. Create Asset Details
    db_asset = AssetDetails(
        application_id=db_app.id,
        asset_type=app_data.asset.asset_type,
        gold_weight=app_data.asset.gold_weight,
        gold_purity=app_data.asset.gold_purity,
        estimated_value=app_data.asset.estimated_value,
        property_address=app_data.asset.property_address,
        survey_number=app_data.asset.survey_number,
        area_sqft=app_data.asset.area_sqft,
        market_rate_sqft=app_data.asset.market_rate_sqft,
        total_property_value=app_data.asset.total_property_value,
        property_description=app_data.asset.property_description
    )
    db.add(db_asset)

    # 4. Timeline entry
    db_timeline = ApplicationTimeline(
        application_id=db_app.id,
        status="Submitted",
        description="Loan application successfully submitted by applicant."
    )
    db.add(db_timeline)

    # 5. User Notification
    db_notification = Notification(
        user_id=current_user.id,
        message=f"Your application for a {app_data.loan_type} of ₹{app_data.requested_amount:,.2f} has been submitted successfully."
    )
    db.add(db_notification)

    db.commit()
    db.refresh(db_app)
    return db_app

@router.get("", response_model=List[LoanApplicationOut])
def list_my_applications(
    current_user: User = Depends(get_current_user), 
    db: Session = Depends(get_db)
):
    apps = db.query(LoanApplication).filter(LoanApplication.user_id == current_user.id).order_by(LoanApplication.created_at.desc()).all()
    return apps

@router.get("/{app_id}", response_model=LoanApplicationDetailOut)
def get_application_details(
    app_id: int, 
    current_user: User = Depends(get_current_user), 
    db: Session = Depends(get_db)
):
    app = db.query(LoanApplication).filter(LoanApplication.id == app_id).first()
    if not app:
        raise HTTPException(status_code=404, detail="Loan application not found")
    
    # Authorize: Only the application owner or an admin can access
    if app.user_id != current_user.id and current_user.role != "admin":
        raise HTTPException(status_code=403, detail="Not authorized to view this application")
    
    return app

@router.post("/{app_id}/upload-document")
def upload_document(
    app_id: int,
    doc_type: str = Form(...),  # Aadhaar Card, PAN Card, Salary Slip, Bank Statement, Property Documents
    file: UploadFile = File(...),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    # Verify application belongs to user
    app = db.query(LoanApplication).filter(LoanApplication.id == app_id, LoanApplication.user_id == current_user.id).first()
    if not app:
        raise HTTPException(status_code=404, detail="Loan application not found")
    
    # Extension validation
    filename = file.filename
    ext = filename.split(".")[-1].lower() if "." in filename else ""
    if ext not in ["pdf", "jpg", "png", "jpeg"]:
        raise HTTPException(status_code=400, detail="Allowed file types are PDF, JPG, JPEG, and PNG only")

    # Create upload directory if it doesn't exist
    upload_path = settings.UPLOAD_DIR
    if not os.path.exists(upload_path):
        os.makedirs(upload_path)

    # Save file with unique name
    unique_filename = f"{app_id}_{doc_type.replace(' ', '_').lower()}_{uuid.uuid4().hex[:8]}.{ext}"
    file_save_path = os.path.join(upload_path, unique_filename)
    
    try:
        with open(file_save_path, "wb") as f:
            f.write(file.file.read())
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to save file: {str(e)}")

    # Add document to database
    db_doc = Document(
        application_id=app_id,
        doc_type=doc_type,
        file_name=filename,
        file_path=unique_filename,  # Store relative path/filename
        file_type=ext
    )
    db.add(db_doc)

    # Create timeline entry
    db_timeline = ApplicationTimeline(
        application_id=app_id,
        status=app.status,
        description=f"Document uploaded: {doc_type} ({filename})"
    )
    db.add(db_timeline)

    # Create Notification
    db_notification = Notification(
        user_id=current_user.id,
        message=f"Document '{doc_type}' uploaded successfully for application #{app_id}."
    )
    db.add(db_notification)

    db.commit()
    return {"message": "Document uploaded successfully", "file_name": filename}
