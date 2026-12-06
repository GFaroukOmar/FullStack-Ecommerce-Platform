# routes/dashboard.py
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from sqlalchemy import func, extract, and_, case
from typing import Dict, Any, List
import datetime
from database import get_db
from models import Order, Product, User, Review, OrderStatus, PaymentStatus, PaymentMethod
import math
from models import OrderItem
router = APIRouter(prefix="/admin/dashboard", tags=["dashboard"])

@router.get("/summary")
def get_dashboard_summary(db: Session = Depends(get_db)):
    """Get dashboard summary statistics"""
    
    # Total orders
    total_orders = db.query(Order).count()
    
    # Total products
    total_products = db.query(Product).count()
    
    # Total users
    total_users = db.query(User).count()
    
    # Total reviews
    total_reviews = db.query(Review).count()
    
    # Today's orders
    today = datetime.datetime.now().date()
    today_start = datetime.datetime.combine(today, datetime.datetime.min.time())
    today_orders = db.query(Order).filter(
        Order.created_at >= today_start
    ).count()
    
    # This month's orders
    now = datetime.datetime.now()
    month_start = datetime.datetime(now.year, now.month, 1)
    month_orders = db.query(Order).filter(
        Order.created_at >= month_start
    ).count()
    
    # Revenue calculations
    # Total revenue (only paid orders)
    total_revenue_result = db.query(func.sum(Order.total)).filter(
        Order.payment_status == PaymentStatus.paid
    ).first()
    total_revenue = float(total_revenue_result[0]) if total_revenue_result[0] else 0.0
    
    # Monthly revenue
    monthly_revenue_result = db.query(func.sum(Order.total)).filter(
        and_(
            Order.payment_status == PaymentStatus.paid,
            Order.created_at >= month_start
        )
    ).first()
    monthly_revenue = float(monthly_revenue_result[0]) if monthly_revenue_result[0] else 0.0
    
    # Today's revenue
    today_revenue_result = db.query(func.sum(Order.total)).filter(
        and_(
            Order.payment_status == PaymentStatus.paid,
            Order.created_at >= today_start
        )
    ).first()
    today_revenue = float(today_revenue_result[0]) if today_revenue_result[0] else 0.0
    
    # Order status breakdown
    order_status_counts = {}
    for status in OrderStatus:
        count = db.query(Order).filter(Order.order_status == status).count()
        order_status_counts[status.value] = count
    
    # Payment method breakdown
    payment_method_counts = {}
    for method in PaymentMethod:
        count = db.query(Order).filter(Order.payment_method == method).count()
        payment_method_counts[method.value] = count
    
    # Low stock products (stock < 10)
    low_stock_products = db.query(Product).filter(
        Product.stock_quantity < 10
    ).count()
    
    # Out of stock products
    out_of_stock_products = db.query(Product).filter(
        Product.stock_quantity <= 0
    ).count()
    
    return {
        "summary": {
            "total_orders": total_orders,
            "total_products": total_products,
            "total_users": total_users,
            "total_reviews": total_reviews,
            "today_orders": today_orders,
            "month_orders": month_orders,
            "total_revenue": round(total_revenue, 2),
            "monthly_revenue": round(monthly_revenue, 2),
            "today_revenue": round(today_revenue, 2),
            "low_stock_products": low_stock_products,
            "out_of_stock_products": out_of_stock_products,
        },
        "order_status_breakdown": order_status_counts,
        "payment_method_breakdown": payment_method_counts,
    }

@router.get("/recent-orders")
def get_recent_orders(db: Session = Depends(get_db), limit: int = 10):
    """Get recent orders for dashboard"""
    orders = db.query(Order).order_by(Order.created_at.desc()).limit(limit).all()
    
    return [
        {
            "order_id": order.order_id,
            "customer_name": f"{order.first_name} {order.last_name}",
            "total": order.total,
            "status": order.order_status.value,
            "payment_status": order.payment_status.value,
            "created_at": order.created_at.isoformat(),
            "items_count": len(order.items),
        }
        for order in orders
    ]

