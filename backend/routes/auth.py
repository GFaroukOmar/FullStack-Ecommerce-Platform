from authentification import create_access_token
from fastapi import APIRouter, Depends,Query
from sqlalchemy.orm import joinedload
from sqlalchemy import or_, and_, func
from database import get_db
from models import *
from pydantic import BaseModel, EmailStr
from sqlalchemy.orm import selectinload
from utils import *
from sqlalchemy.orm import Session
from typing import Optional,List
from authentification import get_user


router = APIRouter(prefix="/auth")
class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"

class TokenRequest(BaseModel):
    email: str
    password: str

@router.post("/token")
def login_for_access_token(tokenRequest: TokenRequest , db: Session = Depends(get_db)):
    user = db.query(User).filter(User.email == tokenRequest.email).first()
    if not user:
        raise HTTPException(status_code=400, detail="Incorrect email")
    if user.password_hash != tokenRequest.password:
        raise HTTPException(status_code=400, detail="Incorrect  password")
    # if not user or not verify_password(tokenRequest.password, user.hashed_password):
        # raise HTTPException(status_code=400, detail="Incorrect email or password")
    
    access_token = create_access_token(data={"sub": user.user_id, "role": "user", "user_id": user.user_id})
    return TokenResponse(access_token=access_token)

