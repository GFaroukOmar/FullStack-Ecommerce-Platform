from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import List, Optional
from pydantic import BaseModel
from database import get_db
from models import Category,Media

router = APIRouter(prefix="/categories", tags=["Categories"])

# --- Schemas ---
class CategoryCreate(BaseModel):
    categoryName: str
    mediaId: Optional[int] = None
    parentId: Optional[int] = None

class CategoryRead(BaseModel):
    categoryId: int
    categoryName: str
    media_id:Optional[int] = None
    altText: Optional[str]
    parentId: Optional[int]

    class Config:
        orm_mode = True

class CategoryUpdate(BaseModel):
    categoryName: Optional[str] = None
    mediaId: Optional[int] = None
    parentId: Optional[int] = None

# --- Create Category ---
# @router.post("/"  , response_model=CategoryRead)
@router.post("/")
def create_category(category: CategoryCreate, db: Session = Depends(get_db)):
    # optional: validate parent category exists if given
    if category.parentId:
        parent = db.query(Category).filter(Category.category_id == category.parentId).first()
        if not parent:
            raise HTTPException(status_code=404, detail=f"Parent category with ID {category.parentId} not found")
    if category.mediaId is not None:
        media = db.query(Media).filter(Media.media_id == category.mediaId).first()
        if not media:
            raise HTTPException(status_code=404, detail=f"Media with ID {category.mediaId} not found")
        
    db_category = Category(
        category_name=category.categoryName,
        media_id=category.mediaId,
        parent_id=category.parentId
    )
    db.add(db_category)
    db.commit()
    db.refresh(db_category)
    return db_category


# --- Read all categories ---
# @router.get("/", response_model=List[CategoryRead])
@router.get("/")
def get_categories(db: Session = Depends(get_db)):
    all_categories = db.query(Category).all()

    # Only top-level categories
    top_categories = [cat for cat in all_categories if cat.parent_id is None]

    # Attach direct children
    result = []
    for parent in top_categories:
        subcategories = [
            {
                "category_id": child.category_id,
                "category_name": child.category_name,
                "parent_id": child.parent_id,
                "subcategories": [],  # no deeper nesting
                "media_id": child.media_id,
                
            }
            for child in all_categories if child.parent_id == parent.category_id
        ]

        result.append({
            "category_id": parent.category_id,
            "category_name": parent.category_name,
            "parent_id": parent.parent_id,
            "subcategories": subcategories,
            "media_id": parent.media_id,
        })

    return result

# --- Read single category ---
@router.get("/{category_id}", response_model=CategoryRead)
def get_category(category_id: int, db: Session = Depends(get_db)):
    category = db.query(Category).filter(Category.category_id == category_id).first()
    if not category:
        raise HTTPException(status_code=404, detail=f"Category with ID {category_id} not found")
    return category


# --- Delete category ---
@router.delete("/{category_id}", status_code=204)
def delete_category(category_id: int, db: Session = Depends(get_db)):
    category = db.query(Category).filter(Category.category_id == category_id).first()
    if not category:
        raise HTTPException(status_code=404, detail=f"Category with ID {category_id} not found")
    db.delete(category)
    db.commit()
    return None


@router.put("/{category_id}")
def update_category(category_id: int, category_update: CategoryUpdate, db: Session = Depends(get_db)):
    category = db.query(Category).filter(Category.category_id == category_id).first()
    if not category:
        raise HTTPException(status_code=404, detail=f"Category with ID {category_id} not found")

    # Validate parent category
    if category_update.parentId is not None:
        if category_update.parentId == category_id:
            raise HTTPException(status_code=400, detail="A category cannot be its own parent")
        parent = db.query(Category).filter(Category.category_id == category_update.parentId).first()
        if not parent:
            raise HTTPException(status_code=404, detail=f"Parent category with ID {category_update.parentId} not found")
        category.parent_id = category_update.parentId

    # Validate media
    if category_update.mediaId is not None:
        media = db.query(Media).filter(Media.media_id == category_update.mediaId).first()
        if not media:
            raise HTTPException(status_code=404, detail=f"Media with ID {category_update.mediaId} not found")
        category.media_id = category_update.mediaId
        
    # Update name
    if category_update.categoryName is not None:
        category.category_name = category_update.categoryName

    db.commit()
    db.refresh(category)
    return category