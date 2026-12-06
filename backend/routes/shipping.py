from typing import List, Optional, Iterator
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from models import *
from database import get_db
from pydantic import BaseModel
from sqlalchemy import or_, and_
from schemas import ShippingMethodCreate, ShippingMethodOut, ShippingRuleCreate, ShippingRuleOut,ShippingRuleUpdate
from routes.fedex import get_shipping_rates,GetShpippingRatesRequest,Packaging
from authentification import create_access_token
router = APIRouter(prefix="/admin/shipping")


# --- CRUD Shipping Methods ---

@router.post("/methods")
def create_shipping_method(data: ShippingMethodCreate, db: Session = Depends(get_db)):
    method = ShippingMethod(
        name=data.name,
        type=data.type,
        base_price=data.basePrice,
        estimated_days=data.estimatedDays,
        enabled=data.enabled
    )
    db.add(method)
    db.commit()
    db.refresh(method)
    return method


@router.get("/methods")
def list_shipping_methods(db: Session = Depends(get_db)):
    methods = db.query(ShippingMethod).all()
    x = []
    for method in methods:
        x.append(
            {
                "id":str(method.shipping_method_id),
                "name":method.name,
                "type":method.type,
                "basePrice":method.base_price,
                "enabled":method.enabled,
                "estimatedDays":method.estimated_days
            })
    return x

@router.get("/methods/enabled")
def list_enabled_shipping_methods(db: Session = Depends(get_db)):
    methods = db.query(ShippingMethod).filter(ShippingMethod.enabled==True).all()
    x = []
    for method in methods:
        x.append(
            {
                "id":method.shipping_method_id,
                "name":method.name,
                "type":method.type,
                "basePrice":method.base_price,
                "enabled":method.enabled,
                "estimatedDays":method.estimated_days
            })
    return x



@router.get("/methods/{method_id}", response_model=ShippingMethodOut)
def get_shipping_method(method_id: int, db: Session = Depends(get_db)):
    method = db.query(ShippingMethod).filter(ShippingMethod.shipping_method_id==method_id).first()
    if not method:
        raise HTTPException(status_code=404, detail="Shipping method not found")
    return method


@router.put("/methods/{method_id}")
def update_shipping_method(method_id: int, data: ShippingMethodCreate, db: Session = Depends(get_db)):
    method = db.query(ShippingMethod).filter(ShippingMethod.shipping_method_id==method_id).first()

    if not method:
        raise HTTPException(status_code=404, detail="Shipping method not found")
    method.name = data.name
    method.type = data.type
    method.base_price = data.basePrice
    method.enabled = data.enabled
    method.estimated_days = data.estimatedDays
    
    db.commit()
    db.refresh(method)
    return method


@router.delete("/methods/{method_id}")
def delete_shipping_method(method_id: int, db: Session = Depends(get_db)):
    method = db.query(ShippingMethod).filter(ShippingMethod.shipping_method_id==method_id).first()
    if not method:
        raise HTTPException(status_code=404, detail="Shipping method not found")
    db.delete(method)
    db.commit()
    return {"message": "Deleted"}


# --- CRUD Shipping Rules ---

@router.post("/rules")
def create_shipping_rule(data: ShippingRuleCreate, db: Session = Depends(get_db)):
    # Find method by name
    shipping_method = db.query(ShippingMethod).filter(
        ShippingMethod.name == data.shippingMethodName
    ).first()
    if not shipping_method:
        raise HTTPException(
            status_code=404,
            detail=f"No method found with name '{data.shippingMethodName}'"
        )

    # Validate countries if provided
    if data.countryIds:
        for cid in data.countryIds:
            country_exists = db.query(Country).filter(Country.id == cid).first()
            if not country_exists:
                raise HTTPException(
                    status_code=400,
                    detail=f"Country with ID {cid} not found"
                )

    # Validate states if provided
    if data.statesIds:
        for sid in data.statesIds:
            state_exists = db.query(State).filter(State.id == sid).first()
            if not state_exists:
                raise HTTPException(
                    status_code=400,
                    detail=f"State with ID {sid} not found"
                )

    # Create the rule with JSON arrays for multiple IDs
    rule = ShippingRule(
        method_id=shipping_method.shipping_method_id,
        area_level=data.areaLevel,
        country_ids=data.countryIds,  # ✅ store full list
        state_ids=data.statesIds,     # ✅ store full list
        price=data.price,
        enabled=data.enabled
    )

    db.add(rule)
    db.commit()
    db.refresh(rule)
    return rule

