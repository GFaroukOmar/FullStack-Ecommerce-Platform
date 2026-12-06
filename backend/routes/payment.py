from fastapi import APIRouter, Request, Depends, HTTPException
from fastapi.responses import PlainTextResponse
from sqlalchemy.orm import Session
from database import get_db
import json
import json
from models import *
import logging
from utils import *
from authentification import decode_access_token
import stripe
from pydantic import BaseModel, Field
import requests
from typing import List, Optional
from authentification import get_optional_user
from enum import Enum as pyEnum
import datetime


router = APIRouter(prefix="/payment", tags=["payment"])

class Marchendise(BaseModel):
    productId: int
    variationId: Optional[int]
    quantity: int
        
class ContactInformation(BaseModel):
    firstName: str = Field(..., min_length=1, max_length=50, description="First name (1-50 characters)")
    lastName: str = Field(..., min_length=1, max_length=50, description="Last name (1-50 characters)")
    email: Optional[str] = Field(..., min_length=5, max_length=255, description="Email address, up to 255 characters")
    phoneNumber: str = Field(..., min_length=1, max_length=20, description="Phone number in E.164 format, up to 20 chars")

class ShippingCarrier(str, pyEnum):
    flat_rate = "FLAT_RATE"
    fedex = "FEDEX"
    ups = "UPS"
    usps = "USPS"

class ShippingInformation(BaseModel):
    addressLine1: str = Field(..., min_length=5, max_length=255, description="Full shipping address")
    addressLine2: Optional[str] = Field(None, max_length=255, description="Apartment, suite, unit, building, floor, etc.")
    zipCode: str = Field(..., min_length=3, max_length=20, description="Postal/ZIP code")
    countryId: int = Field(..., description="Country ID reference")
    stateId: Optional[int] = Field(..., description="State/Province ID reference")
    city: str = Field(..., min_length=1, max_length=100, description="City name")  # Changed from cityId to city string
    # in case he choses fedex ups usps 
    shippingCarrier: Optional[ShippingCarrier] = Field(..., min_length=5, max_length=100)
    # something like fedex ground or ups 2 days
    # shippingService: Optional[str] = Field(..., min_length=5, max_length=255, description="shipping service")
    # shipping cost
    signature: Optional[str] = Field(None, max_length=510) 
    # in case he choses flat rate
    shippingRuleId: Optional[int] = None

class PaymentRequest(BaseModel):
    contactInformation: ContactInformation
    shipping: ShippingInformation
    orderedMarchendise: List[Marchendise]

def verifySingleOrder(ordered_product: Marchendise, db: Session):
    # 1. Product exists
    product = db.query(Product).filter(Product.product_id == ordered_product.productId).first()
    if not product:
        raise HTTPException(status_code=404, detail=f"no product found with id {ordered_product.productId}")

    # 2. Case: product has variations
    if product.attributes and len(product.attributes) > 0:
        if not ordered_product.variationId:
            raise HTTPException(status_code=400, detail=f"no variation selected for product {product.product_id}")

        variation = db.query(Variation).filter(
            Variation.product_id == ordered_product.productId,
            Variation.variation_id == ordered_product.variationId
        ).first()
        if not variation:
            raise HTTPException(status_code=404, detail=f"no variation found with id {ordered_product.variationId}")

        allowed_quantity = variation.stock_quantity
        if product.max_selling_quantity:
            allowed_quantity = min(allowed_quantity, product.max_selling_quantity)

        if allowed_quantity == 0:
            raise HTTPException(status_code=400, detail=f"product variation out of stock variationId:{variation.variation_id}")
        if ordered_product.quantity > allowed_quantity:
            raise HTTPException(status_code=400, detail="invalid quantity")

    # 3. Case: product without variations
    else:
        allowed_quantity = product.stock_quantity
        if product.max_selling_quantity:
            allowed_quantity = min(allowed_quantity, product.max_selling_quantity)

        if allowed_quantity == 0:
            raise HTTPException(status_code=400, detail=f"product out of stock productId:{product.product_id}")
        if ordered_product.quantity > allowed_quantity:
            raise HTTPException(status_code=400, detail="invalid quantity")

    return True

