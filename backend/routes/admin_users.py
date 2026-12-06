# routes/users.py
from fastapi import APIRouter, Depends, HTTPException, Query, BackgroundTasks
from sqlalchemy.orm import Session
from sqlalchemy import desc, func, or_, case
from typing import List, Optional, Dict, Any
import datetime
import logging
from database import get_db
from models import User, Order, Review, ReviewVote, OrderItem, Product, OrderStatus, PaymentStatus
from pydantic import BaseModel
from math import ceil

router = APIRouter(prefix="/admin/users", tags=["admin-users"])
logger = logging.getLogger(__name__)

# ========== Pydantic Models ==========
class UserBase(BaseModel):
    first_name: str
    last_name: str
    email: str

class UserCreate(UserBase):
    password: str

class UserResponse(BaseModel):
    user_id: str
    first_name: str
    last_name: str
    email: str
    receive_emails: bool
    created_at: datetime.datetime
    total_orders: int
    total_spent: float
    last_order_date: Optional[datetime.datetime] = None
    
    class Config:
        from_attributes = True

class UserStats(BaseModel):
    total_orders: int
    total_paid_orders: int
    total_spent: float
    avg_order_value: float
    last_order_date: Optional[datetime.datetime] = None
    first_order_date: Optional[datetime.datetime] = None
    order_status_breakdown: Dict[str, int]
    payment_method_breakdown: Dict[str, int]

class ReviewItem(BaseModel):
    review_id: int
    product_id: int
    product_name: str
    rating: int
    title: Optional[str] = None
    comment: Optional[str] = None
    created_at: datetime.datetime
    admin_reply: Optional[str] = None
    replied_at: Optional[datetime.datetime] = None
    helpful_votes: int
    not_helpful_votes: int

class OrderItemDetail(BaseModel):
    product_name: str
    quantity: int
    unit_price: float
    total_price: float
    variation_info: Optional[Dict[str, Any]] = None

class RecentOrder(BaseModel):
    order_id: str
    total: float
    order_status: str
    payment_status: str
    created_at: datetime.datetime
    items_count: int
    items: List[OrderItemDetail]

class UserDetailResponse(BaseModel):
    user_id: str
    first_name: str
    last_name: str
    email: str
    receive_emails: bool
    created_at: datetime.datetime
    stats: UserStats
    recent_orders: List[RecentOrder]
    reviews: List[ReviewItem]

class PaginatedResponse(BaseModel):
    users: List[UserResponse]
    total: int
    page: int
    pages: int
    limit: int

class ReviewDeleteResponse(BaseModel):
    success: bool
    message: str
    review_id: int
    deleted_at: datetime.datetime

class ReviewStatsResponse(BaseModel):
    review: ReviewItem
    statistics: Dict[str, Any]
    impact: Dict[str, Any]

class UsersSummaryResponse(BaseModel):
    summary: Dict[str, Any]
    top_spenders: List[Dict[str, Any]]
    monthly_activity: List[Dict[str, Any]]

class BulkDeleteRequest(BaseModel):
    review_ids: List[int]

class BulkDeleteResponse(BaseModel):
    success: bool
    message: str
    deleted_count: int

# ========== Helper Functions ==========
def get_user_statistics(db: Session, user_id: str) -> Dict[str, Any]:
    """Calculate comprehensive statistics for a user"""
    orders = db.query(Order).filter(Order.user_id == user_id).all()
    paid_orders = [o for o in orders if o.payment_status == PaymentStatus.paid]
    
    stats = {
        "total_orders": len(orders),
        "total_paid_orders": len(paid_orders),
        "total_spent": round(sum(o.total for o in paid_orders), 2),
        "avg_order_value": round(sum(o.total for o in paid_orders) / len(paid_orders), 2) if paid_orders else 0,
        "last_order_date": max([o.created_at for o in orders]) if orders else None,
        "first_order_date": min([o.created_at for o in orders]) if orders else None,
        "order_status_breakdown": {},
        "payment_method_breakdown": {}
    }
    
    # Order status breakdown
    for status in OrderStatus:
        count = db.query(Order).filter(
            Order.user_id == user_id,
            Order.order_status == status
        ).count()
        stats["order_status_breakdown"][status.value] = count
    
    # Payment method breakdown
    for method in ["stripe", "cod", "paypal"]:
        count = db.query(Order).filter(
            Order.user_id == user_id,
            Order.payment_method == method
        ).count()
        stats["payment_method_breakdown"][method] = count
    
    return stats