class GetCheckoutShippingRates(BaseModel):
    countryId:int
    stateId:int
    zipCode:str

@router.get("/rules")
def list_shipping_rules(
    country_id:Optional[int]=None,
    state_id:Optional[int]=None,
    db: Session = Depends(get_db)
):  
    query = db.query(ShippingRule)

    filters = []
            
    if country_id is not None:
        filters.append(ShippingRule.country_ids.contains([country_id]))
    if state_id is not None:
        filters.append(ShippingRule.state_ids.contains([state_id]))

    if filters:
        query = query.filter(or_(*filters))

    rules = query.distinct().all()
    result = []    
    
    for rule in rules:
        rule_dict = {
            "rule_id": rule.rule_id,
            "method_id": rule.method_id,
            "shipping_method_name": rule.method.name,  
            "type":rule.method.type,
            "price": rule.price,
            "enabled": rule.enabled,
            "area_level": rule.area_level,
            "country_ids": rule.country_ids or [],
            "state_ids": rule.state_ids or [],
            "estimated_days":rule.method.estimated_days
        }
        result.append(rule_dict)

    return result
    

@router.post("/rules/checkout")
def list_checkout_shipping_services(
    get_checkout_shipping_rates: GetCheckoutShippingRates,
    db: Session = Depends(get_db)
):  
    # Debug logging
    print(f"Debug - Received payload: countryId={get_checkout_shipping_rates.countryId}, stateId={get_checkout_shipping_rates.stateId}")
    
    if not get_checkout_shipping_rates.countryId:
        raise HTTPException(
            status_code=400,
            detail="countryId is required"
        )
    
    # First, let's manually check what's in the database
    all_rules = db.query(ShippingRule).all()
    print(f"Debug - Total rules in DB: {len(all_rules)}")
    
    for rule in all_rules:
        print(f"Rule ID: {rule.rule_id}, Area Level: {rule.area_level}, Country IDs: {rule.country_ids}, State IDs: {rule.state_ids}, Enabled: {rule.enabled}")
    
    # Query with explicit conditions
    query = db.query(ShippingRule).join(ShippingMethod)
    
    # IMPORTANT: Since country_ids is JSON column, we need to handle it properly
    # Try different approaches to query JSON arrays
    
    # Approach 1: Using contains
    country_id_str = str(get_checkout_shipping_rates.countryId)
    
    # For country-level rules
    country_conditions = [
        ShippingRule.area_level == "country",
        ShippingRule.enabled == True,
        ShippingMethod.enabled == True
    ]
    
    # Try different JSON query methods
    try:
        # Method 1: Using JSON_CONTAINS equivalent (MySQL/PostgreSQL specific)
        # For SQLite, contains might work differently
        country_conditions.append(ShippingRule.country_ids.contains([get_checkout_shipping_rates.countryId]))
    except:
        # Method 2: Cast to string and search
        country_conditions.append(ShippingRule.country_ids.cast(String).like(f'%{country_id_str}%'))
    
    # For state-level rules (if stateId provided)
    state_conditions = []
    if get_checkout_shipping_rates.stateId:
        state_id_str = str(get_checkout_shipping_rates.stateId)
        state_conditions = [
            ShippingRule.area_level == "state",
            ShippingRule.enabled == True,
            ShippingMethod.enabled == True
        ]
        
        try:
            state_conditions.append(ShippingRule.country_ids.contains([get_checkout_shipping_rates.countryId]))
            state_conditions.append(ShippingRule.state_ids.contains([get_checkout_shipping_rates.stateId]))
        except:
            state_conditions.append(ShippingRule.country_ids.cast(String).like(f'%{country_id_str}%'))
            state_conditions.append(ShippingRule.state_ids.cast(String).like(f'%{state_id_str}%'))
    
    # Build the query
    if state_conditions:
        query = query.filter(
            or_(
                and_(*country_conditions),
                and_(*state_conditions)
            )
        )
    else:
        query = query.filter(and_(*country_conditions))
    
    # Execute and debug
    rules = query.distinct().all()
    print(f"Debug - Found {len(rules)} rules with query")
    
    # Alternative approach: Query all and filter in Python
    all_enabled_rules = db.query(ShippingRule).join(ShippingMethod).filter(
        ShippingRule.enabled == True,
        ShippingMethod.enabled == True
    ).all()
    
    filtered_rules = []
    for rule in all_enabled_rules:        
        if rule.area_level == "country":            
            # Check if countryId is in country_ids JSON array
            
            
            from collections.abc import Iterable
            if not isinstance(rule.country_ids, Iterable):
                rule.country_ids = [rule.country_ids]
                
            if rule.country_ids and get_checkout_shipping_rates.countryId in rule.country_ids:
                filtered_rules.append(rule)
        elif rule.area_level == "state" and get_checkout_shipping_rates.stateId:
            # Check both country and state
            if (rule.country_ids and get_checkout_shipping_rates.countryId in rule.country_ids and
                rule.state_ids and get_checkout_shipping_rates.stateId in rule.state_ids):
                filtered_rules.append(rule)
    
    print(f"Debug - Found {len(filtered_rules)} rules with Python filtering")
    
    # Use whichever method found rules
    final_rules = rules if rules else filtered_rules
    
    # Process results
    currency = "USD"
    result = []
    fedex_get_shipping_rates_request = GetShpippingRatesRequest(countryIso2="US",zipCode="10001")
    for rule in final_rules:
        rule_dict = {
            "carrier": "FLAT_RATE",
            "service_id": str(rule.rule_id),
            "service_name": rule.method.name,
            "service_type": rule.method.type,
            "price": rule.price if rule.price else rule.method.base_price,
            "currency": currency,
            
            "estimated_days": rule.method.estimated_days,
            "area_level": rule.area_level,
            "signature": create_access_token(data={
                "carrier": "FLAT_RATE",
                "service_id": str(rule.rule_id),
                "service_name": rule.method.name,
                "service_type": rule.method.type,
                "price": rule.price if rule.price else rule.method.base_price,
                "currency": currency,
                "estimated_days": rule.method.estimated_days,
                "area_level": rule.area_level,
            })
        }        
        result.append(rule_dict)

    for x in get_shipping_rates(fedex_get_shipping_rates_request,db):
        result.append(x)
    
    return result