@router.get("/sales-over-time")
def get_sales_over_time(
    db: Session = Depends(get_db),
    period: str = "month",  # "day", "week", "month", "year"
    limit: int = 30
):
    """Get sales data over time for charts"""
    
    now = datetime.datetime.now()
    data = []
    
    if period == "day":
        # Last 'limit' days
        for i in range(limit - 1, -1, -1):
            day = now - datetime.timedelta(days=i)
            day_start = datetime.datetime.combine(day.date(), datetime.datetime.min.time())
            day_end = datetime.datetime.combine(day.date(), datetime.datetime.max.time())
            
            # Count orders
            orders_count = db.query(Order).filter(
                and_(
                    Order.created_at >= day_start,
                    Order.created_at <= day_end,
                    Order.payment_status == PaymentStatus.paid
                )
            ).count()
            
            # Sum revenue
            revenue_result = db.query(func.sum(Order.total)).filter(
                and_(
                    Order.created_at >= day_start,
                    Order.created_at <= day_end,
                    Order.payment_status == PaymentStatus.paid
                )
            ).first()
            revenue = float(revenue_result[0]) if revenue_result[0] else 0.0
            
            data.append({
                "date": day.strftime("%Y-%m-%d"),
                "label": day.strftime("%b %d"),
                "orders": orders_count,
                "revenue": round(revenue, 2)
            })
    
    elif period == "week":
        # Last 'limit' weeks
        for i in range(limit - 1, -1, -1):
            week_start = now - datetime.timedelta(weeks=i + 1)
            week_end = now - datetime.timedelta(weeks=i)
            
            # Count orders
            orders_count = db.query(Order).filter(
                and_(
                    Order.created_at >= week_start,
                    Order.created_at < week_end,
                    Order.payment_status == PaymentStatus.paid
                )
            ).count()
            
            # Sum revenue
            revenue_result = db.query(func.sum(Order.total)).filter(
                and_(
                    Order.created_at >= week_start,
                    Order.created_at < week_end,
                    Order.payment_status == PaymentStatus.paid
                )
            ).first()
            revenue = float(revenue_result[0]) if revenue_result[0] else 0.0
            
            data.append({
                "date": week_start.strftime("%Y-%m-%d"),
                "label": f"Week {week_start.isocalendar()[1]}",
                "orders": orders_count,
                "revenue": round(revenue, 2)
            })
    
    elif period == "month":
        # Last 'limit' months
        for i in range(limit - 1, -1, -1):
            month_date = now - datetime.timedelta(days=30 * i)
            month_start = datetime.datetime(month_date.year, month_date.month, 1)
            if month_date.month == 12:
                month_end = datetime.datetime(month_date.year + 1, 1, 1)
            else:
                month_end = datetime.datetime(month_date.year, month_date.month + 1, 1)
            
            # Count orders
            orders_count = db.query(Order).filter(
                and_(
                    Order.created_at >= month_start,
                    Order.created_at < month_end,
                    Order.payment_status == PaymentStatus.paid
                )
            ).count()
            
            # Sum revenue
            revenue_result = db.query(func.sum(Order.total)).filter(
                and_(
                    Order.created_at >= month_start,
                    Order.created_at < month_end,
                    Order.payment_status == PaymentStatus.paid
                )
            ).first()
            revenue = float(revenue_result[0]) if revenue_result[0] else 0.0
            
            data.append({
                "date": month_start.strftime("%Y-%m"),
                "label": month_start.strftime("%b %Y"),
                "orders": orders_count,
                "revenue": round(revenue, 2)
            })
    
    return {
        "period": period,
        "data": data
    }

@router.get("/top-products")
def get_top_products(db: Session = Depends(get_db), limit: int = 10):
    """Get top selling products"""
    
    from sqlalchemy import desc
    
    # Query to get top products by quantity sold
    top_products = db.query(
        Product.product_id,
        Product.product_name,
        Product.price,
        func.sum(OrderItem.quantity).label('total_sold'),
        func.sum(OrderItem.total_price).label('total_revenue')
    ).join(OrderItem, Product.product_id == OrderItem.product_id
    ).join(Order, OrderItem.order_id == Order.order_id
    ).filter(Order.payment_status == PaymentStatus.paid
    ).group_by(Product.product_id
    ).order_by(desc('total_sold')
    ).limit(limit).all()
    
    return [
        {
            "product_id": product_id,
            "product_name": product_name,
            "price": price,
            "total_sold": int(total_sold) if total_sold else 0,
            "total_revenue": round(float(total_revenue), 2) if total_revenue else 0.0,
        }
        for product_id, product_name, price, total_sold, total_revenue in top_products
    ]

@router.get("/metrics")
def get_all_metrics(db: Session = Depends(get_db)):
    """Get all dashboard metrics at once"""
    
    summary = get_dashboard_summary(db)
    recent_orders = get_recent_orders(db)
    sales_data = get_sales_over_time(db, period="month", limit=6)
    top_products = get_top_products(db)
    
    return {
        "summary": summary["summary"],
        "order_status_breakdown": summary["order_status_breakdown"],
        "payment_method_breakdown": summary["payment_method_breakdown"],
        "recent_orders": recent_orders,
        "sales_over_time": sales_data,
        "top_products": top_products,
    }