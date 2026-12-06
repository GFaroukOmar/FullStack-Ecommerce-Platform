# models.py
from enum import Enum as PyEnum
from sqlalchemy import Column, Integer, String, Float, DateTime, Boolean, ForeignKey, Table, UniqueConstraint, \
    ForeignKeyConstraint, JSON, Enum, DECIMAL, Text, func,BIGINT,BigInteger
from sqlalchemy.dialects.mysql import MEDIUMINT, TINYINT
from sqlalchemy.orm import relationship
import datetime
import database
from database import Base
import uuid

wishlist_table = Table(
    "wishlist",
    Base.metadata,
    Column("user_id", String(36), ForeignKey("users.user_id"), primary_key=True),
    Column("product_id", Integer, ForeignKey("products.product_id"), primary_key=True),
)


product_tags = Table(
    'product_tags', Base.metadata,
    Column('product_id', Integer, ForeignKey('products.product_id', onupdate="CASCADE", ondelete="CASCADE")),
    Column('tag_id', Integer, ForeignKey('tags.tag_id', onupdate="CASCADE", ondelete="CASCADE"))
)
product_categories = Table(
    'product_categories', Base.metadata,
    Column('product_id', Integer, ForeignKey('products.product_id', onupdate="CASCADE", ondelete="CASCADE")),
    Column('category_id', Integer, ForeignKey('categories.category_id', onupdate="CASCADE", ondelete="CASCADE")),
    Column('is_subcategory', Boolean, default=False)
)

product_media = Table(
    'product_media',
    Base.metadata,
    Column('product_id', Integer, ForeignKey('products.product_id', onupdate="CASCADE", ondelete="CASCADE"), primary_key=True),
    Column('media_id', Integer, ForeignKey('media.media_id', onupdate="CASCADE", ondelete="CASCADE"), primary_key=True)
)

variation_media = Table(
    'variation_media',
    Base.metadata,
    Column('variation_id', Integer, ForeignKey('variations.variation_id', onupdate="CASCADE", ondelete="CASCADE"), primary_key=True),
    Column('media_id', Integer, ForeignKey('media.media_id', onupdate="CASCADE", ondelete="CASCADE"), primary_key=True)
)

media_group_combination_values = Table(
    "media_group_combination_values",
    Base.metadata,
    Column("combination_id", ForeignKey("media_group_combinations.combination_id", ondelete="CASCADE"), primary_key=True),
    Column("value_id", ForeignKey("attribute_values.value_id", ondelete="CASCADE"), primary_key=True),
)
media_group_combination_media = Table(
    "media_group_combination_media",
    Base.metadata,
    Column("combination_id", ForeignKey("media_group_combinations.combination_id", ondelete="CASCADE"), primary_key=True),
    Column("media_id", ForeignKey("media.media_id", ondelete="CASCADE"), primary_key=True),
)


def generate_order_code():
    # Take first 4 chars and last 4 chars from a UUID
    u = uuid.uuid4()
    return f"{str(u)[:4]}-{str(u)[9:13]}"

class PaymentStatus(str, PyEnum):
    pending = "pending"
    paid = "paid"
    failed = "failed"
    refunded = "refunded"


class PaymentMethod(str, PyEnum):
    stripe = "stripe"
    cod = "cod"
    paypal = "paypal"

class OrderStatus(str, PyEnum):
    pending = "pending"
    processing = "processing"
    shipped = "shipped"
    delivered = "delivered"
    returned = "returned"
    cancelled = "cancelled"

class Media(Base):
    __tablename__ = 'media'

    media_id = Column(Integer, primary_key=True, index=True)
    # media_type = Column(String(50), nullable=False)  # "image", "video", etc.
    url = Column(String(512), nullable=False)
    alt_text = Column(String(255))
    created_at = Column(DateTime, default=datetime.datetime.now())

    # Products using this media
    products = relationship("Product", secondary='product_media', back_populates="media_items")

    def __repr__(self):
        return f"<Media(id={self.media_id}, type={self.media_type})>"

class Category(Base):
    __tablename__ = 'categories'

    category_id = Column(Integer, primary_key=True, index=True)
    category_name = Column(String(255), nullable=False)
    media_id = Column(Integer, ForeignKey('media.media_id'), nullable=True)
    parent_id = Column(Integer, ForeignKey('categories.category_id'), nullable=True)  # Parent category ID

    # Relationships
    products = relationship("Product", secondary=product_categories, back_populates="categories")
    subcategories = relationship("Category", backref="parent",
                                remote_side=[category_id])  # Self-referential relationship