# Helper function to get country ISO2 from country ID
def get_country_iso2_from_id(country_id: int, db: Session) -> str:
    """
    Retrieve country ISO2 code from country ID.
    You need to implement this based on your database schema.
    """
    # Example implementation - adjust based on your Country model
    # from models import Country
    # country = db.query(Country).filter(Country.id == country_id).first()
    # if country:
    #     return country.iso2
    # return "US"  # Default fallback
    
    # For now, return a placeholder - you need to implement this properly
    return "US"


# Optional: If you want to merge rules more intelligently (handle overlaps)
def merge_shipping_rules(country_rules: List[ShippingRule], state_rules: List[ShippingRule]) -> List[ShippingRule]:
    """
    Merge country and state rules, with state rules taking precedence.
    """
    merged = []
    state_rule_by_method = {rule.method_id: rule for rule in state_rules}
    
    # Add all state rules
    merged.extend(state_rules)
    
    # Add country rules only if no state rule exists for that method
    for country_rule in country_rules:
        if country_rule.method_id not in state_rule_by_method:
            merged.append(country_rule)
    
    return merged 
    

@router.get("/rules/{rule_id}", response_model=ShippingRuleOut)
def get_shipping_rule(rule_id: int, db: Session = Depends(get_db)):
    rule = db.query(ShippingRule).filter_by(rule_id=rule_id).first()
    if not rule:
        raise HTTPException(status_code=404, detail="Shipping rule not found")
    return rule


