from fastapi import APIRouter,HTTPException,Depends
from datetime import timedelta
import sys
import requests
from authentification import create_access_token
from database import get_db
from models import *
from typing import  Dict, List, Optional,Tuple,Any
from urllib.parse import *
from enum import Enum as PyEnum
import time
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session
router = APIRouter(prefix="/shipping/fedex", tags=["shipping"])

shipping_rates_cash = {}
shipping_rates_cash_limit = 1 * 1024 * 1024  # 1MB
shipping_rate_cash_expiry_time_delta = 1 * 3600

def _cache_size_bytes():
    """Rough estimate of cache size in bytes."""
    return sum(sys.getsizeof(v) + sys.getsizeof(k) for k, v in shipping_rates_cash.items())

def cache_shipping_rates(country: str, zip_code: str, rates: list, ttl: int = shipping_rate_cash_expiry_time_delta):
    key = f"{country}:{zip_code}"
    shipping_rates_cash[key] = {
        "rates": rates,
        "expires": time.time() + ttl,
        "created": time.time(),
    }
    _evict_if_needed()

def get_cached_shipping_rates(country: str, zip_code: str):
    key = f"{country}:{zip_code}"
    entry = shipping_rates_cash.get(key)
    if entry and entry["expires"] > time.time():
        return entry["rates"]
    # expired or missing → remove
    if key in shipping_rates_cash:
        del shipping_rates_cash[key]
    return None

def _evict_if_needed():
    """Evict expired and oldest items if over memory limit."""
    # Step 1: remove expired
    now = time.time()
    for k in list(shipping_rates_cash.keys()):
        if shipping_rates_cash[k]["expires"] <= now:
            del shipping_rates_cash[k]

    # Step 2: enforce size limit
    while _cache_size_bytes() > shipping_rates_cash_limit and shipping_rates_cash:
        # find oldest entry
        oldest_key = min(shipping_rates_cash, key=lambda k: shipping_rates_cash[k]["created"])
        del shipping_rates_cash[oldest_key]

# FEDEX_API_KEY = "l770c1935affdb4276afcc6f16679dad34"
# FEDEX_API_SECRET = "898fd8a058de466ebd4119f76e9c1c14"
# FEDEX_ACCOUNT_NUMBER = "740561073"

# FedEx URLs
FEDEX_AUTH_ROUTE = "/oauth/token"
FEDEX_RATE_ROUTE = "/rate/v1/rates/quotes"
FEDEX_TRACK_ROUTE = "/track/v1/trackingnumbers"
FEDEX_ADDRESS_ROUTE = "/address/v1/addresses/resolve"
FEDEX_SHIPPMENT_ROUTE = "/ship/v1/shipments"


# @router.get("/token")
_access_token = None
_token_expiry = 0  # timestamp when token expires

def get_access_token(db:Session ):
    """Fetch OAuth token from FedEx, cache until expiry"""
    global _access_token, _token_expiry

    # If token exists and is not expired, return it
    fedex=db.query(CarrierSetting).filter(CarrierSetting.carrier_name=="fedex").first()
    if not fedex :
        raise HTTPException(status_code=403,detail="Fedex settings not configured")
    
    if _access_token and time.time() < _token_expiry:
        return _access_token

    # Otherwise, request a new token
    response = requests.post(
    urljoin(fedex.settings["credentials"]["api_url"], FEDEX_AUTH_ROUTE),
    data={
        "grant_type": "client_credentials",
        "client_id": fedex.settings["credentials"]["api_key"],
        "client_secret": fedex.settings["credentials"]["api_secret"],
    },
)
    response.raise_for_status()
    data = response.json()
    _access_token = data["access_token"]

    # Set expiry slightly earlier than actual to avoid edge cases
    expires_in = data.get("expires_in", 3600)  # usually 3600 seconds
    _token_expiry = time.time() + expires_in - 60  # renew 1 min before expiry

    return _access_token


class Packaging(BaseModel):
    weight:float # in LB
    height:float
    width:float
    length:float
    dimensions_units:Optional[str] = Field(min_length=2,max_length=10,default="IN")
    weight_unit:Optional[str] = Field(min_length=2,max_length=10,default="LB")


order_number="794910853714"

class PricingMode(BaseModel):
    dropoff : str
    pickup : str

