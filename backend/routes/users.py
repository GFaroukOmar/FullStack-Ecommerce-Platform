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
from fastapi.encoders import jsonable_encoder
from typing import Dict, Any

def verify_email_otp(db: Session, email: str, code: str):
    otp = (
        db.query(EmailOTP)
        .filter(EmailOTP.email == email, EmailOTP.code == code)
        .first()
    )

    if not otp:
        raise HTTPException(status_code=400, detail="Invalid code")

    if otp.expires_at < datetime.datetime.now():
        db.delete(otp)   # cleanup expired
        db.commit()
        raise HTTPException(status_code=400, detail="Code expired")

    # valid → delete after use
    db.delete(otp)
    db.commit()
    return True

from sqlalchemy import or_, and_
from sqlalchemy import text
router = APIRouter(prefix="/users")

class UserBase(BaseModel):
    first_name: str
    last_name: str
    email: str
    receive_emails: bool = True

class UserCreate(UserBase):
    password: str
    otp:str

class UserUpdate(BaseModel):
    first_name: Optional[str] = None
    last_name: Optional[str] = None
    email: Optional[str] = None
    password: Optional[str] = None
    receive_emails: Optional[bool] = None
class UserWishlistItem(BaseModel):
    product_id: int
    product_name: str
    price: float
    discount_price: Optional[float] = None
    class Config:
        orm_mode = True
class UserResponse(UserBase):
    user_id: str
    wishlist: Optional[List[UserWishlistItem]] = []

    class Config:
        orm_mode = True

class SimpleUserResponse(BaseModel):
    user_id: str
    first_name: str
    last_name: str
    email: str
    receive_emails: bool

    class Config:
        orm_mode = True


class SimpleUserUpdate(BaseModel):
    user_id: str
    first_name: str
    last_name: str
    receive_emails: bool
@router.get("/me/wishList")
def get_current_user_wishlist(user: User = Depends(get_user), db: Session = Depends(get_db)):
    # Return the user directly without additional queries
    user_with_wishlist = db.query(User).options(
        selectinload(User.wishlist).joinedload(Product.media_items),
        selectinload(User.wishlist).joinedload(Product.variations).joinedload(Variation.attributes),
        selectinload(User.wishlist).joinedload(Product.variations).joinedload(Variation.media_items),
        selectinload(User.wishlist).joinedload(Product.attributes).joinedload(Attribute.values).joinedload(AttributeValue.media),
        selectinload(User.wishlist).selectinload(Product.media_groups).selectinload(MediaGroup.attributes),
        selectinload(User.wishlist).selectinload(Product.media_groups).selectinload(MediaGroup.combinations).selectinload(MediaGroupCombination.media_items),
        selectinload(User.wishlist).selectinload(Product.media_groups).selectinload(MediaGroup.combinations).selectinload(MediaGroupCombination.values)
    ).filter(User.user_id == user.user_id).first()
    
    if not user_with_wishlist:
        return []
    
    return user_with_wishlist.wishlist
@router.get("/me/orders")
def get_user_orders(    
    skip: int = 0,
    limit: int = 25,
    q: Optional[str] = Query(None, description="search by name or email"),user: User = Depends(get_user), db: Session = Depends(get_db)):
    # Return the user directly without additional queries
    query = db.query(Order).filter(or_(Order.user_id == user.user_id, Order.email == user.email)).options(joinedload(Order.items)).order_by(Order.created_at.desc())
    if q:
        s = f"%{q}%"
        query = query.filter((Order.first_name.ilike(s)) | (Order.last_name.ilike(s)) | (Order.email.ilike(s)))
    orders = query.offset(skip).limit(limit).all()
    return orders
                
@router.get("/me/orders/{order_id}")
def get_user_order(order_id: str, db: Session = Depends(get_db),user: User = Depends(get_user)):
    order = db.query(Order).filter(Order.order_id == order_id).first()
    
        
    if not order:
        raise HTTPException(status_code=404, detail="Order not found")
    if(order.user_id != user.user_id and order.email != user.email):
        raise HTTPException(status_code=403, detail="You do not have access to this order. orderEmail:"+order.email+" userEmail:"+user.email+"orderUserId:"+order.user_id+" userId:"+user.user_id)       
    # structure and map response model:
    response_model = {
        "order_id":order.order_id,
        "order_status":order.order_status,
        "payment_status":order.payment_status,        
        "created_at":order.created_at,
        "first_name":order.first_name,
        "last_name":order.last_name,
        "phone_number":order.phone_number,
        "country":f"{order.country.name}",
        "state":f"{order.state.name}",
        "city":f"{order.city}",
        "zip_code":order.zip_code,
        "address_line_1":f"{order.address_line_1}",
        "address_line_2":f"{order.address_line_2}",
        "payment_method":order.payment_method,
        "transaction_id":order.payment_intent_id,

        "shipping":{
            "customer_shipping_carrier": order.customer_shipping_carrier,
            "customer_shipping_service_name": order.customer_shipping_service_name,
            "customer_shipping_service_type": order.customer_shipping_service_type,
            "customer_shipping_service_estimated_days": order.customer_shipping_service_estimated_days,
            "customer_shipping_cost": order.customer_shipping_cost,

            "admin_shipping_carrier": order.admin_shipping_carrier,
            "admin_shipping_service_name": order.admin_shipping_service_name,
            "admin_shipping_service_type": order.admin_shipping_service_type,
            "admin_shipping_service_estimated_days": order.admin_shipping_service_estimated_days,
            "admin_shipping_cost": order.admin_shipping_cost,
            
            "shipping_label_url": order.shipping_label_url,
            "shipping_cost_difference": order.shipping_cost_difference,
            "tracking_numbers": order.tracking_numbers,
            "packages": order.packages,
        }
    }
    if order.user:
        user:User = order.user
        response_model["first_name"] = user.first_name
        response_model["last_name"] = user.last_name
        response_model["email"] = user.email
        response_model["user_id"] = user.user_id
    

    items=[]
    for item in order.items:
        response_item = {
            "product_name":item.product.product_name,
            "quantity":item.quantity,
            "unit_price":item.unit_price,
            "total_price":item.total_price,
            
            
            }
        main_media = next(
            (m for m in item.product.media_items if m.media_id == item.product.main_media_id),
            None
        )
        if main_media:
            response_item["media_url"] = main_media.url
        
        if item.variation:
            response_attributes = []
            for variation_attribute in item.variation.attributes:
                response_attribute = {
                    "attribute":variation_attribute.attribute.attribute_name,
                    "type":variation_attribute.attribute.attribute_type,
                    "value":variation_attribute.value.value,
                    "color_code":variation_attribute.value.color_code,}
                if variation_attribute.value.media:
                    response_attribute["media_url"] = variation_attribute.value.media.url                                    
                response_attributes.append(response_attribute)
            response_item["variation"] = {                
                "attributes":response_attributes,
            }
            if item.variation.media_items and item.variation.media_items[0]:
                response_item["variation"]["media_url"] = item.variation.media_items[0].url
        items.append(response_item)
    response_model["items"] = items
    return response_model
               
