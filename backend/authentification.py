import secrets

from fastapi import HTTPException, status, Depends
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from datetime import datetime, timedelta
from sqlalchemy.orm import Session,joinedload

import models
from database import get_db
import jwt   # Import pyjwt for JWT handling

from typing import Optional
from models import User
# JWT configuration
SECRET_KEY = "my_secret_password"
ALGORITHM = "HS256"
ACCESS_TOKEN_EXPIRE_MINUTES = 30

admin_http_bearer = HTTPBearer(scheme_name="Admin Token")
user_http_bearer = HTTPBearer(scheme_name="User Token")
optional_user_bearer = HTTPBearer(scheme_name="Optional User Token", auto_error=False)



def create_access_token(data: dict, expires_delta: Optional[timedelta] = None):
    to_encode = data.copy()
    if expires_delta:
        expire = datetime.now() + expires_delta
    else:
        expire = datetime.now() + timedelta(minutes=10000000)
    to_encode.update({"exp": expire})
    return jwt.encode(to_encode, SECRET_KEY, algorithm=ALGORITHM)


def decode_access_token(token: str):
    try:
        payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
        print(payload)
        return payload
    except jwt.ExpiredSignatureError:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Token expired")
    except jwt.InvalidTokenError:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid token")




def is_user(credentials: HTTPAuthorizationCredentials = Depends(user_http_bearer)):
    token = credentials.credentials
    payload = decode_access_token(token)
    if payload["role"] == "user":
        return True
    raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="UNAUTHORIZED:NOT CLIENT")


def get_user(credentials: HTTPAuthorizationCredentials = Depends(user_http_bearer), db:Session = Depends(get_db)):
    
    token = credentials.credentials
    payload = decode_access_token(token)
    if payload["role"] == "user":
        user = db.query(User).filter(payload["user_id"] == User.user_id).first()
        if user:
            return user
    
    raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="UNAUTHORIZED:NOT CLIENT")

def get_optional_user(credentials: HTTPAuthorizationCredentials = Depends(optional_user_bearer), db:Session = Depends(get_db)):
    if not credentials:
        return None
    token = credentials.credentials
    payload = decode_access_token(token)
    if payload["role"] == "user":
        return db.query(User).filter(payload["user_id"] == User.user_id).first()
        # return db.query(User).filter(payload["user_id"] == User.user_id).options(joinedload(User.wishlist)).first()
    raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="UNAUTHORIZED:NOT CLIENT")


def generate_verification_code():
    return str(secrets.randbelow(10**6)).zfill(6)