class Address(BaseModel):
    name: str
    company: Optional[str] = None
    phone: str
    country: str
    state: str
    city: str
    zip: str
    street1: str
    street2: Optional[str] = None

class FedexCredentials(BaseModel):
    account_number: str
    api_key: str
    api_secret: str
    api_url: str

class FedExRateType(str, PyEnum):
    ACCOUNT = "ACCOUNT"   # Merchant’s account-specific (discounted) rates
    LIST = "LIST"         # Standard published FedEx rates (no discounts)
    RETAIL = "RETAIL"     # Walk-in counter / retail store rates (often higher)
    PREFERRED = "PREFERRED"  # Sometimes FedEx accounts have a preferred rate structure
    PAYOR_ACCOUNT = "PAYOR_ACCOUNT"  # Rate based on payor’s account terms
    PAYOR_LIST = "PAYOR_LIST"        # List rates applied for payor
    PAYOR_RETAIL = "PAYOR_RETAIL"    # Retail rates applied for payor
    ONE_RATE = "ONE_RATE"

class FedexServices(str, PyEnum):
    from enum import Enum

class FedExServiceType(str, PyEnum):
    FEDEX_INTERNATIONAL_PRIORITY_EXPRESS = "FEDEX_INTERNATIONAL_PRIORITY_EXPRESS"
    INTERNATIONAL_FIRST = "INTERNATIONAL_FIRST"
    FEDEX_INTERNATIONAL_PRIORITY = "FEDEX_INTERNATIONAL_PRIORITY"
    FEDEX_FREIGHT_PRIORITY = "FEDEX_FREIGHT_PRIORITY"
    FEDEX_FREIGHT_ECONOMY = "FEDEX_FREIGHT_ECONOMY"
    INTERNATIONAL_ECONOMY = "INTERNATIONAL_ECONOMY"
    FEDEX_GROUND = "FEDEX_GROUND"
    FIRST_OVERNIGHT = "FIRST_OVERNIGHT"
    FEDEX_FIRST_FREIGHT = "FEDEX_FIRST_FREIGHT"
    FEDEX_1_DAY_FREIGHT = "FEDEX_1_DAY_FREIGHT"
    FEDEX_2_DAY_FREIGHT = "FEDEX_2_DAY_FREIGHT"
    FEDEX_3_DAY_FREIGHT = "FEDEX_3_DAY_FREIGHT"
    INTERNATIONAL_PRIORITY_FREIGHT = "INTERNATIONAL_PRIORITY_FREIGHT"
    INTERNATIONAL_ECONOMY_FREIGHT = "INTERNATIONAL_ECONOMY_FREIGHT"
    FEDEX_INTERNATIONAL_CONNECT_PLUS = "FEDEX_INTERNATIONAL_CONNECT_PLUS"
    FEDEX_INTERNATIONAL_DEFERRED_FREIGHT = "FEDEX_INTERNATIONAL_DEFERRED_FREIGHT"
    INTERNATIONAL_PRIORITY_DISTRIBUTION = "INTERNATIONAL_PRIORITY_DISTRIBUTION"
    INTERNATIONAL_DISTRIBUTION_FREIGHT = "INTERNATIONAL_DISTRIBUTION_FREIGHT"
    INTL_GROUND_DISTRIBUTION = "INTL_GROUND_DISTRIBUTION"
    GROUND_HOME_DELIVERY = "GROUND_HOME_DELIVERY"
    SMART_POST = "SMART_POST"
    PRIORITY_OVERNIGHT = "PRIORITY_OVERNIGHT"
    STANDARD_OVERNIGHT = "STANDARD_OVERNIGHT"
    FEDEX_2_DAY = "FEDEX_2_DAY"
    FEDEX_2_DAY_AM = "FEDEX_2_DAY_AM"
    FEDEX_EXPRESS_SAVER = "FEDEX_EXPRESS_SAVER"
    SAME_DAY = "SAME_DAY"
    SAME_DAY_CITY = "SAME_DAY_CITY"
    TRANSBORDER_DISTRIBUTION = "TRANSBORDER_DISTRIBUTION"
    FEDEX_FIRST = "FEDEX_FIRST"
    FEDEX_ECONOMY = "FEDEX_ECONOMY"
    FEDEX_PRIORITY = "FEDEX_PRIORITY"
    FEDEX_PRIORITY_EXPRESS = "FEDEX_PRIORITY_EXPRESS"
    FEDEX_PRIORITY_EXPRESS_FREIGHT = "FEDEX_PRIORITY_EXPRESS_FREIGHT"
    FEDEX_PRIORITY_FREIGHT = "FEDEX_PRIORITY_FREIGHT"
    FEDEX_ECONOMY_FREIGHT = "FEDEX_ECONOMY_FREIGHT"
    FEDEX_REGIONAL_ECONOMY = "FEDEX_REGIONAL_ECONOMY"
    FEDEX_REGIONAL_ECONOMY_FREIGHT = "FEDEX_REGIONAL_ECONOMY_FREIGHT"
    FEDEX_ECONOMY_SELECT = "FEDEX_ECONOMY_SELECT"

