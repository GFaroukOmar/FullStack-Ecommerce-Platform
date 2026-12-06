from sqlite3 import IntegrityError
from fastapi import APIRouter, Depends, File, Form,Query
from sqlalchemy.orm import joinedload
from database import get_db
import json
from models import *
from schemas import ProductCreate
from utils import *
from sqlalchemy.orm import Session

router = APIRouter(prefix="/products", tags=["products"])
def product_create_service(productCreate: ProductCreate, db: Session):
    db_product = Product(
        product_name=productCreate.productName,
        price=productCreate.price,
        discount_price=productCreate.discountPrice,
        discount_end_time=productCreate.discountEndTime,
        stock_quantity=productCreate.stockQuantity,
        description=productCreate.description,
        short_description=productCreate.shortDescription,
        max_selling_quantity=productCreate.maxSellingQuantity
    )

    # Media
    for media in productCreate.media:
        media_item = db.query(Media).filter(Media.media_id == media.mediaId).first()
        if not media_item:
            raise HTTPException(status_code=404, detail=f"Media with ID {media.mediaId} not found")
        if media.isMainMedia:
            db_product.main_media_id = media.mediaId
        media_item.products.append(db_product)

    # Categories
    for category_id in productCreate.categoryIds:
        category = db.query(Category).filter(Category.category_id == category_id).first()
        if not category:
            raise HTTPException(status_code=404, detail=f"Category with ID {category_id} not found")
        db_product.categories.append(category)

    # Badges
    for badge in productCreate.badges:
        new_badge = Badge(
            badge_name=badge.badgeName,
            text_color=badge.textColor,
            background_color=badge.backgroundColor
        )
        db_product.badges.append(new_badge)

    # Tags
    for tag_name in productCreate.tags:
        tag = db.query(Tag).filter(Tag.tag_name == tag_name).first()
        if not tag:
            tag = Tag(tag_name=tag_name)
        db_product.tags.append(tag)

    # Attributes
    attribute_lookup = {}  # attribute_name -> Attribute
    for attribute in productCreate.attributes:
        # Prevent duplicate attribute names globally for the product
        if attribute.attributeName in attribute_lookup:
            raise HTTPException(status_code=400, detail=f"Duplicate attribute name '{attribute.attributeName}' in product attributes")

        new_attribute = Attribute(
            attribute_name=attribute.attributeName,
            attribute_type=AttributeTypeEnum(attribute.attributeType),
            product=db_product
        )
        db_product.attributes.append(new_attribute)
        attribute_lookup[attribute.attributeName] = new_attribute

        for value in attribute.values:
            if attribute.attributeType == "color" and not value.colorCode:
                raise HTTPException(status_code=400, detail=f"Color code required for attribute '{attribute.attributeName}' value '{value.value}'")
            if attribute.attributeType == "pattern" and not value.mediaId:
                raise HTTPException(status_code=400, detail=f"Media ID required for attribute '{attribute.attributeName}' value '{value.value}'")

            new_value = AttributeValue(
                value=value.value,
                media_id=value.mediaId,
                color_code=value.colorCode
            )
            new_attribute.values.append(new_value)

    # Media Groups and Combinations        
    if productCreate.mediaGroup:
        media_group_data = productCreate.mediaGroup

        # Create the media group
        media_group = MediaGroup(
            product=db_product,
            separate_pages=media_group_data.separatePages
        )
        db.add(media_group)
        db.flush()  # Get group_id

        # Link attributes
        for attribute_name in media_group_data.attributeNames: 
            if attribute_name not in attribute_lookup:
                raise HTTPException(
                    status_code=400,
                    detail=f"Attribute '{attribute_name}' not found in product attributes"
                )
            attribute_obj = attribute_lookup[attribute_name]
            attribute_obj.media_group_id = media_group.group_id

        # Create combinations
        for combination_data in media_group_data.combinations:
            combination = MediaGroupCombination(group_id=media_group.group_id)
            db.add(combination)
            db.flush()

            # Link attribute values using the detailed attribute information
            for attribute_obj in combination_data.attributes:
                attribute_name = attribute_obj.attributeName
                value_name = attribute_obj.value
                
                if attribute_name not in attribute_lookup:
                    raise HTTPException(
                        status_code=400,
                        detail=f"Attribute '{attribute_name}' not found in product attributes"
                    )
                
                # Find the specific value in the attribute
                attr_obj = attribute_lookup[attribute_name]
                value_found = False
                
                for val_obj in attr_obj.values:
                    if val_obj.value == value_name:
                        combination.values.append(val_obj)
                        value_found = True
                        break
                
                if not value_found:
                    raise HTTPException(
                        status_code=400,
                        detail=f"Value '{value_name}' not found for attribute '{attribute_name}'"
                    )

            # Link media (handle null mediaIds)
            if combination_data.mediaIds:
                for media_id in combination_data.mediaIds:
                    media_item = db.query(Media).filter(Media.media_id == media_id).first()
                    if not media_item:
                        raise HTTPException(
                            status_code=404,
                            detail=f"Media with ID {media_id} not found"
                        )
                    combination.media_items.append(media_item)

            media_group.combinations.append(combination)

        db_product.media_groups.append(media_group)
    # Variations
    for variation in productCreate.variations:
        variation_obj = Variation(
            product=db_product,
            stock_quantity=variation.stockQuantity
        )
        db.add(variation_obj)
        db.flush()  # ensure variation_id assigned

        if variation.mediaId:
            media_item = db.query(Media).filter(Media.media_id == variation.mediaId).first()
            if not media_item:
                raise HTTPException(status_code=404, detail=f"Media with ID {variation.mediaId} not found")
            variation_obj.media_items.append(media_item)

        # Check for duplicate attributes inside variation
        seen_attributes = set()

        for va in variation.attributes:
            if va.attributeName not in attribute_lookup:
                raise HTTPException(status_code=400, detail=f"Variation refers to unknown attribute '{va.attributeName}'")

            attr_obj = attribute_lookup[va.attributeName]

            if attr_obj.attribute_id in seen_attributes:
                raise HTTPException(status_code=400, detail=f"Duplicate attribute '{va.attributeName}' in variation")
            seen_attributes.add(attr_obj.attribute_id)

            val_obj = next((val for val in attr_obj.values if val.value == va.value), None)
            if not val_obj:
                raise HTTPException(status_code=400, detail=f"Variation value '{va.value}' not found for attribute '{va.attributeName}'")

            var_attr = VariationAttribute(
                variation_id=variation_obj.variation_id,
                attribute_id=attr_obj.attribute_id,
                value_id=val_obj.value_id
            )
            variation_obj.attributes.append(var_attr)

        if len(seen_attributes) != len(attribute_lookup):
            raise HTTPException(status_code=400, detail="Variation must have exactly one value for each product attribute")

        db_product.variations.append(variation_obj)

    db.commit()
    db.refresh(db_product)
    return db_product