class Product(Base):
    __tablename__ = 'products'

    product_id = Column(Integer, primary_key=True, index=True)
    product_name = Column(String(255), nullable=False)
    created_at = Column(DateTime,default=datetime.datetime.now())

    description = Column(Text, nullable=True)
    short_description= Column(Text, nullable=True)

    price = Column(Float, nullable=False)
    discount_price = Column(Float)
    discount_end_time = Column(DateTime)
    
    stock_quantity = Column(Integer, default=0)
    max_selling_quantity = Column(Integer)

    main_media_id = Column(Integer, ForeignKey('media.media_id', onupdate="CASCADE", ondelete="SET NULL"), nullable=True)

    media_groups = relationship("MediaGroup", back_populates="product",cascade="all, delete-orphan")

    # packaging
    # weight = Column(Float, nullable=False,default=2)         # product weight (LB)
    # weight_unit = Column(String, default="LB")
    # package_preset_id = Column(Integer, ForeignKey("package_presets.id"), nullable=True)
    # package_preset = relationship("PackagePreset")

    # Relationships
    
    badges = relationship("Badge", back_populates="product", cascade="all, delete-orphan")
    attributes = relationship("Attribute", back_populates="product", cascade="all, delete-orphan")
    variations = relationship("Variation", back_populates="product", cascade="all, delete-orphan")
    tags = relationship("Tag", back_populates="products", secondary=product_tags)
    categories = relationship("Category", secondary=product_categories, back_populates="products")
    media_items = relationship("Media", secondary='product_media', back_populates="products")
    wishlisted_by = relationship("User", secondary=wishlist_table, back_populates="wishlist")
    


class Badge(Base):
    __tablename__ = 'badges'

    badge_id = Column(Integer, primary_key=True, index=True)
    product_id = Column(Integer, ForeignKey('products.product_id', onupdate="CASCADE", ondelete="CASCADE"), nullable=False)
    badge_name = Column(String(50), nullable=False)
    background_color = Column(String(20))
    text_color = Column(String(20))

    product = relationship("Product", back_populates="badges")

class AttributeTypeEnum(PyEnum):
    label = "label"
    color = "color"
    pattern = "pattern"

class Tag(Base):
    __tablename__ = 'tags'
    tag_id = Column(Integer, primary_key=True, index=True)
    tag_name = Column(String(50), unique=True, nullable=False)
    products = relationship("Product", secondary="product_tags", back_populates="tags")

class Attribute(Base):
    __tablename__ = 'attributes'

    attribute_id = Column(Integer, primary_key=True, index=True)
    product_id = Column(Integer, ForeignKey('products.product_id', onupdate="CASCADE", ondelete="CASCADE"), nullable=False)
    attribute_name = Column(String(50), nullable=False)
    attribute_type = Column(Enum(AttributeTypeEnum), nullable=False)
    
    media_group_id = Column(Integer, ForeignKey("media_groups.group_id", ondelete="SET NULL"))
    media_group = relationship("MediaGroup", back_populates="attributes")

    values = relationship("AttributeValue", back_populates="attribute", cascade="all, delete-orphan")
    product = relationship("Product", back_populates="attributes")

    __table_args__ = (
        UniqueConstraint('product_id', 'attribute_name', name='uix_product_attribute'),
    )

class AttributeValue(Base):
    __tablename__ = 'attribute_values'

    value_id = Column(Integer, primary_key=True, index=True)
    attribute_id = Column(Integer, ForeignKey('attributes.attribute_id', onupdate="CASCADE", ondelete="CASCADE"), nullable=False)
    value = Column(String(50), nullable=False)

    color_code = Column(String(20), nullable=True)
    media_id = Column(Integer, ForeignKey('media.media_id', onupdate="CASCADE", ondelete="SET NULL"), nullable=True)

    media = relationship("Media")
    attribute = relationship("Attribute", back_populates="values")
    combinations = relationship("MediaGroupCombination", back_populates="values", secondary="media_group_combination_values")

class Variation(Base):
    __tablename__ = 'variations'

    variation_id = Column(Integer, primary_key=True, index=True)
    product_id = Column(Integer, ForeignKey('products.product_id', onupdate="CASCADE", ondelete="CASCADE"), nullable=False)
    stock_quantity = Column(Integer, default=0)

    product = relationship("Product", back_populates="variations")
    attributes = relationship("VariationAttribute", back_populates="variation", cascade="all, delete-orphan")
    media_items = relationship("Media", secondary='variation_media')