class FedexSettings(BaseModel):
    enabled: bool
    display_rates: bool
    pricing_mode: str = Field(max_length=40, default="USE_SCHEDULED_PICKUP", description="use USE_SCHEDULED_PICKUP or DROPOFF_AT_FEDEX_LOCATION")
    default_packaging: Packaging
    shipper_address: Address
    credentials: FedexCredentials
    allowed_services: List[FedExServiceType] = []
    rate_type: FedExRateType

class GetShpippingRatesRequest(BaseModel):
    packages:Optional[List[Packaging]]=None
    countryIso2:str
    zipCode:str = Field(...,min_length=1,max_length=10)
    # countryId
    # stateId


def get_shipping_rates(rates_request:GetShpippingRatesRequest,db:Session):
    fedex = db.query(CarrierSetting).filter(CarrierSetting.carrier_name=="fedex").first()
    if not fedex or fedex.settings["enabled"]==False:
        return []
    
    cached = get_cached_shipping_rates(rates_request.countryIso2, rates_request.zipCode)
    if cached:
        # sign on return
        signed_rates = [
            {
                **rate,
                "signature": create_access_token(rate, expires_delta=timedelta(minutes=15))
            }
            for rate in cached
            if rate["service_type"] in fedex.settings["allowed_services"]
        ]
        # return {"source": "cache", "rates": signed_rates}
        return signed_rates

    # otherwise fetch from FedEx
    token = get_access_token(db)
    shipper_postal_code = fedex.settings["shipper_address"]["zip"]
    shipper_country = fedex.settings["shipper_address"]["country"]


    recipient_postal_code = rates_request.zipCode
    recipient_country = rates_request.countryIso2
    recipient_residential = True

    # pickup_type = "DROPOFF_AT_FEDEX_LOCATION"
    pickup_type = fedex.settings["pricing_mode"].upper()
    # rate_request_types = ["LIST", "ACCOUNT"]
    rate_request_types = [fedex.settings["rate_type"]]
    if not rates_request.packages:
        default_package=Packaging(
            dimensions_units=fedex.settings["default_packaging"]["dimensions_units"].upper(),
            weight_unit=fedex.settings["default_packaging"]["weight_unit"].upper(),
            height=fedex.settings["default_packaging"]["height"],
            width=fedex.settings["default_packaging"]["width"],
            length=fedex.settings["default_packaging"]["length"],
            weight=fedex.settings["default_packaging"]["weight"],
            )
        rates_request.packages= [default_package]
    requested_packages = [{
        # "sequenceNumber": i+1,
        "weight": {"units": package.weight_unit, "value":package.weight},
        "dimensions":
        {
            "length": package.length,
            "width": package.width,
            "height": package.height,
            "units": package.dimensions_units
            }
        } for package in rates_request.packages]
    

    # Hardcoded shipment data (replace with real order info later)    
    shipment_data = {
        "accountNumber": {"value": fedex.settings["credentials"]["account_number"]},
        "rateRequestControlParameters": {
        "returnTransitTimes": True
        },
        "requestedShipment": {
            "shipDateStamp": (datetime.date.today() + datetime.timedelta(days=1)).isoformat(),
            "shipper": {
                "address": {
                    "postalCode": shipper_postal_code,
                    "countryCode": shipper_country,
                }
            },
            "recipient": {
                "address": {
                    "postalCode": recipient_postal_code,
                    "countryCode": recipient_country,
                    "residential": recipient_residential,
                }
            },
            "pickupType": pickup_type,
            "rateRequestType": rate_request_types,
            "requestedPackageLineItems":requested_packages,
        },
    }

    headers = {"Authorization": f"Bearer {token}"}
    resp = requests.post(urljoin(fedex.settings["credentials"]["api_url"],FEDEX_RATE_ROUTE), headers=headers, json=shipment_data)
    with open("fedex_response.json", "w", encoding="utf-8") as f:
        import json
        json.dump(resp.json(), f, indent=4, ensure_ascii=False)
    if resp.status_code != 200:
        raise HTTPException(status_code=401,detail=resp.text)
        # return {"error": resp.text}

    raw = resp.json()    
    
    
    simplified_rates = [
        {   "carrier":"FEDEX",
            "service_id": rate_reply_detail["serviceDescription"]["serviceId"],
            "service_name": rate_reply_detail["serviceName"],
            "service_type": rate_reply_detail["serviceType"],
            "price": rate_reply_detail["ratedShipmentDetails"][0]["totalNetFedExCharge"],
            "currency": rate_reply_detail["ratedShipmentDetails"][0]["currency"],
            # "estimated_days": rate_reply_detail.get("commit", {}).get("transit_days")
            "estimated_days": rate_reply_detail.get("operationalDetail", {}).get("deliveryDate")

        }
        for rate_reply_detail in raw["output"]["rateReplyDetails"]
        
    ]

    # store raw in cache
    cache_shipping_rates(rates_request.countryIso2, rates_request.zipCode, simplified_rates)

    # return signed
    signed_rates = [
        {**rate, "signature": create_access_token(rate, expires_delta=timedelta(minutes=15))}
        for rate in simplified_rates
        if rate["service_type"] in fedex.settings["allowed_services"]
    ]
                

    # return raw
    return signed_rates



