import sys
import os
from sqlalchemy import create_engine, text
from sqlalchemy.orm import sessionmaker

# Set python path to current root to import backend correctly
sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from backend.config import settings
from backend.database import Base, engine
from backend.models import User
from backend.auth import get_password_hash

def ensure_database_exists():
    # Parse DATABASE_URL to connect to the default 'postgres' database first
    db_url = settings.DATABASE_URL
    
    # We will temporarily replace the target DB name with 'postgres' in the connection URL
    # to run the CREATE DATABASE query
    try:
        if "/loan_approval_db" in db_url:
            base_url, db_name = db_url.rsplit("/", 1)
            temp_url = f"{base_url}/postgres"
            
            print(f"Connecting to default database to verify/create '{db_name}'...")
            temp_engine = create_engine(temp_url, isolation_level="AUTOCOMMIT")
            
            with temp_engine.connect() as conn:
                # Check if target db exists
                result = conn.execute(text(f"SELECT 1 FROM pg_database WHERE datname='{db_name}'"))
                exists = result.scalar()
                
                if not exists:
                    print(f"Database '{db_name}' does not exist. Creating...")
                    conn.execute(text(f"CREATE DATABASE {db_name}"))
                    print(f"Database '{db_name}' created successfully!")
                else:
                    print(f"Database '{db_name}' already exists.")
            temp_engine.dispose()
    except Exception as e:
        print(f"Note: Autocreate database failed ({e}). Proceeding to connect directly...", file=sys.stderr)

def init_db():
    ensure_database_exists()
    
    print("Creating all tables in PostgreSQL database...")
    Base.metadata.create_all(bind=engine)
    
    # Create default Admin and User if not exist
    Session = sessionmaker(bind=engine)
    db = Session()
    
    try:
        # Check if admin exists
        admin = db.query(User).filter(User.email == "admin@loan.com").first()
        if not admin:
            print("Seeding default admin...")
            admin_user = User(
                name="System Admin",
                email="admin@loan.com",
                mobile="9876543210",
                password_hash=get_password_hash("AdminPassword123"),
                role="admin"
            )
            db.add(admin_user)
            
        # Check if test user exists
        user = db.query(User).filter(User.email == "john@loan.com").first()
        if not user:
            print("Seeding default test user...")
            test_user = User(
                name="John Doe",
                email="john@loan.com",
                mobile="9988776655",
                password_hash=get_password_hash("UserPassword123"),
                role="user"
            )
            db.add(test_user)
            
        db.commit()
        print("Database initialized and seeded successfully!")
    except Exception as e:
        db.rollback()
        print(f"Failed to seed database: {e}")
    finally:
        db.close()

if __name__ == "__main__":
    init_db()
