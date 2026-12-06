from fastapi import APIRouter, Depends, HTTPException, File, UploadFile, Form
from sqlalchemy.orm import Session
from database import get_db
from models import Media
from utils import save_media
import datetime
from pydantic import BaseModel
from typing import List, Optional   
router = APIRouter()


# class MediaBase(BaseModel):
#     url: str
#     alt_text: Optional[str] = None

# class MediaCreateResponse(MediaBase):
#     media_id: int
#     created_at: datetime

#     class Config:
#         orm_mode = True

# class MediaListResponse(MediaCreateResponse):
#     pass

# class MediaUpdateResponse(MediaCreateResponse):
#     pass

# class MediaDeleteResponse(BaseModel):
#     status: str

# @router.post("/media/upload", response_model=MediaCreateResponse)
@router.post("/media/upload")
async def upload_media(
    file: UploadFile = File(...),
    alt_text: str = Form(None),
    db: Session = Depends(get_db)
):
    file_url = await save_media(file)
    media = Media(
        url=file_url,
        alt_text=alt_text,
        created_at=datetime.datetime.utcnow()
    )
    db.add(media)
    db.commit()
    db.refresh(media)
    return media

# @router.get("/media/", response_model=List[MediaListResponse])
@router.get("/media/")
def get_all_media(db: Session = Depends(get_db)):
    return db.query(Media).all()

# @router.put("/media/{media_id}", response_model=MediaUpdateResponse)
@router.put("/media/{media_id}")
def update_media_alt(media_id: int, alt_text: str = Form(...), db: Session = Depends(get_db)):
    media = db.query(Media).filter(Media.media_id == media_id).first()
    if not media:
        raise HTTPException(404, "Media not found")
    media.alt_text = alt_text
    db.commit()
    db.refresh(media)
    return media

# @router.delete("/media/{media_id}", response_model=MediaDeleteResponse)
@router.delete("/media/{media_id}")
def delete_media(media_id: int, db: Session = Depends(get_db)):
    media = db.query(Media).filter(Media.media_id == media_id).first()
    if not media:
        raise HTTPException(404, "Media not found")
    db.delete(media)
    db.commit()
    return {"status": "deleted"}    