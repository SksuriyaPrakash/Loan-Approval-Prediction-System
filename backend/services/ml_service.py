import os
import pickle
import pandas as pd
import numpy as np
from sklearn.ensemble import RandomForestClassifier, RandomForestRegressor
from sklearn.model_selection import train_test_split

MODEL_DIR = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "ml_models")
CLASSIFIER_PATH = os.path.join(MODEL_DIR, "loan_classifier.pkl")
REGRESSOR_PATH = os.path.join(MODEL_DIR, "loan_regressor.pkl")
DEFAULT_DATASET_PATH = r"C:\Users\DELL\Downloads\archive\loan_approval_dataset.csv"

def init_ml_models():
    """Initializes models by training on default dataset if models don't exist and dataset is accessible."""
    if not os.path.exists(CLASSIFIER_PATH) or not os.path.exists(REGRESSOR_PATH):
        if os.path.exists(DEFAULT_DATASET_PATH):
            print("Trained models not found. Auto-training on default dataset...")
            train_model_pipeline(DEFAULT_DATASET_PATH)
        else:
            print("Trained models not found and default dataset is not accessible. Model predictions will be inactive until a dataset is uploaded.")

def train_model_pipeline(csv_path: str) -> dict:
    """
    Trains a RandomForestClassifier for loan approval and a RandomForestRegressor for recommended limit.
    Saves models and returns performance metrics.
    """
    os.makedirs(MODEL_DIR, exist_ok=True)
    
    # 1. Load and clean dataset
    df = pd.read_csv(csv_path)
    df.columns = df.columns.str.strip()
    
    # Strip string values
    for col in df.select_dtypes(include=['object']).columns:
        df[col] = df[col].str.strip()
        
    # 2. Preprocessing
    # Map binary features
    df['education_encoded'] = df['education'].map({'Graduate': 1, 'Not Graduate': 0}).fillna(0)
    df['self_employed_encoded'] = df['self_employed'].map({'Yes': 1, 'No': 0}).fillna(0)
    df['loan_status_encoded'] = df['loan_status'].map({'Approved': 1, 'Rejected': 0}).fillna(0)
    
    feature_cols = [
        'no_of_dependents', 'education_encoded', 'self_employed_encoded',
        'income_annum', 'loan_amount', 'loan_term', 'cibil_score',
        'residential_assets_value', 'commercial_assets_value',
        'luxury_assets_value', 'bank_asset_value'
    ]
    
    X = df[feature_cols]
    y_cls = df['loan_status_encoded']
    
    # Train Classification model (Approved/Rejected)
    X_train_cls, X_test_cls, y_train_cls, y_test_cls = train_test_split(X, y_cls, test_size=0.2, random_state=42)
    clf = RandomForestClassifier(n_estimators=100, random_state=42)
    clf.fit(X_train_cls, y_train_cls)
    cls_accuracy = clf.score(X_test_cls, y_test_cls)
    
    # Train Regression model (Max loan amount approved)
    # Train only on historical approved cases to learn what loan amounts are typically approved
    df_approved = df[df['loan_status_encoded'] == 1]
    
    reg_feature_cols = [
        'no_of_dependents', 'education_encoded', 'self_employed_encoded',
        'income_annum', 'loan_term', 'cibil_score',
        'residential_assets_value', 'commercial_assets_value',
        'luxury_assets_value', 'bank_asset_value'
    ]
    
    X_reg = df_approved[reg_feature_cols]
    y_reg = df_approved['loan_amount']
    
    X_train_reg, X_test_reg, y_train_reg, y_test_reg = train_test_split(X_reg, y_reg, test_size=0.2, random_state=42)
    reg = RandomForestRegressor(n_estimators=100, random_state=42)
    reg.fit(X_train_reg, y_train_reg)
    reg_r2 = reg.score(X_test_reg, y_test_reg)
    
    # 3. Save model binaries
    with open(CLASSIFIER_PATH, "wb") as f:
        pickle.dump(clf, f)
    with open(REGRESSOR_PATH, "wb") as f:
        pickle.dump(reg, f)
        
    # Get feature importances
    importances = clf.feature_importances_
    features_importance = {feature_cols[i]: float(importances[i]) for i in range(len(feature_cols))}
    
    # Summarize stats
    total_records = len(df)
    approved_count = int(df['loan_status_encoded'].sum())
    rejected_count = total_records - approved_count
    
    return {
        "status": "success",
        "total_records": total_records,
        "approved_percentage": round((approved_count / total_records) * 100, 2),
        "rejected_percentage": round((rejected_count / total_records) * 100, 2),
        "classifier_accuracy": round(cls_accuracy * 100, 2),
        "regressor_r2": round(reg_r2, 4),
        "feature_importances": features_importance
    }

