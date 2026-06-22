import datetime
import os
import shutil
from fastapi import APIRouter, Depends, HTTPException, status, Query, UploadFile, File
from sqlalchemy.orm import Session
from sqlalchemy import func
from typing import List, Optional
from backend.database import get_db
from backend.models import User, LoanApplication, Document, Notification, ApplicationTimeline, AdminRemark
from backend.schemas import DashboardStats, LoanApplicationOut, DocumentVerify, AdminRemarkCreate
from backend.auth import get_current_admin
from backend.config import settings

router = APIRouter(prefix="/api/admin", tags=["Admin Actions"], dependencies=[Depends(get_current_admin)])

@router.get("/dashboard-stats")
def get_dashboard_stats(db: Session = Depends(get_db)):
    total_users = db.query(User).filter(User.role == "user").count()
    total_apps = db.query(LoanApplication).count()
    pending_apps = db.query(LoanApplication).filter(LoanApplication.status.in_([
        "Submitted", "Documents Under Review", "Asset Verification", "Under Review"
    ])).count()
    approved_apps = db.query(LoanApplication).filter(LoanApplication.status == "Approved").count()
    rejected_apps = db.query(LoanApplication).filter(LoanApplication.status == "Rejected").count()

    # Loan type distribution for charts
    loan_type_counts = db.query(
        LoanApplication.loan_type, 
        func.count(LoanApplication.id)
    ).group_by(LoanApplication.loan_type).all()
    
    type_stats = {row[0]: row[1] for row in loan_type_counts}

    # Status distribution
    status_counts = db.query(
        LoanApplication.status, 
        func.count(LoanApplication.id)
    ).group_by(LoanApplication.status).all()
    status_stats = {row[0]: row[1] for row in status_counts}

    return {
        "total_users": total_users,
        "total_applications": total_apps,
        "pending_applications": pending_apps,
        "approved_applications": approved_apps,
        "rejected_applications": rejected_apps,
        "loan_type_distribution": type_stats,
        "status_distribution": status_stats
    }

@router.get("/applications")
def list_all_applications(
    status: Optional[str] = None,
    search: Optional[str] = None,
    page: int = Query(1, ge=1),
    page_size: int = Query(10, ge=1, le=100),
    db: Session = Depends(get_db)
):
    query = db.query(LoanApplication)

    if status and status != "All":
        query = query.filter(LoanApplication.status == status)

    if search:
        query = query.filter(LoanApplication.full_name.ilike(f"%{search}%"))

    total_count = query.count()
    
    # Order by date descending
    applications = query.order_by(LoanApplication.created_at.desc())\
                        .offset((page - 1) * page_size)\
                        .limit(page_size)\
                        .all()

    total_pages = (total_count + page_size - 1) // page_size

    # Return structure with items and metadata
    return {
        "items": applications,
        "metadata": {
            "total_count": total_count,
            "page": page,
            "page_size": page_size,
            "total_pages": total_pages
        }
    }

@router.post("/documents/{doc_id}/verify")
def verify_document(
    doc_id: int,
    payload: DocumentVerify,
    current_admin: User = Depends(get_current_admin),
    db: Session = Depends(get_db)
):
    doc = db.query(Document).filter(Document.id == doc_id).first()
    if not doc:
        raise HTTPException(status_code=404, detail="Document not found")

    app = db.query(LoanApplication).filter(LoanApplication.id == doc.application_id).first()
    if not app:
        raise HTTPException(status_code=404, detail="Associated loan application not found")

    doc.is_verified = payload.is_verified
    doc.verified_at = datetime.datetime.utcnow()
    doc.remarks = payload.remarks

    # Log in timeline
    status_label = "VALID" if payload.is_verified else "INVALID"
    timeline_desc = f"Document '{doc.doc_type}' verified as {status_label} by Admin."
    if payload.remarks:
        timeline_desc += f" Reason: {payload.remarks}"

    db_timeline = ApplicationTimeline(
        application_id=app.id,
        status=app.status,
        description=timeline_desc
    )
    db.add(db_timeline)

    # Log admin remark
    if payload.remarks:
        db_remark = AdminRemark(
            application_id=app.id,
            admin_id=current_admin.id,
            remark=f"[Doc: {doc.doc_type}] {payload.remarks}"
        )
        db.add(db_remark)

    # Notify applicant
    db_notification = Notification(
        user_id=app.user_id,
        message=f"Your uploaded document '{doc.doc_type}' has been marked {status_label.lower()} by the administrator."
    )
    db.add(db_notification)

    db.commit()
    db.refresh(doc)
    return {"message": f"Document marked as {'verified' if payload.is_verified else 'invalid'}.", "document": doc}

@router.post("/applications/{app_id}/verify-asset")
def verify_asset(
    app_id: int,
    payload: AdminRemarkCreate,
    current_admin: User = Depends(get_current_admin),
    db: Session = Depends(get_db)
):
    app = db.query(LoanApplication).filter(LoanApplication.id == app_id).first()
    if not app:
        raise HTTPException(status_code=404, detail="Loan application not found")

    # Add audit log
    db_timeline = ApplicationTimeline(
        application_id=app_id,
        status=app.status,
        description=f"Asset verification performed. Remarks: {payload.remark}"
    )
    db.add(db_timeline)

    # Add admin remark
    db_remark = AdminRemark(
        application_id=app_id,
        admin_id=current_admin.id,
        remark=f"[Asset Verification] {payload.remark}"
    )
    db.add(db_remark)

    # Notify applicant
    db_notification = Notification(
        user_id=app.user_id,
        message=f"Collateral asset details for your loan application #{app_id} have been verified. Remarks: {payload.remark}"
    )
    db.add(db_notification)

    db.commit()
    return {"message": "Asset verification recorded successfully."}

