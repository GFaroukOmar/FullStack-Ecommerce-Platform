from pydantic import BaseModel, Field, validator
from datetime import datetime
from typing import List, Optional


# class AttributeValueCreate(BaseModel):
    # value: str
    # mediaId: Optional[int] = None
    # colorCode:Optional[str] = None

class AttributeValueCreate(BaseModel):
    attributeId: Optional[int] = None  # For frontend temporary IDs
    attributeName: Optional[str] = None  # For frontend temporary names
    valueId: Optional[int] = None  # For frontend temporary IDs
    value: str
    mediaId: Optional[int] = None
    colorCode:Optional[str] = None

class AttributeCreate(BaseModel):
    attributeName: str
    attributeType: str 
    values: List[AttributeValueCreate]

    @validator('values')
    def validate_values(cls, v):
        if not v or len(v) == 0:
            raise ValueError('At least one value must be provided for the attribute')
        unique_values = {value.value for value in v}
        if len(unique_values) != len(v):
            raise ValueError('Attribute values must be unique')
        return v
    
class VariationAttribute(BaseModel):
    attributeName: str
    value: str
    
class VariationCreate(BaseModel):
    stockQuantity: int
    mediaId: Optional[int] = None 
    attributes:Optional[List[VariationAttribute]] = []

class BadgeCreate(BaseModel):
    badgeName: str
    textColor: str
    backgroundColor: str


class ProductCreateMedia(BaseModel):
    mediaId: int
    isMainMedia: bool = False




class CombinationCreate(BaseModel):
    id: Optional[int] = None  # For frontend temporary IDs
    attributes: List[AttributeValueCreate]
    mediaIds: Optional[List[int]] = None

class MediaGroupCreate(BaseModel):
    attributeNames: List[str]
    separatePages: bool = False
    combinations: Optional[List[CombinationCreate]] = []

class ProductCreate(BaseModel):
    productName: str
    media:List[ProductCreateMedia] = Field(default_factory=list)  

    stockQuantity: int
    maxSellingQuantity: Optional[int] = None

    price: float
    discountPrice: Optional[float] = None
    discountEndTime: Optional[datetime] = None

    description: Optional[str] = None
    shortDescription: Optional[str] = None

    categoryIds: Optional[List[int]] = Field(default_factory=list)
    tags: Optional[List[str]] = Field(default_factory=list)

    badges: Optional[List[BadgeCreate]] = Field(default_factory=list)
    attributes: Optional[List[AttributeCreate]] = Field(default_factory=list)
    mediaGroup: Optional[MediaGroupCreate] = None

    variations: Optional[List[VariationCreate]] = Field(default_factory=list)
    @validator('attributes')
    def validate_attributes(cls, v):
        attribute_names = {attr.attributeName for attr in v}
        if len(attribute_names) != len(v):
            raise ValueError('Attribute names within a product must be unique')
        return v


class ProductResponse(BaseModel):
    product_id: int
    product_name: str
    price: float
    discount_price: Optional[float] = None
    discount_end_time: Optional[datetime] = None
    stock_quantity: int
    max_selling_quantity: Optional[int] = None
    created_at: datetime

    class Config:
        from_attributes = True


class ShippingZone(BaseModel):
    zone_key: str = Field(min_length=1,max_length=256,
                          description="regionName-subregionName-countryIso2-stateIso2-cityId")

    @validator('zone_key')
    def validate(cls, zone_key:str):
        parts = zone_key.split('-')
        if len(parts) < 1 or len(parts) > 5:
            raise ValueError('Invalid zone key format')
        return zone_key


class ShippingRateCreate(BaseModel):
    rate_name: str
    price: float
    is_active:bool
    shipping_zones: List[ShippingZone]


class ShippingMethodBase(BaseModel):
    name: str
    type: str  # "Standard" | "Express" | "Pickup"
    basePrice: float
    estimatedDays: Optional[str]
    enabled:bool


class ShippingMethodCreate(ShippingMethodBase):
    pass


class ShippingMethodOut(ShippingMethodBase):
    shipping_method_id: int

    class Config:
        orm_mode = True


class ShippingRuleBase(BaseModel):
    areaLevel: str  # "country" | "state"
    countryIds: Optional[List[int]]  # ✅ list of integers
    statesIds: Optional[List[int]]
    price: float
    enabled:bool


class ShippingRuleCreate(ShippingRuleBase):
    shippingMethodName:str
    pass


class ShippingRuleUpdate(ShippingRuleBase):
    shippingMethodId: Optional[int] = None # ✅ integer or null

class ShippingRuleOut(ShippingRuleBase):
    rule_id: int

    class Config:
        orm_mode = True


class StateItem(BaseModel):
    state_id: int
    name: str

    class Config:
        orm_mode = True