class VariationAttribute(Base):
    __tablename__ = 'variation_attributes'

    variation_attribute_id = Column(Integer, primary_key=True, index=True)
    variation_id = Column(Integer, ForeignKey('variations.variation_id', onupdate="CASCADE", ondelete="CASCADE"), nullable=False)
    attribute_id = Column(Integer, ForeignKey('attributes.attribute_id', onupdate="CASCADE", ondelete="CASCADE"), nullable=False)
    value_id = Column(Integer, nullable=False)

    __table_args__ = (
        ForeignKeyConstraint(
            ['attribute_id', 'value_id'],
            ['attribute_values.attribute_id', 'attribute_values.value_id'],
            onupdate="CASCADE",
            ondelete="CASCADE"
        ),
        UniqueConstraint('variation_id', 'attribute_id', name='uix_variation_attribute'),
    )

    variation = relationship("Variation", back_populates="attributes")
    value = relationship("AttributeValue")
    attribute = relationship("Attribute")

class MediaGroup(Base):
    __tablename__ = "media_groups"

    group_id = Column(Integer, primary_key=True, index=True)
    product_id = Column(Integer, ForeignKey("products.product_id", ondelete="CASCADE"), nullable=False)
    separate_pages = Column(Boolean, default=False)  # true = one page per group

    # one-to-many: one group → many attributes
    attributes = relationship("Attribute", back_populates="media_group")

    # one-to-many: one group → many combinations
    combinations = relationship("MediaGroupCombination", back_populates="group", cascade="all, delete-orphan")

    product = relationship("Product", back_populates="media_groups")

class MediaGroupCombination(Base):
    __tablename__ = "media_group_combinations"

    combination_id = Column(Integer, primary_key=True, index=True)
    group_id = Column(Integer, ForeignKey("media_groups.group_id", ondelete="CASCADE"), nullable=False)

    group = relationship("MediaGroup", back_populates="combinations")

    # link to attribute values
    values = relationship("AttributeValue", secondary="media_group_combination_values", back_populates="combinations")

    # link to media
    media_items = relationship("Media", secondary="media_group_combination_media")


# Association tables with cascade on foreign keys:


class Region(Base):
    __tablename__ = "regions"

    id = Column(Integer, primary_key=True, autoincrement=True)
    name = Column(String(100), nullable=False)
    countries = relationship("Country", back_populates="region")



class Country(Base):
    __tablename__ = "countries"
    id = Column(Integer, primary_key=True, autoincrement=True)
    name = Column(String(100), nullable=False)
    iso2 = Column(String(2))
    region_id = Column(Integer, ForeignKey("regions.id"))
    region = relationship("Region", back_populates="countries")
    states = relationship("State", back_populates="country")


class State(Base):
    __tablename__ = 'states'

    id = Column(Integer, primary_key=True, autoincrement=True)
    name = Column(String(255), nullable=False)
    country_id = Column(Integer, ForeignKey('countries.id'), nullable=False)
    iso2 = Column(String(255))
    country = relationship("Country", back_populates="states")
    # cities = relationship("City", back_populates="state")


# class City(Base):
#     __tablename__ = 'cities'

#     id = Column(MEDIUMINT(unsigned=True), primary_key=True, autoincrement=True)
#     name = Column(String(255), nullable=False)
#     state_id = Column(MEDIUMINT(unsigned=True), ForeignKey('states.id'), nullable=False)
#     country_id = Column(MEDIUMINT(unsigned=True), ForeignKey('countries.id'), nullable=False)
#     state = relationship("State", back_populates="cities")

    
class ShippingMethod(Base):
    __tablename__ = "shipping_methods"
    shipping_method_id = Column(Integer, primary_key=True, autoincrement=True)
    name = Column(String(100), nullable=False)
    type = Column(String(50), nullable=False)  # "Standard", "Express", "Pickup"
    base_price = Column(Float, nullable=False)
    enabled = Column(Boolean, nullable=False)
    estimated_days = Column(String(50), nullable=True)

    rules = relationship("ShippingRule", back_populates="method")