@router.post("/applications/{app_id}/update-status")
def update_application_status(
    app_id: int,
    status_val: str = Query(..., description="Target status"), # Documents Under Review, Asset Verification, Under Review, Approved, Rejected
    payload: Optional[AdminRemarkCreate] = None,
    current_admin: User = Depends(get_current_admin),
    db: Session = Depends(get_db)
):
    app = db.query(LoanApplication).filter(LoanApplication.id == app_id).first()
    if not app:
        raise HTTPException(status_code=404, detail="Loan application not found")

    old_status = app.status
    app.status = status_val
    app.updated_at = datetime.datetime.utcnow()

    # Log in timeline
    timeline_desc = f"Application status updated from '{old_status}' to '{status_val}'."
    if payload and payload.remark:
        timeline_desc += f" Remarks: {payload.remark}"

    db_timeline = ApplicationTimeline(
        application_id=app_id,
        status=status_val,
        description=timeline_desc
    )
    db.add(db_timeline)

    # Log admin remark
    if payload and payload.remark:
        db_remark = AdminRemark(
            application_id=app_id,
            admin_id=current_admin.id,
            remark=f"[Status Update to {status_val}] {payload.remark}"
        )
        db.add(db_remark)

    # Notify applicant
    db_notification = Notification(
        user_id=app.user_id,
        message=f"Your loan application #{app_id} status has been updated to: '{status_val}'."
    )
    db.add(db_notification)

    db.commit()
    return {"message": f"Application status updated to {status_val} successfully."}

@router.post("/ml/upload-dataset")
def upload_dataset(file: UploadFile = File(...), db: Session = Depends(get_db)):
    # Verify file is CSV
    if not file.filename.endswith('.csv'):
        raise HTTPException(status_code=400, detail="Only CSV files are allowed")
    
    # Save the file temporarily
    temp_dir = os.path.join(settings.UPLOAD_DIR, "temp_datasets")
    os.makedirs(temp_dir, exist_ok=True)
    temp_path = os.path.join(temp_dir, file.filename)
    
    try:
        with open(temp_path, "wb") as buffer:
            shutil.copyfileobj(file.file, buffer)
            
        # Parse statistics from CSV using pandas
        import pandas as pd
        df = pd.read_csv(temp_path)
        df.columns = df.columns.str.strip()
        for col in df.select_dtypes(include=['object']).columns:
            df[col] = df[col].str.strip()
            
        total_records = len(df)
        approved_count = int(df['loan_status'].map(lambda x: 1 if str(x).strip() == 'Approved' else 0).sum())
        rejected_count = total_records - approved_count
        
        avg_cibil = float(df['cibil_score'].mean()) if 'cibil_score' in df.columns else 0.0
        avg_income = float(df['income_annum'].mean()) if 'income_annum' in df.columns else 0.0
        
        # Save dataset to models folder
        from backend.services.ml_service import MODEL_DIR
        os.makedirs(MODEL_DIR, exist_ok=True)
        dataset_dest = os.path.join(MODEL_DIR, "training_dataset.csv")
        shutil.copyfile(temp_path, dataset_dest)
        
        return {
            "total_records": total_records,
            "approved_count": approved_count,
            "rejected_count": rejected_count,
            "approved_percentage": round((approved_count / total_records) * 100, 2) if total_records > 0 else 0,
            "rejected_percentage": round((rejected_count / total_records) * 100, 2) if total_records > 0 else 0,
            "avg_cibil": round(avg_cibil, 2),
            "avg_income": round(avg_income, 2),
            "file_name": file.filename
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to parse CSV: {str(e)}")
    finally:
        if os.path.exists(temp_path):
            os.remove(temp_path)

@router.post("/ml/train")
def train_model():
    model_dir = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "ml_models")
    dataset_dest = os.path.join(model_dir, "training_dataset.csv")
    
    # Fallback to default user dataset if admin has not uploaded a custom one yet
    if not os.path.exists(dataset_dest):
        from backend.services.ml_service import DEFAULT_DATASET_PATH
        if os.path.exists(DEFAULT_DATASET_PATH):
            dataset_dest = DEFAULT_DATASET_PATH
        else:
            raise HTTPException(status_code=400, detail="No dataset uploaded and default dataset not found. Please upload a dataset first.")
            
    try:
        from backend.services.ml_service import train_model_pipeline
        metrics = train_model_pipeline(dataset_dest)
        return metrics
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to train ML models: {str(e)}")

@router.get("/ml/status")
def get_ml_status():
    model_dir = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "ml_models")
    dataset_dest = os.path.join(model_dir, "training_dataset.csv")
    has_uploaded = os.path.exists(dataset_dest)
    
    from backend.services.ml_service import get_model_status
    status_info = get_model_status()
    status_info["has_custom_dataset"] = has_uploaded
    
    # Try to load feature importances if trained
    if status_info.get("trained"):
        try:
            import pickle
            from backend.services.ml_service import CLASSIFIER_PATH
            with open(CLASSIFIER_PATH, "rb") as f:
                clf = pickle.load(f)
            feature_cols = [
                'no_of_dependents', 'education_encoded', 'self_employed_encoded',
                'income_annum', 'loan_amount', 'loan_term', 'cibil_score',
                'residential_assets_value', 'commercial_assets_value',
                'luxury_assets_value', 'bank_asset_value'
            ]
            importances = clf.feature_importances_
            feature_importances = {feature_cols[i]: float(importances[i]) for i in range(len(feature_cols))}
            status_info["feature_importances"] = feature_importances
        except Exception:
            pass
            
    return status_info