# ========== API Endpoints ==========

# GET /api/admin/users
@router.get("/", response_model=PaginatedResponse)
def get_users(
    db: Session = Depends(get_db),
    page: int = Query(1, ge=1),
    limit: int = Query(20, ge=1, le=100),
    search: Optional[str] = Query(None),
    sort_by: str = Query("created_at", regex="^(created_at|last_name|total_orders|total_spent)$"),
    sort_order: str = Query("desc", regex="^(asc|desc)$")
):
    """Get paginated list of users with statistics"""
    try:
        # Base query
        query = db.query(User)
        
        # Apply search filter
        if search:
            search_term = f"%{search}%"
            query = query.filter(
                or_(
                    User.first_name.ilike(search_term),
                    User.last_name.ilike(search_term),
                    User.email.ilike(search_term)
                )
            )
        
        # Get total count
        total = query.count()
        
        # Calculate pagination
        offset = (page - 1) * limit
        pages = ceil(total / limit) if total > 0 else 1
        
        # Apply sorting
        if sort_by == "created_at":
            order_column = User.created_at
        elif sort_by == "last_name":
            order_column = User.last_name
        else:
            order_column = User.created_at
        
        if sort_order == "desc":
            query = query.order_by(desc(order_column))
        else:
            query = query.order_by(order_column)
        
        # Get paginated users
        users = query.offset(offset).limit(limit).all()
        
        # Get statistics for each user
        user_responses = []
        for user in users:
            # Get user orders
            orders = db.query(Order).filter(
                Order.user_id == user.user_id,
                Order.payment_status == PaymentStatus.paid
            ).all()
            
            total_orders = len(orders)
            total_spent = sum(order.total for order in orders)
            last_order_date = max([order.created_at for order in orders]) if orders else None
            
            user_responses.append(UserResponse(
                user_id=user.user_id,
                first_name=user.first_name,
                last_name=user.last_name,
                email=user.email,
                receive_emails=user.receive_emails,
                created_at=user.created_at,
                total_orders=total_orders,
                total_spent=round(total_spent, 2),
                last_order_date=last_order_date
            ))
        
        # Sort by calculated fields if needed
        if sort_by == "total_orders":
            user_responses.sort(key=lambda x: x.total_orders, reverse=(sort_order == "desc"))
        elif sort_by == "total_spent":
            user_responses.sort(key=lambda x: x.total_spent, reverse=(sort_order == "desc"))
        
        return PaginatedResponse(
            users=user_responses,
            total=total,
            page=page,
            pages=pages,
            limit=limit
        )
        
    except Exception as e:
        logger.error(f"Error fetching users: {str(e)}")
        raise HTTPException(status_code=500, detail="Internal server error")