class ShippingRule(Base):
    __tablename__ = "shipping_rules"

    rule_id = Column(Integer, primary_key=True, autoincrement=True)
    method_id = Column(Integer, ForeignKey("shipping_methods.shipping_method_id"), nullable=False)
    area_level = Column(String(20), nullable=False)  # "country" or "state"

    # ✅ Store multiple country IDs
    country_ids = Column(JSON, nullable=True)

    # ✅ Store multiple state IDs
    state_ids = Column(JSON, nullable=True)

    price = Column(Float, nullable=False)
    enabled = Column(Boolean, nullable=False)

    method = relationship("ShippingMethod", back_populates="rules")

class Order(Base):
    __tablename__ = "orders"

    order_id = Column(String(9), primary_key=True, default=generate_order_code, unique=True, index=True)
    created_at = Column(DateTime, default=datetime.datetime.now(), nullable=False)
    updated_at = Column(DateTime, default=datetime.datetime.now(),onupdate=datetime.datetime.now(), nullable=False)

    # Contact info snapshot
    first_name = Column(String(50), nullable=False)
    last_name = Column(String(50), nullable=False)
    email = Column(String(255), nullable=True)   
    phone_number = Column(String(20), nullable=True)
    user_id = Column(String(36), ForeignKey("users.user_id"), nullable=True)


    # Shipping info snapshot
    address_line_1 = Column(String(255), nullable=False)
    address_line_2 = Column(String(255), nullable=True)   # ✅ optional second line
    zip_code = Column(String(20), nullable=False)

    country_id = Column(Integer, ForeignKey("countries.id"), nullable=False)
    state_id = Column(Integer, ForeignKey("states.id"))
    # city_id = Column(MEDIUMINT(unsigned=True), ForeignKey("cities.id"))
    city = Column(String(64),nullable=False)

    # Pricing
    subtotal = Column(Float, nullable=False)    # products only
    # shipping_cost = Column(Float, nullable=False, default=0.0)
    total = Column(Float, nullable=False)

    # Label & packaging
    shipping_label_url = Column(String(255), nullable=True)
    packages = Column(JSON, nullable=True) 
    # customer_chose_shipping_rate_id in case of flat rate
    shipping_rule_id = Column(Integer, ForeignKey("shipping_rules.rule_id"), nullable=True)
                     
    
    customer_shipping_carrier = Column(String(50), nullable=True)    # e.g., "fedex", "ups", "usps", "flat_rate"
    customer_shipping_service_name = Column(String(100), nullable=True) 
    customer_shipping_service_type = Column(String(100), nullable=True) 
    customer_shipping_service_estimated_days = Column(String(100), nullable=True) 
    customer_shipping_cost = Column(Float, nullable=True, default=0.0)  

    admin_shipping_carrier = Column(String(50), nullable=True)    # e.g., "fedex", "ups", "usps", "flat_rate"
    admin_shipping_service_name = Column(String(100), nullable=True) 
    admin_shipping_service_type = Column(String(100), nullable=True) 
    admin_shipping_service_estimated_days = Column(String(100), nullable=True) 
    admin_shipping_cost = Column(Float, nullable=True)  
         

    shipping_label_url = Column(String(255), nullable=True)
    shipping_cost_difference = Column(Float, nullable=True)# admin_shipping_cost - order.shipping_cost
    tracking_numbers = Column(JSON, nullable=True)
    packages = Column(JSON, nullable=True)  # [{"length":10,"width":5,"height":3,"weight":2.5,"unit":"kg"}, ...]


    # Statuses
    payment_method = Column(Enum(PaymentMethod), default=PaymentMethod.cod, nullable=False)
    order_status = Column(Enum(OrderStatus), default=OrderStatus.pending, nullable=False)
    payment_status = Column(Enum(PaymentStatus), default=PaymentStatus.pending, nullable=False)
    payment_intent_id = Column(String(255), nullable=True)  # e.g., Stripe ID
    

    # Relationships
    items = relationship("OrderItem", back_populates="order", cascade="all, delete-orphan")
    user = relationship("User", back_populates="orders")
    country = relationship("Country")
    state = relationship("State")
    # city = relationship("City")

class OrderItem(Base):
    __tablename__ = "order_items"

    order_item_id = Column(Integer, primary_key=True, autoincrement=True)
    order_id = Column(String(9), ForeignKey("orders.order_id", ondelete="CASCADE"), nullable=False)

    product_id = Column(Integer, ForeignKey("products.product_id"), nullable=False)
    variation_id = Column(Integer, ForeignKey("variations.variation_id"), nullable=True)

    # Snapshot fields (keep for historical accuracy)
    product_name = Column(String(255), nullable=False)   # ✅ freeze product name at purchase time
    variation_info = Column(JSON, nullable=True)         # ✅ freeze attributes (e.g. {"color":"red","size":"L"})

    # Pricing & qty
    quantity = Column(Integer, nullable=False)
    unit_price = Column(Float, nullable=False)  # ✅ store purchase-time price
    total_price = Column(Float, nullable=False) # ✅ computed = unit_price * quantity

    # Relationships
    order = relationship("Order", back_populates="items")
    product = relationship("Product")
    variation = relationship("Variation")


