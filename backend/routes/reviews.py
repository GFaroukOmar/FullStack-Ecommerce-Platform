from typing import List, Optional
from fastapi.encoders import jsonable_encoder
from fastapi import APIRouter, Depends, HTTPException,Query
from sqlalchemy.orm import Session
from models import *
from database import get_db
from pydantic import BaseModel,Field
from fastapi.security import HTTPBearer,HTTPAuthorizationCredentials
from authentification import decode_access_token
from authentification import get_user, get_optional_user

router = APIRouter(prefix="/reviews")

# review creation for verified guests
class GuestReviewCreate(BaseModel):
    product_id: int
    rating: int = Field(..., ge=1, le=5)
    comment: Optional[str] = None   

class UserReviewCreate(BaseModel):
    product_id: int
    order_id:str
    rating: int = Field(..., ge=1, le=5)
    comment: Optional[str] = None   

guest_review_bearer = HTTPBearer(scheme_name="Optional User Token", auto_error=False)

def create_guest_review_token(order_id: str, guest_email: str):
    from authentification import create_access_token
    data = {
        "type": "guest_review",        
        "order_id": order_id,
        "guest_email": guest_email
    }
    token = create_access_token(data)
    return token


@router.post("/guest-review")
def create_guest_review(
    reviews: List[GuestReviewCreate], 
    db: Session = Depends(get_db),
    cridentials :HTTPAuthorizationCredentials = Depends(guest_review_bearer)
):
    token = cridentials.credentials
    payload = decode_access_token(token)
    if payload.get("type") != "guest_review":
        raise HTTPException(status_code=401, detail="Invalid token: not a guest review token")    

    # find order by email and order_id from token
    order = db.query(Order).filter(
        Order.order_id == payload["order_id"],
        Order.email == payload["guest_email"]
    ).first()
    if not order:
        raise HTTPException(status_code=404, detail="Order not found for this guest email")
    # verified before sending the token extra check
    if order.order_status != "delivered":
        raise HTTPException(status_code=400, detail="Cannot review before order is delivered")
    
    order_product_ids = {item.product_id for item in order.items}
    created_reviews = []
    for review in reviews:
        product = db.query(Product).filter(Product.product_id == review.product_id).first()
        if not product or product.product_id not in order_product_ids:
            continue

        # prevent duplicate guest review
        existing = db.query(Review).filter_by(
            product_id=review.product_id,
            order_id=order.order_id,
            # guest_email=payload["guest_email"]
        ).first()
        if existing:
            raise HTTPException(status_code=400, detail=f"Review for product ID {review.product_id} already exists for this order")
            # continue

        db_review = Review(
            product_id=review.product_id,
            user_id=None,            
            rating=review.rating,
            comment=review.comment,
            order_id=order.order_id,
            # reviwer_name=order.first_name + " " + order.last_name,
        )
        db.add(db_review)
        created_reviews.append(db_review)

    db.commit()
    return {"success": True, "reviews": [r.review_id for r in created_reviews]}

class NewReviewCreate(BaseModel):
    productId:int
    reviewTitle:str
    comment:str
    rating:int

@router.post("/user-review")
def create_user_review(review:NewReviewCreate,user:User=Depends(get_user),db:Session=Depends(get_db)):
    db_review = Review(
        product_id=review.productId,
        user_id=user.user_id,
        rating=review.rating,
        title=review.reviewTitle,
        comment=review.comment,
        
    )
    db.add(db_review)
    db.commit()
    return db_review

class ReviewUpdate(BaseModel):
    rating:Optional[str]= Field(None, ge=1, le=5)
    comment: Optional[str] = None

@router.put("/{review_id}")
def update_review(
    review_id: int,
    review_update: ReviewUpdate,   # or a Pydantic schema (e.g., ReviewUpdate)
    db: Session = Depends(get_db),
    user:User = Depends(get_user)
):
    review = db.query(Review).filter(Review.review_id == review_id).first()
    if not review:
        raise HTTPException(status_code=404, detail="Review not found")

    # ✅ check ownership
    if review.user_id != user.user_id:
        raise HTTPException(status_code=403, detail="Not allowed")

    # Update fields
    if review_update.rating:
        review.rating = review_update.rating
    if review_update.comment:
        review.comment = review_update.comment

    db.commit()
    db.refresh(review)
    return review