class CreateShipmentRequest(BaseModel):
    packages:List[Packaging]
@router.post("/orders/{order_id}/create-shipment")
def create_shipment(order_id: str,shipment:CreateShipmentRequest,db:Session = Depends(get_db)):
    # ---- placeholder variables, fetch these from your DB ----
    # --- Shipper Info ---
    # shipper_address = {

    # }
    # order = db.query(Order).filter(Order.order_id==order_id).first()
    # if not order:
    #     raise HTTPException(404,detail=f"order not found {order_id}")
    shipper_address = {
        "streetLines": ["123 Store St."],
        "city": "StoreCity",
        "stateOrProvinceCode": "CA",
        "postalCode": "90001",
        "countryCode": "US"
    }

    shipper_contact = {
        "personName": "Store Manager",
        "companyName": "Store Inc",
        "phoneNumber": "1234567890",
        "emailAddress": "store@example.com"
    }

    shipper = {
        "contact": shipper_contact,
        "address": shipper_address
    }

    # --- Recipient Info ---
    recipient_address = {
        "streetLines": ["456 Customer Rd."],
        "city": "CustomerCity",
        "stateOrProvinceCode": "NY",
        "postalCode": "10001",
        "countryCode": "US"
    }

    recipient_contact = {
        "personName": "John Doe",
        "phoneNumber": "9876543210"
    }

    
    
    shipper = {
        "contact": shipper_contact,
        "address": shipper_address
    }

    # --- Recipient Info ---
    # recipient_address = {
    #     "streetLines": [order.address_line_1,order.address_line_2],
    #     "city": order.city.name,
    #     "stateOrProvinceCode": order.state.iso2,
    #     "postalCode": order.zip_code,
    #     "countryCode": order.country.iso2
    # }

    # recipient_contact = {
    #     "personName": f"{order.first_name} {order.last_name}",
    #     "phoneNumber": order.phone_number
    # }

    recipient = {
        "contact": recipient_contact,
        "address": recipient_address
    }

    # --- Label Spec ---
    label_specification = {
        "labelFormatType": "COMMON2D",
        "imageType": "PDF",
        # "labelStockType": "PAPER_4X6",
        "labelStockType": "PAPER_LETTER",
        "labelPrintingOrientation": "TOP_EDGE_OF_TEXT_FIRST"
    }

    # --- Packages Details ---
    fedex=db.query(CarrierSetting).filter(CarrierSetting.carrier_name=="fedex").first()
    if not fedex :
        raise HTTPException(status_code=403,detail="Fedex settings not configured")
    requested_packages = [{
        "sequenceNumber": i+1,
        "weight": {"units": package.weight_unit, "value":package.weight},
        "dimensions":
        {
            "length": package.length,
            "width": package.width,
            "height": package.height,
            "units": package.dimensions_units
            }
    } for i,package in shipment.packages]

    # --- Shipment Details ---
    pickup_type = "DROPOFF_AT_FEDEX_LOCATION"
    service_type = "FEDEX_GROUND"
    packaging_type = "YOUR_PACKAGING"
    ship_timestamp = "2025-09-06T12:00:00-05:00"

    shipping_charges_payment = {"paymentType": "SENDER"}

    # --- Main Payload ---
    payload = {
        "accountNumber": {"value": fedex.settings["credentials"]["account_number"]},
        "requestedShipment": {
            "shipper": shipper,
            "recipients": [recipient],
            "shippingChargesPayment": shipping_charges_payment,
            "serviceType": service_type,
            "packagingType": packaging_type,
            "pickupType": pickup_type,
            "shipTimestamp": ship_timestamp,
            "requestedPackageLineItems":requested_packages,
            "labelSpecification": label_specification,
            "labelResponseOptions": "URL_ONLY"
        },
        "labelResponseOptions": "URL_ONLY" # <-- must be an array
    }
    headers = {
        "Authorization": f"Bearer {get_access_token(db)}",
        "Content-Type": "application/json"
    }

    response = requests.post(
        # f"{FEDEX_BASE_URL}/ship/v1/shipments",
        urljoin(fedex.settings["credentials"]["api_url"],FEDEX_SHIPPMENT_ROUTE),
        json=payload,
        headers=headers
    )

    if response.status_code != 200:
        raise HTTPException(status_code=response.status_code, detail=response.text)

    data = response.json()
    
    # ---- extract info ----
    shipment_id = data.get("output", {}).get("transactionShipments", [{}])[0].get("shipmentId")
    tracking_number = data.get("output", {}).get("transactionShipments", [{}])[0].get("masterTrackingNumber")
    label_url = data.get("output", {}).get("transactionShipments", [{}])[0].get("label", {}).get("url")

    return data