@router.post("/")
def create_product(productCreate: ProductCreate, db: Session = Depends(get_db)):
    db_product = product_create_service(productCreate, db)
    return db_product

@router.put("/{product_id}")
def update_product(product_id: int, productUpdate: ProductCreate, db: Session = Depends(get_db)):
    db_product = db.query(Product).filter(Product.product_id == product_id).first()
    if not db_product:
        raise HTTPException(status_code=404, detail="Product not found")

    # --- Update basic fields ---
    db_product.product_name = productUpdate.productName
    db_product.price = productUpdate.price
    db_product.discount_price = productUpdate.discountPrice
    db_product.discount_end_time = productUpdate.discountEndTime
    db_product.stock_quantity = productUpdate.stockQuantity
    db_product.max_selling_quantity = productUpdate.maxSellingQuantity
    db_product.description = productUpdate.description
    db_product.short_description = productUpdate.shortDescription
    
    # --- Remove old related records ---
    # Delete media groups first (due to foreign key constraints)
    for media_group in list(db_product.media_groups):
        # Delete combinations and their relationships
        for combination in list(media_group.combinations):
            # Clear combination values and media items relationships
            combination.values.clear()
            combination.media_items.clear()
            db.delete(combination)
        db.delete(media_group)
    
    # Clear media group references from attributes
    for attr in db_product.attributes:
        attr.media_group_id = None

    for attr in list(db_product.attributes):
        for val in list(attr.values):
            db.delete(val)
        db.delete(attr)

    # Delete variations
    for var in list(db_product.variations):
        for attr in list(var.attributes):
            db.delete(attr)
        db.delete(var)
    for badge in list(db_product.badges):
        db.delete(badge)

    db_product.media_items.clear()
    db_product.categories.clear()
    db_product.tags.clear()
    db_product.main_media_id = None
    
    db.commit()

    # --- Handle media ---
    for media in productUpdate.media:
        media_item = db.query(Media).filter(Media.media_id == media.mediaId).first()
        if not media_item:
            raise HTTPException(status_code=404, detail=f"Media with ID {media.mediaId} not found")
        if media.isMainMedia:
            db_product.main_media_id = media.mediaId
        media_item.products.append(db_product)

    # --- Handle categories ---
    for category_id in productUpdate.categoryIds:
        category = db.query(Category).filter(Category.category_id == category_id).first()
        if not category:
            raise HTTPException(status_code=404, detail=f"Category with ID {category_id} not found")
        db_product.categories.append(category)

    # --- Handle badges ---
    for badge in productUpdate.badges:
        new_badge = Badge(
            badge_name=badge.badgeName,
            text_color=badge.textColor,
            background_color=badge.backgroundColor,
            product=db_product
        )
        db.add(new_badge)

    # --- Handle tags ---
    for tag_name in productUpdate.tags:
        tag = db.query(Tag).filter(Tag.tag_name == tag_name).first()
        if not tag:
            tag = Tag(tag_name=tag_name)
        db_product.tags.append(tag)

    # --- Handle attributes ---
    attribute_lookup = {}
    for attribute in productUpdate.attributes:
        new_attribute = Attribute(
            attribute_name=attribute.attributeName,
            attribute_type=AttributeTypeEnum(attribute.attributeType),
            product=db_product
        )
        db.add(new_attribute)
        db.flush()  # ensures attribute_id is available immediately
        attribute_lookup[attribute.attributeName] = new_attribute

        for value in attribute.values:
            if attribute.attributeType == "color" and not value.colorCode:
                raise HTTPException(status_code=400, detail=f"Color code required for attribute '{attribute.attributeName}' value '{value.value}'")
            if attribute.attributeType == "pattern" and not value.mediaId:
                raise HTTPException(status_code=400, detail=f"Media ID required for attribute '{attribute.attributeName}' value '{value.value}'")

            new_value = AttributeValue(
                value=value.value,
                media_id=value.mediaId,
                color_code=value.colorCode,
                attribute=new_attribute
            )
            db.add(new_value)
            db.flush()

    # --- Handle Media Groups and Combinations ---
    if productUpdate.mediaGroup:
        media_group_data = productUpdate.mediaGroup

        # Create the media group
        media_group = MediaGroup(
            product=db_product,
            separate_pages=media_group_data.separatePages
        )
        db.add(media_group)
        db.flush()  # Get group_id

        # Link attributes to media group
        for attribute_name in media_group_data.attributeNames: 
            if attribute_name not in attribute_lookup:
                raise HTTPException(
                    status_code=400,
                    detail=f"Attribute '{attribute_name}' not found in product attributes"
                )
            attribute_obj = attribute_lookup[attribute_name]
            attribute_obj.media_group_id = media_group.group_id

        # Create combinations
        for combination_data in media_group_data.combinations:
            combination = MediaGroupCombination(group_id=media_group.group_id)
            db.add(combination)
            db.flush()

            # Link attribute values using the detailed attribute information
            for attribute_obj in combination_data.attributes:
                attribute_name = attribute_obj.attributeName
                value_name = attribute_obj.value
                
                if attribute_name not in attribute_lookup:
                    raise HTTPException(
                        status_code=400,
                        detail=f"Attribute '{attribute_name}' not found in product attributes"
                    )
                
                # Find the specific value in the attribute
                attr_obj = attribute_lookup[attribute_name]
                value_found = False
                
                for val_obj in attr_obj.values:
                    if val_obj.value == value_name:
                        combination.values.append(val_obj)
                        value_found = True
                        break
                
                if not value_found:
                    raise HTTPException(
                        status_code=400,
                        detail=f"Value '{value_name}' not found for attribute '{attribute_name}'"
                    )

            # Link media (handle null mediaIds)
            if combination_data.mediaIds:
                for media_id in combination_data.mediaIds:
                    media_item = db.query(Media).filter(Media.media_id == media_id).first()
                    if not media_item:
                        raise HTTPException(
                            status_code=404,
                            detail=f"Media with ID {media_id} not found"
                        )
                    combination.media_items.append(media_item)

            media_group.combinations.append(combination)

        db_product.media_groups.append(media_group)

    # --- Handle variations ---
    for variation in productUpdate.variations:
        variation_obj = Variation(
            product=db_product,
            stock_quantity=variation.stockQuantity
        )

        if variation.mediaId:
            media_item = db.query(Media).filter(Media.media_id == variation.mediaId).first()
            if not media_item:
                raise HTTPException(status_code=404, detail=f"Media with ID {variation.mediaId} not found")
            variation_obj.media_items.append(media_item)

        # Flush here to get variation_obj.variation_id generated
        db.add(variation_obj)
        db.flush()  # <-- Add this line

        if variation.attributes:
            seen_attributes = set()
            for va in variation.attributes:
                if va.attributeName not in attribute_lookup:
                    raise HTTPException(status_code=400, detail=f"Variation refers to unknown attribute '{va.attributeName}'")

                attr_obj = attribute_lookup[va.attributeName]
                val_obj = next((val for val in attr_obj.values if val.value == va.value), None)
                if not val_obj:
                    raise HTTPException(status_code=400, detail=f"Variation value '{va.value}' not found for attribute '{va.attributeName}'")

                if attr_obj.attribute_id in seen_attributes:
                    raise HTTPException(status_code=400, detail=f"Duplicate attribute '{va.attributeName}' in variation")
                seen_attributes.add(attr_obj.attribute_id)

                var_attr = VariationAttribute(
                    attribute_id=attr_obj.attribute_id,
                    value_id=val_obj.value_id,
                    variation_id=variation_obj.variation_id  # Explicitly set variation_id here
                )
                variation_obj.attributes.append(var_attr)

            if len(seen_attributes) != len(attribute_lookup):
                raise HTTPException(status_code=400, detail="Variation must have exactly one value for each product attribute")

        db_product.variations.append(variation_obj)

    # --- Commit ---
    db.commit()
    db.refresh(db_product)

    return {"db_response":{**db_product.__dict__},"recieved object":productUpdate}