# verify if valid country, state, shippingRule
def verifyShipping(shipping_information: ShippingInformation, db: Session):
    # 1. Verify country exists
    country = db.query(Country).filter(Country.id == shipping_information.countryId).first()
    if not country:
        raise HTTPException(status_code=404, detail=f"Country {shipping_information.countryId} not found")

    # 2. Verify state exists and belongs to that country
    state = db.query(State).filter(
        State.id == shipping_information.stateId,
        State.country_id == shipping_information.countryId
    ).first()
    if not state:
        raise HTTPException(status_code=404, detail=f"State {shipping_information.stateId} not found in Country {shipping_information.countryId}")

    # Note: We no longer validate cityId since we're accepting city as a string

    # if it's shipping rule
    if shipping_information.shippingCarrier == ShippingCarrier.flat_rate:
        # 3. Verify shipping rule
        rule = db.query(ShippingRule).filter(ShippingRule.rule_id == shipping_information.shippingRuleId).first()
        if not rule:
            raise HTTPException(status_code=404, detail=f"Flat rate shipping rule {shipping_information.shippingRuleId} not found")

        if not rule.enabled or not rule.method.enabled:
            raise HTTPException(status_code=400, detail=f"Shipping rule {rule.rule_id} is disabled")

        # Validate by area_level
        if rule.area_level == "country":
            from collections.abc import Iterable
            if not isinstance(rule.country_ids, Iterable):
                rule.country_ids = [rule.country_ids]
            if not rule.country_ids or shipping_information.countryId not in rule.country_ids:
                raise HTTPException(
                    status_code=400,
                    detail=f"Country {shipping_information.countryId} not allowed by this shipping rule"
                )

        elif rule.area_level == "state":
            if (not rule.country_ids or shipping_information.countryId not in rule.country_ids) or \
            (not rule.state_ids or shipping_information.stateId not in rule.state_ids):
                raise HTTPException(
                    status_code=400,
                    detail=f"State {shipping_information.stateId} / Country {shipping_information.countryId} not allowed by this shipping rule"
                )        
        else:
            raise HTTPException(status_code=400, detail=f"Invalid shipping rule area level: {rule.area_level}")
        
        return {
            "carrier": ShippingCarrier.flat_rate,
            "service_name": rule.method.name,
            "service_type": rule.method.type,
            "estimated_days": rule.method.estimated_days,
            "price": rule.price if rule.price else rule.method.base_price
        }
    
    if shipping_information.shippingCarrier == ShippingCarrier.fedex:
        if not shipping_information.signature:
            raise HTTPException(status_code=403, detail="no signature found !")
        # decode token, get price
        payload = decode_access_token(token=shipping_information.signature)
        return {
            "service_id": payload["service_id"],
            "carrier": ShippingCarrier.fedex,
            "service_name": payload["service_name"],
            "service_type": payload["service_type"],
            "estimated_days": payload["estimated_days"] if payload["estimated_days"] else None,
            "price": payload["price"],
        }

class StripeSettings(BaseModel):
    api_key: str
    webhook_secret: str
    public_key: str
    enabled:Optional[bool] = True

@router.get("/stripe/settings")
def get_stripe_settings(db: Session = Depends(get_db)):
    stripe_settings = (
        db.query(PaymentMethodSettings)
        .filter(PaymentMethodSettings.payment_method == PaymentMethod.stripe)
        .first()
    )
    
    if stripe_settings and stripe_settings.settings:
        # Stripe-specific sensitive fields
        stripe_sensitive_fields = {
            "api_key": "sk_",            
            "webhook_secret": "whsec_",            
        }
        
        masked_settings = stripe_settings.settings.copy()
        
        for field, prefix in stripe_sensitive_fields.items():
            if field in masked_settings and masked_settings[field]:
                value = masked_settings[field]
                # For Stripe keys, you might want to preserve the prefix
                if value.startswith(prefix):
                    masked_settings[field] = prefix + "***********"
                else:
                    masked_settings[field] = "***********"
        
        return {
            **stripe_settings.__dict__,
            "settings": masked_settings
        }
    
    return stripe_settings

@router.put("/stripe/settings")
def update_stripe_settings(settings: StripeSettings, db: Session = Depends(get_db)):
    # Fetch existing Stripe settings
    stripe = (
        db.query(PaymentMethodSettings)
        .filter(PaymentMethodSettings.payment_method == PaymentMethod.stripe)
        .first()
    )

    if not stripe:
        # Create new record
        stripe = PaymentMethodSettings(
            payment_method=PaymentMethod.stripe,
            settings=settings.dict(),
            created_at=datetime.datetime.now(),
            updated_at=datetime.datetime.now(),
        )
        db.add(stripe)
    else:
        # Update existing record
        stripe.settings = settings.dict()
        stripe.updated_at = datetime.datetime.now()

    db.commit()
    db.refresh(stripe)
    return {"message": "Stripe settings saved", "settings": stripe.settings}    