def get_model_status() -> dict:
    """Returns metadata about the currently trained models."""
    if not os.path.exists(CLASSIFIER_PATH) or not os.path.exists(REGRESSOR_PATH):
        return {"trained": False}
        
    try:
        with open(CLASSIFIER_PATH, "rb") as f:
            clf = pickle.load(f)
        return {
            "trained": True,
            "n_estimators": clf.n_estimators,
            "classes": [int(c) for c in clf.classes_]
        }
    except Exception as e:
        return {"trained": False, "error": str(e)}

def predict_loan_application(
    no_of_dependents: int,
    education: str,
    self_employed: str,
    monthly_salary: float,
    requested_amount: float,
    tenure_years: int,
    cibil_score: int,
    res_assets: float,
    comm_assets: float,
    lux_assets: float,
    bank_assets: float
) -> dict:
    """Runs prediction on a set of user inputs using the saved Random Forest models."""
    # Ensure models are trained
    if not os.path.exists(CLASSIFIER_PATH) or not os.path.exists(REGRESSOR_PATH):
        # Try to train on default
        init_ml_models()
        if not os.path.exists(CLASSIFIER_PATH):
            return {
                "error": "ML model not trained. Please upload a dataset from the Admin panel."
            }
            
    # Load models
    with open(CLASSIFIER_PATH, "rb") as f:
        clf = pickle.load(f)
    with open(REGRESSOR_PATH, "rb") as f:
        reg = pickle.load(f)
        
    # Preprocess inputs
    edu_val = 1 if education == "Graduate" else 0
    emp_val = 1 if self_employed == "Yes" else 0
    income_annum = monthly_salary * 12.0
    loan_term_months = tenure_years * 12
    
    # Feature inputs
    clf_features = [
        [
            no_of_dependents, edu_val, emp_val, income_annum,
            requested_amount, loan_term_months, cibil_score,
            res_assets, comm_assets, lux_assets, bank_assets
        ]
    ]
    
    reg_features = [
        [
            no_of_dependents, edu_val, emp_val, income_annum,
            loan_term_months, cibil_score,
            res_assets, comm_assets, lux_assets, bank_assets
        ]
    ]
    
    # 1. Classification prediction
    pred_class = int(clf.predict(clf_features)[0]) # 1 = Approved, 0 = Rejected
    probs = clf.predict_proba(clf_features)[0] # [prob_rejected, prob_approved]
    prob_rejected = float(probs[0])
    prob_approved = float(probs[1])
    
    # 2. Regression prediction (Recommended Max Amount)
    pred_max_amount = float(reg.predict(reg_features)[0])
    
    # 3. Analyze Weak/Risk Factors
    weak_factors = []
    # Heuristic checks based on financial logic
    if cibil_score < 550:
        weak_factors.append("Critically low credit score (CIBIL below 550)")
    elif cibil_score < 650:
        weak_factors.append("Moderately low credit score (CIBIL below 650)")
        
    total_assets = res_assets + comm_assets + lux_assets + bank_assets
    if requested_amount > total_assets:
        weak_factors.append(f"High Loan-to-Asset ratio. Requested ₹{requested_amount:,.2f} exceeds total assets value ₹{total_assets:,.2f}")
        
    # Debt-to-income: approximate monthly payment
    # simple estimate: requested_amount / loan_term_months
    est_monthly_payment = requested_amount / max(loan_term_months, 1)
    if est_monthly_payment > (monthly_salary * 0.5):
        weak_factors.append(f"High Debt-to-Income. Estimated monthly repayment (₹{est_monthly_payment:,.2f}) is over 50% of monthly income (₹{monthly_salary:,.2f})")
        
    if no_of_dependents >= 4:
        weak_factors.append("High dependents count (4 or more)")
        
    if self_employed == "Yes" and cibil_score < 680:
        weak_factors.append("Self-employed status combined with sub-optimal CIBIL score")

    return {
        "predicted_status": "Approved" if pred_class == 1 else "Rejected",
        "prob_approved": round(prob_approved * 100, 2),
        "prob_rejected": round(prob_rejected * 100, 2),
        "recommended_max_amount": round(pred_max_amount, 2),
        "weak_factors": "; ".join(weak_factors) if weak_factors else "None. Strong financial profile."
    }

# Auto-initialize on import
init_ml_models()
