from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session, joinedload
from typing import List, Optional
from pydantic import BaseModel
import datetime

from database import get_db
from models import *

router = APIRouter(prefix="/orders", tags=["admin-orders"])

# --- Pydantic schemas (minimal) ---
class OrderListItem(BaseModel):
    order_id: str
    created_at: datetime.datetime
    first_name: str
    last_name: str
    email: Optional[str] = None
    total: float
    order_status: str
    payment_status: str

    class Config:
        orm_mode = True

class OrderItemSchema(BaseModel):
    order_item_id: int
    product_id: Optional[int]
    variation_id: Optional[int]
    quantity: int
    unit_price: float
    total_price: float

    class Config:
        orm_mode = True

class OrderDetail(OrderListItem):
    address_line_1: str
    address_line_2: Optional[str] = None
    zip_code: str
    phone_number: Optional[str] = None
    items: List[OrderItemSchema] = []

    class Config:
        orm_mode = True

class UpdateOrderPayload(BaseModel):
    payment_status: Optional[str] = None
    order_status: Optional[str] = None

# --- Helper: eager load items ---
def _order_eager():
    return [joinedload(Order.items)]

# --- GET list ---
@router.get("/", response_model=List[OrderListItem])
def list_orders(
    db: Session = Depends(get_db),
    skip: int = 0,
    limit: int = 25,
    q: Optional[str] = Query(None, description="search by name or email"),
):
    query = db.query(Order).options(*_order_eager()).order_by(Order.created_at.desc())
    if q:
        s = f"%{q}%"
        query = query.filter((Order.first_name.ilike(s)) | (Order.last_name.ilike(s)) | (Order.email.ilike(s)))
    orders = query.offset(skip).limit(limit).all()
    return orders

# --- GET detail ---
@router.get("/{order_id}")
def get_order(order_id: str, db: Session = Depends(get_db)):
    order = db.query(Order).filter(Order.order_id == order_id).first()
        
        
    if not order:
        raise HTTPException(status_code=404, detail="Order not found")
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

# --- PATCH update statuses ---
@router.patch("/{order_id}", response_model=OrderDetail)
def update_order_status(order_id: str, payload: UpdateOrderPayload, db: Session = Depends(get_db)):
    order = db.query(Order).filter(Order.order_id == order_id).first()
    if not order:
        raise HTTPException(status_code=404, detail="Order not found")
    updated = False
    if payload.payment_status is not None:
        order.payment_status = payload.payment_status
        updated = True
    if payload.order_status is not None:
        order.order_status = payload.order_status
        updated = True
    if updated:
        order.updated_at = datetime.datetime.utcnow()
        db.add(order)
        db.commit()
        db.refresh(order)
    return order