@router.post("/cod")
def create_cod_order(payment_request: PaymentRequest, db: Session = Depends(get_db), user: User = Depends(get_optional_user)):
    subtotal = 0
    currency = "usd"  # Or get from store settings

    for ordered_product in payment_request.orderedMarchendise:
        verifySingleOrder(ordered_product, db)

        # Get product + price (use discount_price if active)
        product = db.query(Product).filter(Product.product_id == ordered_product.productId).first()
        price = product.discount_price if product.discount_price else product.price
        subtotal += price * ordered_product.quantity

    # 2. Verify shipping
    customer_shipping = verifyShipping(payment_request.shipping, db)

    # Add shipping cost
    shipping_cost = customer_shipping["price"]
    total_amount = subtotal + shipping_cost

    # create order and order items to the db 
    order = Order(
        payment_method=PaymentMethod.cod,
        first_name=payment_request.contactInformation.firstName,
        last_name=payment_request.contactInformation.lastName,
        phone_number=payment_request.contactInformation.phoneNumber,
        address_line_1=payment_request.shipping.addressLine1,
        address_line_2=payment_request.shipping.addressLine2,
        zip_code=payment_request.shipping.zipCode,
        country_id=payment_request.shipping.countryId,
        state_id=payment_request.shipping.stateId,
        city=payment_request.shipping.city,  # Now storing city as string

        customer_shipping_carrier=customer_shipping["carrier"],
        customer_shipping_service_name=customer_shipping["service_name"],
        customer_shipping_service_type=customer_shipping["service_type"],
        customer_shipping_service_estimated_days=customer_shipping["estimated_days"],
        customer_shipping_cost=shipping_cost,

        subtotal=subtotal,
        total=total_amount,
        order_status=OrderStatus.pending,
        payment_status=PaymentStatus.pending
    )
    
    if user:
        order.user_id = user.user_id
    elif payment_request.contactInformation.email:
        order.email = payment_request.contactInformation.email
    else:
        raise HTTPException(status_code=400, detail="Email is required for guest checkout")
    
    db.add(order)
    db.commit()
    db.refresh(order)

    # 3.1 Insert OrderItems snapshot
    for ordered_product in payment_request.orderedMarchendise:
        product = db.query(Product).filter(Product.product_id == ordered_product.productId).first()
        price = product.discount_price if product.discount_price else product.price

        order_item = OrderItem(
            order_id=order.order_id,
            product_id=product.product_id,
            variation_id=ordered_product.variationId,
            product_name=product.product_name,        
            quantity=ordered_product.quantity,
            unit_price=price,
            total_price=price * ordered_product.quantity,
        )
        db.add(order_item)

    db.commit()
    return {"amount": order.order_id, "currency": "$", "order_id": order.order_id}

@router.post("/stripe/create-payment-intent")
def create_payment_intent(payment_request: PaymentRequest, db: Session = Depends(get_db), user: User = Depends(get_optional_user)):
    # 1. Verify order items individually
    subtotal = 0
    currency = "usd"  # Or get from store settings

    for ordered_product in payment_request.orderedMarchendise:
        verifySingleOrder(ordered_product, db)

        # Get product + price (use discount_price if active)
        product = db.query(Product).filter(Product.product_id == ordered_product.productId).first()
        price = product.discount_price if product.discount_price else product.price
        subtotal += price * ordered_product.quantity

    # 2. Verify shipping
    customer_shipping = verifyShipping(payment_request.shipping, db)

    # Add shipping cost
    shipping_cost = customer_shipping["price"]
    total_amount = subtotal + shipping_cost

    # Stripe expects amount in the smallest currency unit (e.g., cents)
    stripe_amount = int(total_amount * 100)

    # create order and order items to the db 
    order = Order(
        payment_method=PaymentMethod.stripe,
        first_name=payment_request.contactInformation.firstName,
        last_name=payment_request.contactInformation.lastName,
        phone_number=payment_request.contactInformation.phoneNumber,
        address_line_1=payment_request.shipping.addressLine1,
        address_line_2=payment_request.shipping.addressLine2,
        zip_code=payment_request.shipping.zipCode,
        country_id=payment_request.shipping.countryId,
        state_id=payment_request.shipping.stateId,
        city=payment_request.shipping.city,  # Now storing city as string

        customer_shipping_carrier=customer_shipping["carrier"],
        customer_shipping_service_name=customer_shipping["service_name"],
        customer_shipping_service_type=customer_shipping["service_type"],
        customer_shipping_service_estimated_days=customer_shipping["estimated_days"],
        customer_shipping_cost=shipping_cost,

        subtotal=subtotal,
        total=total_amount,
        order_status=OrderStatus.pending,
        payment_status=PaymentStatus.pending
    )
    
    if user:
        order.user_id = user.user_id
    elif payment_request.contactInformation.email:
        order.email = payment_request.contactInformation.email
    else:
        raise HTTPException(status_code=400, detail="Email is required for guest checkout")
    
    db.add(order)
    db.commit()
    db.refresh(order)

    # 3.1 Insert OrderItems snapshot
    for ordered_product in payment_request.orderedMarchendise:
        product = db.query(Product).filter(Product.product_id == ordered_product.productId).first()
        price = product.discount_price if product.discount_price else product.price

        order_item = OrderItem(
            order_id=order.order_id,
            product_id=product.product_id,
            variation_id=ordered_product.variationId,
            product_name=product.product_name,        
            quantity=ordered_product.quantity,
            unit_price=price,
            total_price=price * ordered_product.quantity,
        )
        db.add(order_item)

    db.commit()

    # 3. Create PaymentIntent
    stripe_settings = (
        db.query(PaymentMethodSettings)
        .filter(PaymentMethodSettings.payment_method == PaymentMethod.stripe)
        .first()
    )
    if not stripe_settings or not stripe_settings.settings or not stripe_settings.settings['api_key']:
        raise HTTPException(status_code=501, detail="can't create intent, stripe not configured !")
    
    stripe.api_key = stripe_settings.settings['api_key']
    intent = stripe.PaymentIntent.create(
        amount=stripe_amount,
        currency=currency,
        receipt_email=payment_request.contactInformation.email,
        metadata={
            "order_id": str(order.order_id),
            "customer_name": f"{payment_request.contactInformation.firstName} {payment_request.contactInformation.lastName}",
            "customer_email": payment_request.contactInformation.email,
            "country_id": str(payment_request.shipping.countryId),
            "state_id": str(payment_request.shipping.stateId),
            "city": payment_request.shipping.city,  # Store city name in metadata
            "shipping_rule_id": str(payment_request.shipping.shippingRuleId),
        }
    )
    
    order.payment_intent_id = intent.id
    db.commit()
    
    # 4. Return client_secret to frontend
    return {
        "client_secret": intent.client_secret,
        "order_id": order.order_id,
        "amount": total_amount,
        "currency": currency
    }