def generate_uuid():
    return str(uuid.uuid4())


class User(Base):
    __tablename__ = "users"

    user_id = Column(String(36), primary_key=True, default=generate_uuid)
    first_name = Column(String(100), nullable=False)
    last_name = Column(String(100), nullable=False)
    email = Column(String(255), unique=True, nullable=False)
    password_hash = Column(String(255), nullable=False)  # store hashed pw
    receive_emails = Column(Boolean, default=True)
    created_at = Column(DateTime, default=datetime.datetime.now())
    # One-to-many: a user can have many orders
    orders = relationship("Order", back_populates="user")


    # wishlist: many-to-many with products
    wishlist = relationship(
        "Product",
        secondary=wishlist_table,
        back_populates="wishlisted_by",
    )


class EmailOTP(Base):
    __tablename__ = "email_otps"

    id = Column(Integer, primary_key=True, index=True)
    email = Column(String(255), index=True, nullable=False)
    code = Column(String(6), nullable=False)
    expires_at = Column(DateTime, nullable=False)

    @classmethod
    def create_otp(cls, email: str, code: str = "123456", ttl_minutes: int = 10):
        return cls(
            email=email,
            code=code,
            expires_at=datetime.datetime.now() + datetime.timedelta(minutes=ttl_minutes)
        )

class Review(Base):
    __tablename__ = "reviews"

    review_id = Column(Integer, primary_key=True, index=True)
    product_id = Column(Integer, ForeignKey("products.product_id"))
    order_id = Column(String(9), ForeignKey("orders.order_id"),nullable=True)
    user_id = Column(String(36), ForeignKey("users.user_id"), nullable=True)
    rating = Column(Integer, nullable=False)
    
    title = Column(String(256), nullable=True)
    
    comment = Column(Text, nullable=True)
    created_at = Column(DateTime, default=datetime.datetime.now())
    updated_at = Column(DateTime, default=datetime.datetime.now(), onupdate=datetime.datetime.now())

    # New field
    votes = relationship("ReviewVote", back_populates="review", cascade="all, delete-orphan")
    # order = relationship("Order", cascade="all, delete-orphan")
    admin_reply = Column(Text, nullable=True)
    replied_at = Column(DateTime, nullable=True)


class ReviewVote(Base):
    __tablename__ = "review_votes"

    vote_id = Column(Integer, primary_key=True, index=True)
    review_id = Column(Integer, ForeignKey("reviews.review_id", ondelete="CASCADE"))
    user_id = Column(String(36), ForeignKey("users.user_id", ondelete="CASCADE"))
    is_helpful = Column(Boolean, nullable=False)  # True = helpful, False = not helpful

    review = relationship("Review", back_populates="votes")
    user = relationship("User")
    


    __table_args__ = (
        UniqueConstraint("review_id", "user_id", name="uq_review_vote"),
    )

class CarrierSetting(Base):
    __tablename__ = "carrier_settings"

    carrier_id = Column(Integer, primary_key=True, index=True)
    # store_id = Column(Integer, ForeignKey("stores.id", ondelete="CASCADE"), nullable=False)
    carrier_name = Column(String(50), nullable=False)  # e.g. "fedex", "ups"
    settings = Column(JSON, nullable=False, default={})  # config blob

    created_at = Column(DateTime, default=datetime.datetime.now())
    updated_at = Column(DateTime, default=datetime.datetime.now(), onupdate=datetime.datetime.now())

    # store = relationship("Store", back_populates="carrier_settings")



class PaymentMethodSettings(Base):    
    __tablename__ = "payment_method_settings"
    payment_method_id = Column(Integer, primary_key=True, index=True)
    payment_method = Column(Enum(PaymentMethod), nullable=False)
    settings = Column(JSON, nullable=False, default={})
    created_at = Column(DateTime, default=datetime.datetime.now())
    updated_at = Column(DateTime, default=datetime.datetime.now(), onupdate=datetime.datetime.now())

if __name__ == '__main__':  
    print("creating db")
    database.create_db()
    print("db created successfully")