@router.delete("/{product_id}")
def delete_product(product_id: int, db: Session = Depends(get_db)):
    db_product = db.query(Product).filter(Product.product_id == product_id).first()
    if not db_product:
        raise HTTPException(status_code=404, detail="Product not found")

    db.delete(db_product)
    db.commit()

    return {"detail": f"Product with ID {product_id} has been deleted"}


@router.get("/{product_id}")
def get_product(product_id: int, db: Session = Depends(get_db)):
    db_product = db.query(Product).options(
        joinedload(Product.media_items),
        joinedload(Product.categories),
        joinedload(Product.badges),
        joinedload(Product.tags),
        joinedload(Product.attributes).joinedload(Attribute.values),
        joinedload(Product.variations).joinedload(Variation.media_items),
        joinedload(Product.variations).joinedload(Variation.attributes),#.joinedload(VariationAttribute.value)
        joinedload(Product.media_groups).joinedload(MediaGroup.combinations).joinedload(MediaGroupCombination.media_items),
        joinedload(Product.media_groups).joinedload(MediaGroup.combinations).joinedload(MediaGroupCombination.values),
        joinedload(Product.media_groups).joinedload(MediaGroup.attributes),
    ).filter(Product.product_id == product_id).first()

    if not db_product:
        raise HTTPException(status_code=404, detail="Product not found")

    return db_product