@router.get("/me",response_model=SimpleUserResponse)
def get_current_user(user: User = Depends(get_user)):
    return user

@router.put("/me")
def update_current_user(
    user_data: SimpleUserUpdate,
    db: Session = Depends(get_db),
    user: User = Depends(get_user)
):

    # Ensure the user can only update themselves
    if user.user_id != user_data.user_id:
        raise HTTPException(status_code=403, detail="You cannot update another user.")

    # Update allowed fields
    user.first_name = user_data.first_name
    user.last_name = user_data.last_name
    user.receive_emails = user_data.receive_emails

    # Persist changes
    db.add(user)
    db.commit()
    db.refresh(user)



@router.post("/", response_model=UserResponse)
def create_user(user: UserCreate, db: Session=Depends(get_db)):
    verify_email_otp(db, user.email, user.otp)
    existing_user = db.query(User).filter(
        or_(
            func.lower(User.email) == user.email.lower()
        )
    ).first()
    if(existing_user):
        raise HTTPException(status_code=400, detail="Email already registered")
    db_user = User(
        first_name=user.first_name,
        last_name=user.last_name,
        email=user.email,
        password_hash=user.password,  
        receive_emails=user.receive_emails
    )
    db.add(db_user)
    db.commit()
    db.refresh(db_user)
    return db_user

@router.get("/", response_model=list[UserResponse])
def get_users(skip: int = 0, limit: int = 100,db: Session=Depends(get_db)):
    return db.query(User).offset(skip).limit(limit).all()

@router.get("/{user_id}",response_model=UserResponse)
def get_user_by_id(user_id: str,db: Session=Depends(get_db)):
    return db.query(User).filter(User.user_id == user_id).options(joinedload(User.wishlist)).first()

@router.put("/{user_id}", response_model=UserResponse)
def update_user(user_id: str, updates: UserUpdate,db: Session=Depends(get_db)):
    db_user = db.query(User).filter(User.user_id == user_id).first()
    if not db_user:
        return None
    for key, value in updates.dict(exclude_unset=True).items():
        setattr(db_user, key, value)
    db.commit()
    db.refresh(db_user)
    return db_user

@router.delete("/{user_id}", response_model=UserResponse)
def delete_user(user_id: str,db: Session=Depends(get_db)):
    db_user = db.query(User).filter(User.user_id == user_id).first()
    if not db_user:
        return None
    db.delete(db_user)
    db.commit()
    return db_user


@router.get("/wishlist/{product_id}")
def add_to_wishlist(product_id: int,db: Session=Depends(get_db),user:User=Depends(get_user)):
    product = db.query(Product).filter(Product.product_id == product_id).first()
    if user and product and product not in user.wishlist:
        user.wishlist.append(product)
        db.commit()
        db.refresh(user)
    return user


@router.delete("/wishlist/{product_id}")
def remove_from_wishlist(product_id: int,db: Session=Depends(get_db),user:User=Depends(get_user)):    
    product = db.query(Product).filter(Product.product_id == product_id).first()
    if user and product and product in user.wishlist:    
        user.wishlist.remove(product)
        db.commit()
        db.refresh(user)
    return user


class OTPRequest(BaseModel):
    email: str



# Add to your orders router
@router.get("/my-orders")
def get_my_orders(user: User = Depends(get_user), db: Session = Depends(get_db)):
    return db.query(Order).filter(Order.user_id == user.user_id).options(
        joinedload(Order.items)
    ).order_by(Order.created_at.desc()).all()
@router.post("/request-otp")
def request_otp(data: OTPRequest, db: Session = Depends(get_db)):
    # Generate OTP object
    otp = EmailOTP.create_otp(email=data.email, code="123456")

    # Store in DB
    db.add(otp)
    db.commit()
    db.refresh(otp)

    return {
        "message": "OTP created",
        "email": otp.email,
        "code": otp.code,  # ⚠️ don’t return in production, just for now
        "expires_at": otp.expires_at.isoformat()
    }