# 🗑️ Delete review
@router.delete("/{review_id}")
def delete_review(
    review_id: int,
    db: Session = Depends(get_db),
    user:User = Depends(get_user)
):
    review = db.query(Review).filter(Review.review_id == review_id).first()
    if not review:
        raise HTTPException(status_code=404, detail="Review not found")

    # ✅ ownership check
    if review.user_id != user.user_id:
        raise HTTPException(status_code=403, detail="Not allowed")

    db.delete(review)
    db.commit()
    return {"detail": "Review deleted successfully"}

@router.delete("/{review_id}/vote")
def delete_vote(review_id:int,db: Session = Depends(get_db),
    user:User= Depends(get_user)):
    review = db.query(Review).filter(Review.review_id == review_id).first()
    if not review:
        raise HTTPException(status_code=404, detail="Review not found")
    vote = db.query(ReviewVote).filter(
        ReviewVote.review_id == review_id,
        ReviewVote.user_id == user.user_id
    ).first()
    if not vote:
        return HTTPException(404,detail="vote not found !")
    db.delete(vote) 
    db.commit()
    return {"detail": "Vote deleted"}

@router.post("/{review_id}/vote")
def vote_review(
    review_id: int,
    is_helpful: bool,
    db: Session = Depends(get_db),
    user:User= Depends(get_user),
):
    review = db.query(Review).filter(Review.review_id == review_id).first()
    if not review:
        raise HTTPException(status_code=404, detail="Review not found")

    vote = db.query(ReviewVote).filter(
        ReviewVote.review_id == review_id,
        ReviewVote.user_id == user.user_id
    ).first()
    
    if vote:
        # Update existing vote
        vote.is_helpful = is_helpful
    else:
        # New vote
        vote = ReviewVote(
            review_id=review_id,
            user_id=user.user_id,
            is_helpful=is_helpful
        )
        db.add(vote)

    db.commit()
    return {"detail": "Vote recorded"}


@router.get("/product/{product_id}")
def get_product_reviews(product_id:int,offset: int = Query(0, ge=0),limit: int = Query(25, ge=1, le=100),db: Session = Depends(get_db), user:User = Depends(get_optional_user)):
    reviews = db.query(Review).filter(Review.product_id==product_id).offset(offset).limit(limit).all()
    dict_reviews = []

    for review in reviews:
        helpful_count = (
            db.query(func.count())
            .select_from(ReviewVote)
            .filter(ReviewVote.review_id == review.review_id, ReviewVote.is_helpful == True)
            .scalar())
        not_helpful_count = (
        db.query(func.count())
        .select_from(ReviewVote)
        .filter(ReviewVote.review_id == review.review_id, ReviewVote.is_helpful == False)
        .scalar())

        author_name= "unkown"
        if review.user_id:
            author = db.query(User).filter(User.user_id==review.user_id).first()
            if author:
                author_name = author.first_name
        elif review.order_id:
            order = db.query(Order).filter(Order.order_id==review.order_id).first()
            if order:
                author_name=order.first_name
        is_helpful=None
        if user:
            user_review_vote = db.query(ReviewVote).filter(ReviewVote.review_id==review.review_id,ReviewVote.user_id==user.user_id).first()
            if user_review_vote:
                is_helpful=user_review_vote.is_helpful
        dict_reviews.append({
                "review_id":review.review_id,
                "author":author_name,
                "rating":review.rating,
                "is_helpful":is_helpful,
                "comment":review.comment,
                "title":None,                    
                "created_at":review.created_at,
                "title":review.title,
                "is_helpful_counter":helpful_count,
                "is_not_helpful_counter":not_helpful_count,
            })
    return dict_reviews