# GET /api/admin/users/{user_id}
@router.get("/{user_id}", response_model=UserDetailResponse)
def get_user_detail(user_id: str, db: Session = Depends(get_db)):
    """Get detailed information about a specific user"""
    try:
        user = db.query(User).filter(User.user_id == user_id).first()
        if not user:
            raise HTTPException(status_code=404, detail="User not found")
        
        # Get user statistics
        stats_dict = get_user_statistics(db, user_id)
        
        # Get recent orders (last 5)
        recent_orders_query = db.query(Order).filter(
            Order.user_id == user_id
        ).order_by(desc(Order.created_at)).limit(5).all()
        
        recent_orders = []
        for order in recent_orders_query:
            items = db.query(OrderItem).filter(OrderItem.order_id == order.order_id).all()
            recent_orders.append(RecentOrder(
                order_id=order.order_id,
                total=order.total,
                order_status=order.order_status.value,
                payment_status=order.payment_status.value,
                created_at=order.created_at,
                items_count=len(items),
                items=[
                    OrderItemDetail(
                        product_name=item.product_name,
                        quantity=item.quantity,
                        unit_price=item.unit_price,
                        total_price=item.total_price,
                        variation_info=item.variation_info
                    )
                    for item in items
                ]
            ))
        
        # Get user reviews with vote counts
        reviews_query = db.query(
            Review,
            Product.product_name,
            func.sum(case((ReviewVote.is_helpful == True, 1), else_=0)).label('helpful_votes'),
            func.sum(case((ReviewVote.is_helpful == False, 1), else_=0)).label('not_helpful_votes')
        ).join(Product, Review.product_id == Product.product_id
        ).outerjoin(ReviewVote, Review.review_id == ReviewVote.review_id
        ).filter(Review.user_id == user_id
        ).group_by(Review.review_id, Product.product_name
        ).order_by(desc(Review.created_at)).all()
        
        reviews = []
        for review, product_name, helpful_votes, not_helpful_votes in reviews_query:
            reviews.append(ReviewItem(
                review_id=review.review_id,
                product_id=review.product_id,
                product_name=product_name,
                rating=review.rating,
                title=review.title,
                comment=review.comment,
                created_at=review.created_at,
                admin_reply=review.admin_reply,
                replied_at=review.replied_at,
                helpful_votes=helpful_votes or 0,
                not_helpful_votes=not_helpful_votes or 0
            ))
        
        return UserDetailResponse(
            user_id=user.user_id,
            first_name=user.first_name,
            last_name=user.last_name,
            email=user.email,
            receive_emails=user.receive_emails,
            created_at=user.created_at,
            stats=UserStats(**stats_dict),
            recent_orders=recent_orders,
            reviews=reviews
        )
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error fetching user detail {user_id}: {str(e)}")
        raise HTTPException(status_code=500, detail="Internal server error")

# PUT /api/admin/users/{user_id}/email-preference
@router.put("/{user_id}/email-preference")
def update_email_preference(
    user_id: str,
    receive_emails: bool,
    db: Session = Depends(get_db)
):
    """Update user's email preference"""
    try:
        user = db.query(User).filter(User.user_id == user_id).first()
        if not user:
            raise HTTPException(status_code=404, detail="User not found")
        
        user.receive_emails = receive_emails
        db.commit()
        
        return {"message": "Email preference updated successfully", "receive_emails": receive_emails}
        
    except Exception as e:
        db.rollback()
        logger.error(f"Error updating email preference for {user_id}: {str(e)}")
        raise HTTPException(status_code=500, detail="Internal server error")

# DELETE /api/admin/users/{user_id}/review/{review_id}
@router.delete("/{user_id}/review/{review_id}", response_model=ReviewDeleteResponse)
def delete_user_review(
    user_id: str,
    review_id: int,
    db: Session = Depends(get_db)
):
    """Delete a user's review (admin action)"""
    try:
        # Verify user exists
        user = db.query(User).filter(User.user_id == user_id).first()
        if not user:
            raise HTTPException(status_code=404, detail="User not found")
        
        # Verify review exists and belongs to user
        review = db.query(Review).filter(
            Review.review_id == review_id,
            Review.user_id == user_id
        ).first()
        
        if not review:
            raise HTTPException(status_code=404, detail="Review not found")
        
        # Delete associated votes first
        db.query(ReviewVote).filter(ReviewVote.review_id == review_id).delete()
        
        # Delete the review
        db.delete(review)
        db.commit()
        
        logger.info(f"Review {review_id} deleted for user {user_id}")
        
        return ReviewDeleteResponse(
            success=True,
            message="Review deleted successfully",
            review_id=review_id,
            deleted_at=datetime.datetime.now()
        )
        
    except Exception as e:
        db.rollback()
        logger.error(f"Error deleting review {review_id}: {str(e)}")
        raise HTTPException(status_code=500, detail="Internal server error")