@router.post("/stripe/webhook")
async def stripe_webhook(request: Request, db: Session = Depends(get_db)):
    payload = await request.body()
    sig_header = request.headers.get("stripe-signature")
    
    stripe_settings = (
        db.query(PaymentMethodSettings)
        .filter(PaymentMethodSettings.payment_method == PaymentMethod.stripe)
        .first()
    )
    
    if not stripe_settings or not stripe_settings.settings or not stripe_settings.settings['api_key']:
        raise HTTPException(status_code=501, detail="webhook error, stripe not configured !")
    
    stripe.api_key = stripe_settings.settings['api_key']
    
    try:
        event = stripe.Webhook.construct_event(
            payload, sig_header, stripe_settings.settings['webhook_secret']
        )
    except stripe.error.SignatureVerificationError:
        raise HTTPException(status_code=400, detail="Invalid signature")
    except Exception:
        raise HTTPException(status_code=400, detail="Webhook error")

    event_type = event["type"]
    payment_intent = event["data"]["object"]

    # Retrieve order_id from Stripe metadata (best practice)
    order_id = payment_intent.get("metadata", {}).get("order_id")
    if not order_id:
        raise HTTPException(status_code=400, detail="Order ID not found in metadata")

    # Fetch order from DB
    order = db.query(Order).filter(Order.order_id == str(order_id)).first()
    if not order:
        raise HTTPException(status_code=404, detail=f"Order {order_id} not found")

    if event_type == "payment_intent.succeeded":
        order.payment_status = PaymentStatus.paid
        order.payment_intent_id = payment_intent["id"]
        db.commit()
        print(f"💰 Payment succeeded for order {order_id}")

    elif event_type == "payment_intent.payment_failed":
        order.payment_status = PaymentStatus.failed
        order.payment_intent_id = payment_intent["id"]
        db.commit()
        print(f"❌ Payment failed for order {order_id}")

    elif event_type == "payment_intent.canceled":
        order.payment_status = PaymentStatus.canceled
        order.payment_intent_id = payment_intent["id"]
        db.commit()
        print(f"⚠️ Payment canceled for order {order_id}")

    return {"status": "success"}

log = logging.getLogger("paypal-webhook")

def get_access_token(db: Session):
    paypal = db.query(PaymentMethodSettings).filter(PaymentMethodSettings.payment_method == PaymentMethod.paypal).first()
    if not paypal or not paypal.settings or not paypal.settings.get("api_base_url"):
        raise HTTPException(status_code=501, detail="can't get access token, paypal not configured !")
    
    resp = requests.post(
        f"{paypal.settings['api_base_url']}/v1/oauth2/token",
        auth=(paypal.settings["client_id"], paypal.settings["secret"]),
        data={"grant_type": "client_credentials"},
    )
    print("\n\n\n","*"*100,"\n")
    
    print(resp.json())
    print("paypal client_id:\n",paypal.settings["client_id"],"paypal secret:\n", paypal.settings["secret"])
    return resp.json()["access_token"]

class PaypalApproveResponse(BaseModel):
    orderId: str

@router.post("/paypal/capture-order")
def capture_order(paypalResponse: PaypalApproveResponse, db: Session = Depends(get_db)):
    order = db.query(Order).filter(Order.payment_intent_id == paypalResponse.orderId).first()
    if not order:
        raise HTTPException(status_code=404, detail="No order found with transaction id: " + paypalResponse.orderId)
    
    paypal = db.query(PaymentMethodSettings).filter(PaymentMethodSettings.payment_method == PaymentMethod.paypal).first()
    if not paypal or not paypal.settings or not paypal.settings.get("api_base_url"):
        raise HTTPException(status_code=501, detail="cannot capture order, paypal not configured !")
    
    token = get_access_token(db)
    resp = requests.post(
        f"{paypal.settings['api_base_url']}/v2/checkout/orders/{paypalResponse.orderId}/capture",
        headers={"Authorization": f"Bearer {token}", "Content-Type": "application/json"},
    )
    
    response = {"orderId": order.order_id, "amount": order.total}
    return response

