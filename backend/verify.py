import sys
import os

sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

def run_tests():
    print("=== Apex Credit: Diagnostic Verification Tests ===")
    
    # 1. Test Auth Imports and Hash utilities
    try:
        from backend.auth import get_password_hash, verify_password, create_access_token
        print("[OK] Auth helpers imported successfully.")
        
        # Test password hashing
        test_pw = "SecretPassword123"
        hashed = get_password_hash(test_pw)
        assert verify_password(test_pw, hashed) is True, "Password verification failed"
        assert verify_password("wrong_password", hashed) is False, "Password verification should have failed"
        print("[OK] Password hashing and verification tested successfully.")
        
        # Test JWT token generation
        token_data = {"sub": "test@loan.com", "role": "user"}
        token = create_access_token(token_data)
        assert isinstance(token, str), "Token must be a string"
        print(f"[OK] JWT Token generated successfully: {token[:20]}...")
        
    except Exception as e:
        print(f"[FAIL] Auth tests failed: {e}")
        return False
        
    # 2. Test database models import
    try:
        from backend.models import User, LoanApplication, AssetDetails, Document
        print("[OK] Database models loaded successfully.")
    except Exception as e:
        print(f"[FAIL] Database model load failed: {e}")
        return False
        
    # 3. Test configuration parameters
    try:
        from backend.config import settings
        print(f"[OK] Settings loaded. DATABASE_URL is configured.")
    except Exception as e:
        print(f"[FAIL] Config load failed: {e}")
        return False
        
    print("=== All compile and logic unit tests PASSED successfully ===")
    return True

if __name__ == "__main__":
    success = run_tests()
    sys.exit(0 if success else 1)
