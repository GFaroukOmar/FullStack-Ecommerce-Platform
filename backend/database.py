from sqlalchemy.exc import OperationalError
from sqlalchemy.orm import Session
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.ext.declarative import declarative_base


# Update the DATABASE_URL to not include a password
# DATABASE_URL = "mysql+pymysql://root@localhost/ts_ecom_db"
DATABASE_URL = "sqlite:///./ts_ecom_db.db"  # This will create the db in your current directory


# Create the SQLAlchemy engine
engine = create_engine(DATABASE_URL, echo=True)

# Session local for managing database sessions
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

# Base class for all models
Base = declarative_base()


# Function to create the database tables
class DatabaseConnectionError(Exception):
    def __init__(self, detail: str):
        self.detail = detail


def get_db() -> Session:
    db = SessionLocal()
    try:
        yield db
    except OperationalError as e:
        # Raise a custom exception if there's a connection problem
        raise DatabaseConnectionError(f"Database connection failed: {e}")
    finally:
        db.close()


def create_db():
    Base.metadata.create_all(bind=engine)