@router.post("/paypal/create-order")
def create_paypal_order(payment_request: PaymentRequest, db: Session = Depends(get_db), user: User = Depends(get_optional_user)):
    # 1. Verify order items
    subtotal = 0
    currency = "USD"  # you can make this dynamic if your store supports multiple currencies

    for ordered_product in payment_request.orderedMarchendise:
        verifySingleOrder(ordered_product, db)

        # get product price (discounted if available)
        product = db.query(Product).filter(Product.product_id == ordered_product.productId).first()
        price = product.discount_price if product.discount_price else product.price
        subtotal += price * ordered_product.quantity

    # 2. Verify shipping
    customer_shipping = verifyShipping(payment_request.shipping, db)

    # add shipping cost
    shipping_cost = customer_shipping["price"]
    total_amount = subtotal + shipping_cost

    # 3. Create order in DB (pending statuses)
    order = Order(
        first_name=payment_request.contactInformation.firstName,
        last_name=payment_request.contactInformation.lastName,        
        phone_number=payment_request.contactInformation.phoneNumber,
        address_line_1=payment_request.shipping.addressLine1,
        address_line_2=payment_request.shipping.addressLine2,
        zip_code=payment_request.shipping.zipCode,
        country_id=payment_request.shipping.countryId,
        state_id=payment_request.shipping.stateId,
        city=payment_request.shipping.city,  # Now storing city as string

        customer_shipping_carrier=customer_shipping["carrier"],
        customer_shipping_service_name=customer_shipping["service_name"],
        customer_shipping_service_type=customer_shipping["service_type"],
        customer_shipping_service_estimated_days=customer_shipping["estimated_days"],
        customer_shipping_cost=shipping_cost,

        subtotal=subtotal,        
        payment_method=PaymentMethod.paypal,
        total=total_amount,
        order_status=OrderStatus.pending,
        payment_status=PaymentStatus.pending,        
    )
    
    if user:
        order.user_id = user.user_id
    elif payment_request.contactInformation.email:
        order.email = payment_request.contactInformation.email
    else:
        raise HTTPException(status_code=400, detail="Email is required for guest checkout")
    
    db.add(order)
    db.commit()
    db.refresh(order)

    # 3.1 Insert OrderItems snapshot
    for ordered_product in payment_request.orderedMarchendise:
        product = db.query(Product).filter(Product.product_id == ordered_product.productId).first()
        price = product.discount_price if product.discount_price else product.price

        order_item = OrderItem(
            order_id=order.order_id,
            product_id=product.product_id,
            variation_id=ordered_product.variationId,
            product_name=product.product_name,
            quantity=ordered_product.quantity,
            unit_price=price,
            total_price=price * ordered_product.quantity,
        )
        db.add(order_item)
    db.commit()

    # 4. Create PayPal order via API
    token = get_access_token(db)
    country = db.query(Country).filter(Country.id == payment_request.shipping.countryId).first()
    state = db.query(State).filter(State.id == payment_request.shipping.stateId).first()   
    
    paypal = db.query(PaymentMethodSettings).filter(PaymentMethodSettings.payment_method == PaymentMethod.paypal).first()
    if not paypal or not paypal.settings or not paypal.settings.get("api_base_url"):
        raise HTTPException(status_code=501, detail="cannot create order, paypal not configured !")
    
    resp = requests.post(
        f"{paypal.settings['api_base_url']}/v2/checkout/orders",
        headers={
            "Authorization": f"Bearer {token}",
            "Content-Type": "application/json",
        },
        json={
            "intent": "CAPTURE",
            "purchase_units": [
                {
                    "custom_id": str(order.order_id),   # ✅ PayPal will echo this in captures
                    "reference_id": str(order.order_id),  # ✅ helpful for webhooks
                    "amount": {
                        "currency_code": currency,
                        "value": f"{total_amount:.2f}"
                    },
                    "shipping": {
                        "name": {
                            "full_name": f"{payment_request.contactInformation.firstName} {payment_request.contactInformation.lastName}"
                        },
                        "address": {
                            "address_line_1": payment_request.shipping.addressLine1,
                            "address_line_2": payment_request.shipping.addressLine2,
                            "admin_area_2": payment_request.shipping.city,  # Using the city string directly
                            "admin_area_1": str(state.iso2) if state else "",
                            "postal_code": payment_request.shipping.zipCode,
                            "country_code": f"{country.iso2}" if country else "US"
                        }
                    }
                }
            ],
            "application_context": {
                "shipping_preference": "SET_PROVIDED_ADDRESS"
            }
        },
    )

    if resp.status_code >= 400:
        raise HTTPException(status_code=resp.status_code, detail=resp.json())

    paypal_order = resp.json()

    # 5. Save PayPal order ID into DB
    order.payment_intent_id = paypal_order["id"]  # reuse same field for stripe/paypal ID
    db.commit()

    # 6. Return info to frontend
    return {
        "paypal_order_id": paypal_order["id"],
        "order_id": order.order_id,
        "amount": total_amount,
        "currency": currency,
        "paypal_response": paypal_order
    }

