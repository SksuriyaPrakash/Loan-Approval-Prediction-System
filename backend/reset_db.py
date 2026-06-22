import sys
import os
from sqlalchemy import create_engine, text

# Append parent dir to python path
sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from backend.config import settings
from backend.database import Base, engine
import backend.models  # Import models to populate Base.metadata

def reset_database():
    print("=== Resetting Database Schema ===")
    
    # 1. Connect to postgres (default db) to terminate active connections
    db_url = settings.DATABASE_URL
    if "/loan_approval_db" in db_url:
        base_url, db_name = db_url.rsplit("/", 1)
        temp_url = f"{base_url}/postgres"
        print(f"Terminating active connections on '{db_name}'...")
        try:
            temp_engine = create_engine(temp_url, isolation_level="AUTOCOMMIT")
            with temp_engine.connect() as conn:
                conn.execute(text(f"""
                    SELECT pg_terminate_backend(pg_stat_activity.pid)
                    FROM pg_stat_activity
                    WHERE pg_stat_activity.datname = '{db_name}'
                      AND pid <> pg_backend_pid();
                """))
            temp_engine.dispose()
            print("Connections terminated successfully.")
        except Exception as e:
            print(f"Could not terminate connections: {e}")

    # 2. Drop and recreate tables
    try:
        print("Dropping all tables...")
        Base.metadata.drop_all(bind=engine)
        print("Tables dropped successfully.")
        
        print("Creating all tables...")
        Base.metadata.create_all(bind=engine)
        print("Tables created successfully.")
        
        # 3. Seed data
        from backend.init_db import init_db
        print("Seeding database...")
        # Since init_db will try to create database again, we can just run the seeding code directly
        from sqlalchemy.orm import sessionmaker
        from backend.models import User
        from backend.auth import get_password_hash
        
        Session = sessionmaker(bind=engine)
        db = Session()
        try:
            # Create default Admin and User if not exist
            admin = db.query(User).filter(User.email == "admin@loan.com").first()
            if not admin:
                print("Seeding admin...")
                admin_user = User(
                    name="System Admin",
                    email="admin@loan.com",
                    mobile="9876543210",
                    password_hash=get_password_hash("AdminPassword123"),
                    role="admin"
                )
                db.add(admin_user)
                
            user = db.query(User).filter(User.email == "john@loan.com").first()
            if not user:
                print("Seeding test user...")
                test_user = User(
                    name="John Doe",
                    email="john@loan.com",
                    mobile="9988776655",
                    password_hash=get_password_hash("UserPassword123"),
                    role="user"
                )
                db.add(test_user)
            db.commit()
            print("Seeding completed successfully.")
        except Exception as seed_err:
            db.rollback()
            print(f"Seeding failed: {seed_err}")
        finally:
            db.close()
            
    except Exception as e:
        print(f"Error resetting database: {e}")

if __name__ == "__main__":
    reset_database()