@router.get("/")
def get_all_products(
    db: Session = Depends(get_db),
    search: str = Query(None, description="Search in product names"),
    page: int = Query(1, ge=1, description="Page number"),
    limit: int = Query(20, ge=1, le=100, description="Items per page")
):
    # Calculate offset
    offset = (page - 1) * limit
    
    # Base query
    query = db.query(Product).options(
        joinedload(Product.media_items),
        joinedload(Product.categories),
        joinedload(Product.badges),
        joinedload(Product.tags),
        joinedload(Product.attributes).joinedload(Attribute.values),
        joinedload(Product.variations).joinedload(Variation.media_items),
        joinedload(Product.variations).joinedload(Variation.attributes),
        joinedload(Product.media_groups).joinedload(MediaGroup.combinations).joinedload(MediaGroupCombination.media_items),
        joinedload(Product.media_groups).joinedload(MediaGroup.combinations).joinedload(MediaGroupCombination.values),
        joinedload(Product.media_groups).joinedload(MediaGroup.attributes),
    )
    
    # Apply search filter
    if search:
        query = query.filter(Product.product_name.ilike(f"%{search}%"))
    
    # Get total count for pagination
    total_count = query.count()
    
    # Apply pagination
    products = query.offset(offset).limit(limit).all()
    
    return {
        "products": products,
        "pagination": {
            "page": page,
            "limit": limit,
            "total_count": total_count,
            "total_pages": (total_count + limit - 1) // limit,
            "has_next": offset + limit < total_count,
            "has_prev": page > 1
        }
    }