def verify_webhook_signature(
    transmission_id: str,
    transmission_time: str,
    cert_url: str,
    auth_algo: str,
    transmission_sig: str,
    webhook_event: dict,
    db: Session = Depends(get_db)
) -> bool:
    """
    Verifies the webhook with PayPal's verification API (synchronous via 'requests').
    """
    paypal = db.query(PaymentMethodSettings).filter(PaymentMethodSettings.payment_method == PaymentMethod.paypal).first()
    if not paypal or not paypal.settings or not paypal.settings.get("api_base_url"):
        raise HTTPException(status_code=501, detail="can't verify webhook signature, paypal not configured !")
    
    url = f"{paypal.settings['api_base_url']}/v1/notifications/verify-webhook-signature"
    resp = requests.post(
        url,
        auth=(paypal.settings["client_id"], paypal.settings["secret"]),
        json={
            "transmission_id": transmission_id,
            "transmission_time": transmission_time,
            "cert_url": cert_url,
            "auth_algo": auth_algo,
            "transmission_sig": transmission_sig,
            "webhook_id": paypal.settings["webhook_id"],
            "webhook_event": webhook_event,
        },
        timeout=10,
    )
    try:
        data = resp.json()
    except Exception:
        log.exception("Failed to parse PayPal verify response")
        return False

    ok = data.get("verification_status") == "SUCCESS"
    if not ok:
        log.warning("Webhook verify failed: %s", data)
    return ok

# (Optional) very simple idempotency memory to avoid double-processing in dev
PROCESSED_EVENT_IDS = set()

@router.post("/paypal/webhook")
async def paypal_webhook(request: Request, db: Session = Depends(get_db)):
    raw = await request.body()
    if not raw:
        return PlainTextResponse("empty body", status_code=400)

    try:
        event = json.loads(raw)
    except Exception:
        log.exception("Invalid JSON body: %s", raw[:500])
        return PlainTextResponse("invalid json", status_code=400)

    # Signature headers
    h = request.headers
    transmission_id  = h.get("paypal-transmission-id")
    transmission_time = h.get("paypal-transmission-time")
    cert_url = h.get("paypal-cert-url")
    auth_algo = h.get("paypal-auth-algo")
    transmission_sig = h.get("paypal-transmission-sig")

    if not all([transmission_id, transmission_time, cert_url, auth_algo, transmission_sig]):
        log.warning("Missing PayPal signature headers: %s", dict(h))
        return PlainTextResponse("missing signature headers", status_code=400)

    # Verify signature
    if not verify_webhook_signature(
        transmission_id, transmission_time, cert_url, auth_algo, transmission_sig, event, db
    ):
        return PlainTextResponse("invalid signature", status_code=400)

    # Idempotency
    event_id = event.get("id")
    if event_id in PROCESSED_EVENT_IDS:
        return PlainTextResponse("already processed", status_code=200)
    PROCESSED_EVENT_IDS.add(event_id)

    # Handle event
    event_type = event.get("event_type")
    resource = event.get("resource", {}) or {}
    try:
        if event_type == "PAYMENT.CAPTURE.COMPLETED":
            order_id = resource.get("custom_id")        
            if order_id:
                order = db.query(Order).filter(Order.order_id == order_id).first()
                if order:
                    order.payment_status = PaymentStatus.paid
                    db.commit()

        elif event_type == "PAYMENT.CAPTURE.DENIED":
            order_id = (
                resource.get("supplementary_data", {})
                        .get("related_ids", {})
                        .get("order_id")
            )
            if order_id:
                order = db.query(Order).filter(Order.order_id == order_id).first()
                if order:
                    order.payment_status = PaymentStatus.failed
                    db.commit()

        elif event_type == "PAYMENT.CAPTURE.REFUNDED":
            order_id = (
                resource.get("supplementary_data", {})
                        .get("related_ids", {})
                        .get("order_id")
            )
            if order_id:
                order = db.query(Order).filter(Order.order_id == order_id).first()
                if order:
                    order.payment_status = PaymentStatus.refunded
                    db.commit()

        elif event_type == "CHECKOUT.ORDER.APPROVED":
            # No capture yet — do nothing
            pass

        else:
            # Ignore unhandled PayPal events
            pass

    except Exception as e:
        db.rollback()
        raise

    return {"ok": 200}

class CreateWebHook(BaseModel):
    domain: str = Field(..., max_length=50)