# POST /api/admin/users/{user_id}/review/{review_id}/reply
@router.post("/{user_id}/review/{review_id}/reply")
def reply_to_review(
    user_id: str,
    review_id: int,
    reply: str,
    db: Session = Depends(get_db)
):
    """Add admin reply to a review"""
    try:
        # Verify user exists
        user = db.query(User).filter(User.user_id == user_id).first()
        if not user:
            raise HTTPException(status_code=404, detail="User not found")
        
        # Verify review exists and belongs to user
        review = db.query(Review).filter(
            Review.review_id == review_id,
            Review.user_id == user_id
        ).first()
        
        if not review:
            raise HTTPException(status_code=404, detail="Review not found")
        
        # Update review with admin reply
        review.admin_reply = reply
        review.replied_at = datetime.datetime.now()
        db.commit()
        
        return {"message": "Reply added successfully", "admin_reply": reply}
        
    except Exception as e:
        db.rollback()
        logger.error(f"Error adding reply to review {review_id}: {str(e)}")
        raise HTTPException(status_code=500, detail="Internal server error")

# DELETE /api/admin/users/{user_id}/reviews/bulk
@router.delete("/{user_id}/reviews/bulk", response_model=BulkDeleteResponse)
def bulk_delete_user_reviews(
    user_id: str,
    request: BulkDeleteRequest,
    db: Session = Depends(get_db)
):
    """Bulk delete multiple reviews for a user"""
    try:
        # Verify user exists
        user = db.query(User).filter(User.user_id == user_id).first()
        if not user:
            raise HTTPException(status_code=404, detail="User not found")
        
        if not request.review_ids:
            raise HTTPException(status_code=400, detail="No review IDs provided")
        
        # Verify all reviews belong to this user
        reviews = db.query(Review).filter(
            Review.review_id.in_(request.review_ids),
            Review.user_id == user_id
        ).all()
        
        if len(reviews) != len(request.review_ids):
            raise HTTPException(
                status_code=400, 
                detail="Some reviews do not exist or do not belong to this user"
            )
        
        # Delete votes first
        db.query(ReviewVote).filter(ReviewVote.review_id.in_(request.review_ids)).delete()
        
        # Delete reviews
        deleted_count = db.query(Review).filter(
            Review.review_id.in_(request.review_ids)
        ).delete(synchronize_session=False)
        
        db.commit()
        
        return BulkDeleteResponse(
            success=True,
            message=f"{deleted_count} reviews deleted successfully",
            deleted_count=deleted_count
        )
        
    except Exception as e:
        db.rollback()
        logger.error(f"Error bulk deleting reviews: {str(e)}")
        raise HTTPException(status_code=500, detail="Internal server error")

# GET /api/admin/users/{user_id}/review/{review_id}/stats
@router.get("/{user_id}/review/{review_id}/stats", response_model=ReviewStatsResponse)
def get_review_stats(
    user_id: str,
    review_id: int,
    db: Session = Depends(get_db)
):
    """Get detailed statistics about a review before deletion"""
    try:
        # Verify review exists and belongs to user
        review = db.query(Review).filter(
            Review.review_id == review_id,
            Review.user_id == user_id
        ).first()
        
        if not review:
            raise HTTPException(status_code=404, detail="Review not found")
        
        # Get product details
        product = db.query(Product).filter(Product.product_id == review.product_id).first()
        
        # Get vote statistics
        helpful_votes = db.query(ReviewVote).filter(
            ReviewVote.review_id == review_id,
            ReviewVote.is_helpful == True
        ).count()
        
        not_helpful_votes = db.query(ReviewVote).filter(
            ReviewVote.review_id == review_id,
            ReviewVote.is_helpful == False
        ).count()
        
        # Get average rating for the product
        avg_rating_result = db.query(func.avg(Review.rating)).filter(
            Review.product_id == review.product_id
        ).first()
        product_avg_rating = float(avg_rating_result[0]) if avg_rating_result[0] else 0.0
        
        # Get total reviews for the product
        total_product_reviews = db.query(Review).filter(
            Review.product_id == review.product_id
        ).count()
        
        # Calculate impact
        will_affect_product_rating = total_product_reviews > 1
        new_avg_rating = 0.0
        if total_product_reviews > 1:
            new_avg_rating = round(
                ((product_avg_rating * total_product_reviews) - review.rating) / 
                (total_product_reviews - 1), 
                1
            )
        
        # Create review item
        review_item = ReviewItem(
            review_id=review.review_id,
            product_id=review.product_id,
            product_name=product.product_name if product else "Unknown Product",
            rating=review.rating,
            title=review.title,
            comment=review.comment,
            created_at=review.created_at,
            admin_reply=review.admin_reply,
            replied_at=review.replied_at,
            helpful_votes=helpful_votes,
            not_helpful_votes=not_helpful_votes
        )
        
        return ReviewStatsResponse(
            review=review_item,
            statistics={
                "helpful_votes": helpful_votes,
                "not_helpful_votes": not_helpful_votes,
                "total_votes": helpful_votes + not_helpful_votes,
                "product_avg_rating": round(product_avg_rating, 1),
                "total_product_reviews": total_product_reviews
            },
            impact={
                "will_affect_product_rating": will_affect_product_rating,
                "new_avg_rating": new_avg_rating,
                "votes_lost": helpful_votes + not_helpful_votes
            }
        )
        
    except Exception as e:
        logger.error(f"Error getting review stats for {review_id}: {str(e)}")
        raise HTTPException(status_code=500, detail="Internal server error")