@router.get("/settings", response_model=FedexSettings)
def get_fedex_settings(db: Session = Depends(get_db)):
    record = (
        db.query(CarrierSetting)
        .filter(CarrierSetting.carrier_name == "fedex")
        .first()
    )
    if not record:
        raise HTTPException(status_code=404, detail="FedEx settings not found")

    record.settings["some fucking field"] = "**********"
    record.settings["credentials"]["api_secret"] = "*************************"
    return record.settings


@router.put("/settings", response_model=FedexSettings)
def update_fedex_settings( settings: FedexSettings, db: Session = Depends(get_db)):
    """Fetch OAuth token from FedEx, cache until expiry"""
    global _access_token, _token_expiry
    try:
        response = requests.post(
            urljoin(settings.credentials.api_url, FEDEX_AUTH_ROUTE),
            data={
                "grant_type": "client_credentials",
                "client_id": settings.credentials.api_key,
                "client_secret": settings.credentials.api_secret,
            },
        )
        response.raise_for_status()
    
    except requests.HTTPError as e:
        # Get the status code and error details from the response
        status_code = response.status_code
        try:
            # Try to parse error details from response JSON
            error_detail = response.json()
        except ValueError:
            # Fall back to text if JSON parsing fails
            error_detail = response.text
        
        # Raise as FastAPI HTTPException
        raise HTTPException(
            status_code=status_code,
            detail=error_detail
        )
    data = response.json()
    _access_token = data["access_token"]

    
    expires_in = data.get("expires_in", 3600)  
    _token_expiry = time.time() + expires_in - 60 

    # return _access_token

    record = (
        db.query(CarrierSetting)
        .filter( CarrierSetting.carrier_name == "fedex")
        .first()
    )
    
    
    if not record:
        record = CarrierSetting(carrier_name="fedex", settings=settings.dict())
        db.add(record)
    else:
        record.settings = settings.dict()

    db.commit()
    db.refresh(record)
    return record.settings