@router.post("/paypal/create-webhook")
def create_paypal_webhook(create_webhook_request: CreateWebHook, db: Session = Depends(get_db)):
    """
    Create PayPal webhook for capture success, denial, refund, and checkout approval
    """
    paypal = db.query(PaymentMethodSettings).filter(PaymentMethodSettings.payment_method == PaymentMethod.paypal).first()
    if not paypal or not paypal.settings or not paypal.settings.get("api_base_url"):
        raise HTTPException(status_code=501, detail="can't create webhook, paypal not configured!")

    token = get_access_token(db)
    headers = {
        "Content-Type": "application/json",
        "Authorization": f"Bearer {token}",
    }

    payload = {
        "url": f"{create_webhook_request.domain}/payment/paypal/webhook",
        "event_types": [
            {"name": "PAYMENT.CAPTURE.COMPLETED"},
            {"name": "PAYMENT.CAPTURE.DENIED"},
            {"name": "PAYMENT.CAPTURE.REFUNDED"},
            {"name": "CHECKOUT.ORDER.APPROVED"},
        ],
    }

    if not paypal.settings.get("webhook_id"):
        # Create new webhook
        resp = requests.post(
            f"{paypal.settings['api_base_url']}/v1/notifications/webhooks",
            headers=headers,
            json=payload
        )
        if resp.status_code != 201:
            raise HTTPException(status_code=resp.status_code, detail=resp.text)

        data = resp.json()
        webhook_id = data.get("id")
        
        # FIX: Properly update the settings and mark as modified
        updated_settings = paypal.settings.copy()
        updated_settings["webhook_id"] = webhook_id
        paypal.settings = updated_settings
        
        db.commit()
        db.refresh(paypal)
        
        print(f"✅ Webhook created and saved to DB. Webhook ID: {webhook_id}")
        return {"message": "Webhook created", "webhook_id": webhook_id}
    else:
        # Update existing webhook
        patch_ops = [
            {
                "op": "replace",
                "path": "/url",
                "value": payload["url"]
            },
            {
                "op": "replace",
                "path": "/event_types",
                "value": payload["event_types"]
            }
        ]

        resp = requests.patch(
            f"{paypal.settings['api_base_url']}/v1/notifications/webhooks/{paypal.settings['webhook_id']}",
            headers=headers,
            json=patch_ops
        )
        
        if resp.status_code not in (200, 204):
            raise HTTPException(status_code=resp.status_code, detail=resp.text)

        updated = resp.json() if resp.status_code == 200 else {"webhook_id": paypal.settings["webhook_id"]}
        return {"message": "Webhook updated", "webhook": updated}

@router.get("/paypal/webhooks")
def list_paypal_webhooks(db: Session = Depends(get_db)):
    """
    List all PayPal webhooks
    """
    token = get_access_token(db)
    headers = {
        "Content-Type": "application/json",
        "Authorization": f"Bearer {token}",
    }

    paypal = db.query(PaymentMethodSettings).filter(PaymentMethodSettings.payment_method == PaymentMethod.paypal).first()
    if not paypal or not paypal.settings or not paypal.settings.get("api_base_url"):
        raise HTTPException(status_code=501, detail="can't list webhooks, paypal not configured !")
    
    resp = requests.get(
        f"{paypal.settings['api_base_url']}/v1/notifications/webhooks",
        headers=headers
    )
    return resp.json()

@router.delete("/paypal/webhooks/")
def delete_paypal_webhook(db: Session = Depends(get_db)):
    paypal = db.query(PaymentMethodSettings).filter(PaymentMethodSettings.payment_method == PaymentMethod.paypal).first()
    if not paypal or not paypal.settings or not paypal.settings.get("api_base_url"):
        raise HTTPException(status_code=501, detail="can't delete webhook, paypal not configured!")
    
    # Check if there's a webhook_id to delete
    if not paypal.settings.get("webhook_id"):
        raise HTTPException(status_code=404, detail="No webhook found to delete")

    token = get_access_token(db)
    headers = {
        "Content-Type": "application/json",
        "Authorization": f"Bearer {token}",
    }

    webhook_id_to_delete = paypal.settings["webhook_id"]
    
    resp = requests.delete(
        f"{paypal.settings['api_base_url']}/v1/notifications/webhooks/{webhook_id_to_delete}",
        headers=headers
    )

    if resp.status_code == 204:
        # ✅ CRITICAL: Remove webhook_id from database after successful deletion
        updated_settings = paypal.settings.copy()
        updated_settings["webhook_id"] = None
        paypal.settings = updated_settings
        db.commit()
        db.refresh(paypal)
        
        return {"message": f"Webhook {webhook_id_to_delete} deleted successfully"}
    else:
        raise HTTPException(status_code=resp.status_code, detail=resp.text)

class PaypalSettings(BaseModel):
    api_base_url: str = Field(..., max_length=255)
    client_id: str = Field(..., max_length=255)
    secret: str = Field(..., max_length=255)    

@router.get("/paypal/settings")
def get_paypal_settings(db: Session = Depends(get_db)):
    paypal = (
        db.query(PaymentMethodSettings)
        .filter(PaymentMethodSettings.payment_method == PaymentMethod.paypal)
        .first()
    )
    
    if paypal and paypal.settings:
        sensitive_fields = ["client_id", "secret"]
        masked_settings = paypal.settings.copy()
        
        for field in sensitive_fields:
            if field in masked_settings and masked_settings[field]:
                masked_settings[field] = "***************"
        
        return {**paypal.__dict__, "settings": masked_settings}
    
    return paypal