# GET /api/admin/users/stats/summary
@router.get("/stats/summary", response_model=UsersSummaryResponse)
def get_users_summary(db: Session = Depends(get_db)):
    """Get summary statistics for all users"""
    try:
        # Total users
        total_users = db.query(User).count()
        
        # Users with orders
        users_with_orders = db.query(User).join(Order).distinct().count()
        
        # New users today
        today = datetime.datetime.now().date()
        today_start = datetime.datetime.combine(today, datetime.datetime.min.time())
        new_users_today = db.query(User).filter(User.created_at >= today_start).count()
        
        # New users this month
        now = datetime.datetime.now()
        month_start = datetime.datetime(now.year, now.month, 1)
        new_users_month = db.query(User).filter(User.created_at >= month_start).count()
        
        # Top spending users
        top_spenders = db.query(
            User,
            func.sum(Order.total).label('total_spent')
        ).join(Order, User.user_id == Order.user_id
        ).filter(Order.payment_status == PaymentStatus.paid
        ).group_by(User.user_id
        ).order_by(desc('total_spent')
        ).limit(5).all()
        
        top_spenders_list = []
        for user, total_spent in top_spenders:
            top_spenders_list.append({
                "user_id": user.user_id,
                "name": f"{user.first_name} {user.last_name}",
                "email": user.email,
                "total_spent": round(float(total_spent), 2),
                "orders_count": db.query(Order).filter(
                    Order.user_id == user.user_id,
                    Order.payment_status == PaymentStatus.paid
                ).count()
            })
        
        # User activity by month (last 6 months)
        activity_data = []
        for i in range(5, -1, -1):
            month = now - datetime.timedelta(days=30 * i)
            month_start = datetime.datetime(month.year, month.month, 1)
            if month.month == 12:
                month_end = datetime.datetime(month.year + 1, 1, 1)
            else:
                month_end = datetime.datetime(month.year, month.month + 1, 1)
            
            new_users = db.query(User).filter(
                User.created_at >= month_start,
                User.created_at < month_end
            ).count()
            
            active_users = db.query(User).join(Order).filter(
                Order.created_at >= month_start,
                Order.created_at < month_end
            ).distinct().count()
            
            activity_data.append({
                "month": month.strftime("%b %Y"),
                "new_users": new_users,
                "active_users": active_users
            })
        
        return UsersSummaryResponse(
            summary={
                "total_users": total_users,
                "users_with_orders": users_with_orders,
                "new_users_today": new_users_today,
                "new_users_month": new_users_month,
                "percentage_with_orders": round((users_with_orders / total_users * 100) if total_users > 0 else 0, 1)
            },
            top_spenders=top_spenders_list,
            monthly_activity=activity_data
        )
        
    except Exception as e:
        logger.error(f"Error getting users summary: {str(e)}")
        raise HTTPException(status_code=500, detail="Internal server error")