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
from backend.services.ml_service import predict_loan_application
from backend.services.ocr_service import run_ocr_verification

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
        pan_number=app_data.pan_number,
        cibil_score=app_data.cibil_score,
        no_of_dependents=app_data.no_of_dependents,
        education=app_data.education,
        self_employed=app_data.self_employed,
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
        property_description=app_data.asset.property_description,
        residential_assets_value=app_data.asset.residential_assets_value,
        commercial_assets_value=app_data.asset.commercial_assets_value,
        luxury_assets_value=app_data.asset.luxury_assets_value,
        bank_asset_value=app_data.asset.bank_asset_value
    )
    db.add(db_asset)

    # Run ML Model Prediction on Submit
    try:
        res_val = float(app_data.asset.residential_assets_value or 0.0)
        comm_val = float(app_data.asset.commercial_assets_value or 0.0)
        lux_val = float(app_data.asset.luxury_assets_value or 0.0)
        bank_val = float(app_data.asset.bank_asset_value or 0.0)
        
        if res_val == 0.0 and comm_val == 0.0 and lux_val == 0.0 and bank_val == 0.0:
            est_val = float(app_data.asset.estimated_value or 0.0)
            if app_data.asset.asset_type == "House":
                res_val = est_val
            elif app_data.asset.asset_type == "Land":
                comm_val = est_val
            elif app_data.asset.asset_type == "Gold":
                bank_val = est_val

        pred_res = predict_loan_application(
            no_of_dependents=app_data.no_of_dependents or 0,
            education=app_data.education or "Not Graduate",
            self_employed=app_data.self_employed or "No",
            monthly_salary=float(app_data.employment.monthly_salary or 0.0),
            requested_amount=float(app_data.requested_amount or 0.0),
            tenure_years=app_data.tenure_years or 1,
            cibil_score=app_data.cibil_score or 600,
            res_assets=res_val,
            comm_assets=comm_val,
            lux_assets=lux_val,
            bank_assets=bank_val
        )
        
        if "error" not in pred_res:
            db_app.predicted_status = pred_res["predicted_status"]
            db_app.predicted_prob_approved = pred_res["prob_approved"]
            db_app.predicted_prob_rejected = pred_res["prob_rejected"]
            db_app.predicted_max_amount = pred_res["recommended_max_amount"]
            db_app.weak_factors = pred_res["weak_factors"]
    except Exception as ml_err:
        print(f"Error running model prediction on submit: {ml_err}")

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
    if ext != "pdf":
        raise HTTPException(status_code=400, detail="Only PDF files are allowed")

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

    # Run OCR verification
    if doc_type in ["PAN Card", "Salary Slip"]:
        try:
            expected_pan = app.pan_number or ""
            expected_salary = float(app.employment_details.monthly_salary) if app.employment_details else 0.0
            full_file_path = os.path.join(settings.UPLOAD_DIR, unique_filename)
            
            ocr_status, ocr_details = run_ocr_verification(
                file_path=full_file_path,
                doc_type=doc_type,
                expected_pan=expected_pan,
                expected_salary=expected_salary
            )
            
            db_doc.ocr_status = ocr_status
            db_doc.ocr_details = ocr_details
            
            if ocr_status == "Mismatch":
                db_mismatch_timeline = ApplicationTimeline(
                    application_id=app_id,
                    status=app.status,
                    description=f"OCR Verification Warning: {doc_type} mismatch. {ocr_details}"
                )
                db.add(db_mismatch_timeline)
                
                db_mismatch_notification = Notification(
                    user_id=current_user.id,
                    message=f"Warning: OCR verification check for '{doc_type}' indicates a mismatch: {ocr_details}."
                )
                db.add(db_mismatch_notification)
        except Exception as ocr_err:
            print(f"Error running OCR check: {ocr_err}")
            db_doc.ocr_status = "Failed"
            db_doc.ocr_details = f"OCR execution failed: {str(ocr_err)}"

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