@router.put("/rules/{rule_id}")
def update_shipping_rule(rule_id: int, data: ShippingRuleUpdate, db: Session = Depends(get_db)):
    rule = db.query(ShippingRule).filter(ShippingRule.rule_id == rule_id).first()
    if not rule:
        raise HTTPException(status_code=404, detail="Shipping rule not found")

    update_data = data.dict(exclude_unset=True)

    # ✅ Update shipping method if provided
    if "methodId" in update_data and update_data["methodId"] is not None:
        method_exists = db.query(ShippingMethod).filter(
            ShippingMethod.shipping_method_id == update_data["methodId"]
        ).first()
        if not method_exists:
            raise HTTPException(
                status_code=400,
                detail=f"Shipping method ID {update_data['methodId']} not found"
            )
        rule.method_id = update_data["methodId"]

    # ✅ Validate and update country list
    if "countryIds" in update_data and update_data["countryIds"] is not None and not data.countryIds[0]:
        for cid in update_data["countryIds"]:
            country_exists = db.query(Country).filter(Country.id == cid).first()
            if not country_exists:
                raise HTTPException(
                    status_code=400,
                    detail=f"Country ID {cid} not found"
                )
        rule.country_ids = update_data["countryIds"]

    # ✅ Validate and update state list
    if "statesIds" in update_data and update_data["statesIds"] is not None:
        for sid in update_data["statesIds"]:
            state_exists = db.query(State).filter(State.id == sid).first()
            if not state_exists:
                raise HTTPException(
                    status_code=400,
                    detail=f"State ID {sid} not found"
                )
        rule.state_ids = update_data["statesIds"]
    if data.areaLevel not in ("country","state"):
        raise HTTPException(
                    status_code=400,
                    detail=f"areaLevel must be either 'country' or 'state'"
                )
    if data.shippingMethodId and not db.query(ShippingMethod).filter(ShippingMethod.shipping_method_id==data.shippingMethodId).first():
        raise HTTPException(
                    status_code=400,
                    detail=f"shippingMethodId {data.shippingMethodId} not found"
                )
    # ✅ Update remaining fields
    rule.area_level = data.areaLevel
    rule.price = data.price
    rule.enabled = data.enabled
    rule.state_ids = data.statesIds
    rule.country_ids = data.countryIds[0]
    rule.method_id = data.shippingMethodId if data.shippingMethodId else rule.method_id
    

    db.commit()
    db.refresh(rule)
    return rule

@router.delete("/rules/{rule_id}")
def delete_shipping_rule(rule_id: int, db: Session = Depends(get_db)):
    rule = db.query(ShippingRule).filter_by(rule_id=rule_id).first()
    if not rule:
        raise HTTPException(status_code=404, detail="Shipping rule not found")
    db.delete(rule)
    db.commit()
    return {"message": "Deleted"}

# --- Get Shipping Methods/Rules by Country and State ---


@router.get("/rules/frontendTreeSelect")
def get_tree_select_rules(state_id: int, db: Session = Depends(get_db)):
    return_array = []
    shipping_rules = db.query(ShippingRule).all()
    for rule in shipping_rules:
        state_level_country_key = ""
        # set country key
        if rule.area_level=="state":
            state_level_country_key = ""
        return_array.append({
            "id":rule.rule_id,
            "methodId":rule.method_id,
            "shippingMethodName":rule.method.name,
            "countryIds":rule.country_ids,
            "statesIds":rule.state_ids,
            "priceOveride":rule.price,
            "enabled":rule.enabled,
            "level":rule.area_level,
            "stateLevelCountryKey":state_level_country_key

        })