@router.put("/paypal/settings")
def update_paypal_settings(settings: PaypalSettings, db: Session = Depends(get_db)):
    # Fetch existing PayPal settings
    paypal = (
        db.query(PaymentMethodSettings)
        .filter(PaymentMethodSettings.payment_method == PaymentMethod.paypal)
        .first()
    )

    if not paypal:
        # Create new record
        paypal = PaymentMethodSettings(
            payment_method=PaymentMethod.paypal,
            settings=settings.dict(),
            created_at=datetime.datetime.now(),
            updated_at=datetime.datetime.now(),
        )
        db.add(paypal)
    else:
        # Update existing record
        paypal.settings = settings.dict()
        paypal.updated_at = datetime.datetime.now()

    db.commit()
    db.refresh(paypal)
    return {"message": "PayPal settings saved", "settings": paypal.settings}

class PaymentMethodStatus(BaseModel):
    stripe: bool
    paypal: bool 
    cash_on_delivery: bool

@router.get("/payment-public-key")
def get_payment_public_key(payment_method: str, db: Session = Depends(get_db)):
    if payment_method == "paypal":
        paypal = db.query(PaymentMethodSettings).filter(PaymentMethodSettings.payment_method == PaymentMethod.paypal).first()
        if not paypal or not paypal.settings or not paypal.settings.get("api_base_url"):
            raise HTTPException(status_code=501, detail="can't get access token, paypal not configured !")
        return paypal.settings["client_id"]
    else:
        stripe_settings = (
            db.query(PaymentMethodSettings)
            .filter(PaymentMethodSettings.payment_method == PaymentMethod.stripe)
            .first()
        )
        if not stripe_settings or not stripe_settings.settings or not stripe_settings.settings.get('public_key'):
            raise HTTPException(status_code=501, detail="can't get public key, stripe not configured !")
        return stripe_settings.settings['public_key']

@router.get("/payment-methods/status")
def get_payment_methods_status(db: Session = Depends(get_db)):
    try:
        payment_methods = db.query(PaymentMethodSettings).all()
        
        for method in payment_methods:
            print(f"Method: {method.payment_method}, Settings: {method.settings}")
        
        status = {
            "stripe": False,
            "paypal": False,
            "cash_on_delivery": False
        }
        
        for method in payment_methods:
            # Map enum to string name
            if method.payment_method == PaymentMethod.stripe:
                method_name = "stripe"
            elif method.payment_method == PaymentMethod.paypal:
                method_name = "paypal" 
            elif method.payment_method == PaymentMethod.cod:
                method_name = "cash_on_delivery"
            else:
                continue
            
            # Force check settings
            if method.settings and isinstance(method.settings, dict):
                status[method_name] = method.settings.get("enabled", False)
                print(f"Setting {method_name} to {status[method_name]}")
            else:
                status[method_name] = False
                print(f"Setting {method_name} to default False")
        
        return status
        
    except Exception as e:
        print(f"Error in GET: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Failed to get payment methods: {str(e)}")

@router.put("/payment-methods/status")
def update_payment_methods_status(status: PaymentMethodStatus, db: Session = Depends(get_db)):
    try:
        print(f"Received status update: {status.dict()}")
        
        payment_methods = {
            "stripe": PaymentMethod.stripe,
            "paypal": PaymentMethod.paypal, 
            "cash_on_delivery": PaymentMethod.cod
        }
        
        for method_name, method_enum in payment_methods.items():
            enabled = getattr(status, method_name)
            print(f"Processing {method_name}: {enabled}")
            
            payment_setting = (
                db.query(PaymentMethodSettings)
                .filter(PaymentMethodSettings.payment_method == method_enum)
                .first()
            )
            
            if not payment_setting:
                print(f"Creating new setting for {method_name}")
                payment_setting = PaymentMethodSettings(
                    payment_method=method_enum,
                    settings={"enabled": enabled},
                    created_at=datetime.datetime.now(),
                    updated_at=datetime.datetime.now(),
                )
                db.add(payment_setting)
            else:
                print(f"Updating existing setting for {method_name}, current: {payment_setting.settings}")
                
                # FORCE SQLAlchemy to detect the change by creating a NEW dict
                current_settings = payment_setting.settings or {}
                new_settings = {**current_settings, "enabled": enabled}
                payment_setting.settings = new_settings
                payment_setting.updated_at = datetime.datetime.now()
            
            db.flush()
        
        db.commit()
        print("Commit successful")
        
        # Verify
        updated_settings = db.query(PaymentMethodSettings).all()
        for setting in updated_settings:
            print(f"After update - Method: {setting.payment_method}, Settings: {setting.settings}")
        
        return {"message": "All payment method statuses updated"}
    
    except Exception as e:
        db.rollback()
        print(f"Error: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Failed to update payment methods: {str(e)}")