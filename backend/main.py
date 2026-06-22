import os
from fastapi import FastAPI, Depends, HTTPException, status
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse
from sqlalchemy.orm import Session
from backend.config import settings
from backend.database import get_db
from backend.models import User, Document, LoanApplication
from backend.auth import get_current_user
from backend.routers import auth, applications, admin, notifications

app = FastAPI(
    title="Loan Approval Management System API",
    description="Backend API for Loan Approval Tracking and Management",
    version="1.0.0"
)

# CORS Middleware setup
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://localhost:5174",
        "http://localhost:5175",
        "http://localhost:3000",
        "http://127.0.0.1:5173",
        "http://127.0.0.1:5174",
        "http://127.0.0.1:5175"
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Register routers
app.include_router(auth.router)
app.include_router(applications.router)
app.include_router(admin.router)
app.include_router(notifications.router)

@app.get("/")
def read_root():
    return {"message": "Welcome to the Loan Approval Management System API. Explore /docs for OpenAPI specs."}

# Secure Document Download Endpoint
@app.get("/api/documents/download/{filename}", tags=["Documents"])
def download_file(
    filename: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    # Find document in database
    doc = db.query(Document).filter(Document.file_path == filename).first()
    if not doc:
        raise HTTPException(status_code=404, detail="File metadata not found in database")

    # Authorize: Admin can access all, user can access only if it's their application
    app_record = db.query(LoanApplication).filter(LoanApplication.id == doc.application_id).first()
    if not app_record:
        raise HTTPException(status_code=404, detail="Associated loan application not found")
        
    if app_record.user_id != current_user.id and current_user.role != "admin":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You are not authorized to download this file"
        )

    file_path = os.path.join(settings.UPLOAD_DIR, filename)
    if not os.path.exists(file_path):
        raise HTTPException(status_code=404, detail="Physical file not found on disk")

    # Select media type
    media_type = "application/octet-stream"
    if filename.lower().endswith(".pdf"):
        media_type = "application/pdf"
    elif filename.lower().endswith(".png"):
        media_type = "image/png"
    elif filename.lower().endswith((".jpg", ".jpeg")):
        media_type = "image/jpeg"

    return FileResponse(path=file_path, media_type=media_type, filename=doc.file_name)
