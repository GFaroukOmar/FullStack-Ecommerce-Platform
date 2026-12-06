from fastapi import APIRouter, Depends,Query
from sqlalchemy.orm import joinedload,selectinload,Session
from sqlalchemy import or_, and_, func,literal_column
from database import get_db
from fastapi.encoders import jsonable_encoder
from models import *
from utils import *
from typing import Optional,List,Dict
from rapidfuzz import fuzz
from authentification import get_optional_user



router = APIRouter(prefix="/public")
# this route is for testing purpse and analysing objects

@router.get("/products")
def get_products(db: Session = Depends(get_db), user = Depends(get_optional_user)):
    products = (
        db.query(Product)
         .options(
            # --- PRODUCT RELATIONS ---
            joinedload(Product.badges),
            joinedload(Product.categories),
            selectinload(Product.media_items),

            # --- VARIATIONS & ATTRIBUTES ---
            selectinload(Product.variations)
                .selectinload(Variation.attributes),
            selectinload(Product.variations)
                .selectinload(Variation.media_items),

            # --- PRODUCT ATTRIBUTES + VALUES + MEDIA ---
            selectinload(Product.attributes)
                .selectinload(Attribute.values)
                .selectinload(AttributeValue.media),

            # --- MEDIA GROUPS + COMBINATIONS + MEDIA ITEMS ---
            selectinload(Product.media_groups)  # CHANGED: joinedload → selectinload
                .selectinload(MediaGroup.combinations)  # CHANGED: joinedload → selectinload
                .selectinload(MediaGroupCombination.media_items),

            # --- MEDIA GROUPS + COMBINATIONS + VALUES ---
            selectinload(Product.media_groups)
                .selectinload(MediaGroup.combinations)
                .selectinload(MediaGroupCombination.values),

            # --- MEDIA GROUPS + ATTRIBUTES ---
            selectinload(Product.media_groups)
                .selectinload(MediaGroup.attributes),
        )
        .all()
    )

    product_dicts = jsonable_encoder(products)

    # Default all products to not in wishlist
    for p in product_dicts:
        p["is_in_wishlist"] = False

    # If user is logged in, fetch wishlist in one query
    if user and product_dicts:
        wishlist_product_ids = {
            row.product_id
            for row in db.query(wishlist_table.c.product_id)
            .filter(wishlist_table.c.user_id == user.user_id)
            .all()
        }

        # Mark only those products that are in the wishlist
        for p in product_dicts:
            if p["product_id"] in wishlist_product_ids:
                p["is_in_wishlist"] = True

    return product_dicts
@router.get("/products/{product_id}")
def get_product_by_id(product_id: int, db: Session = Depends(get_db), user: User = Depends(get_optional_user)):
    query = (
        db.query(Product)
        .filter(Product.product_id == product_id)
        .options(
            joinedload(Product.badges),
            joinedload(Product.categories),
            selectinload(Product.media_items),
            selectinload(Product.variations).selectinload(Variation.attributes),
            selectinload(Product.variations).selectinload(Variation.media_items),
            selectinload(Product.attributes).selectinload(Attribute.values).selectinload(AttributeValue.media),
            joinedload(Product.media_groups).joinedload(MediaGroup.combinations).joinedload(MediaGroupCombination.media_items),
            joinedload(Product.media_groups).joinedload(MediaGroup.combinations).joinedload(MediaGroupCombination.values),
            joinedload(Product.media_groups).joinedload(MediaGroup.attributes),
        )
    )
    
    product = query.first()
    if not product:
        raise HTTPException(status_code=404, detail="Product not found")

    product_dict = jsonable_encoder(product)
    
    # Calculate product rating statistics
    rating_stats = (
        db.query(
            func.avg(Review.rating).label("average_rating"),
            func.count(Review.review_id).label("review_count")
        )
        .filter(Review.product_id == product_id)
        .first()
    )
    
    # Calculate average rating with 1 decimal precision, default to 0.0 if no reviews
    average_rating = 0.0
    if rating_stats and rating_stats.average_rating is not None:
        average_rating = round(float(rating_stats.average_rating), 1)
    
    # Get review count
    review_count = 0
    if rating_stats and rating_stats.review_count is not None:
        review_count = int(rating_stats.review_count)
    
    # Add rating object to response
    product_dict["rating"] = {
        "rating": average_rating,
        "reviews": review_count
    }
    
    # Get reviews for this product (limited to 5)
    reviews = db.query(Review).filter(Review.product_id == product_id).offset(0).limit(5).all()
    dict_reviews = []
    
    if user:
        is_in_wishlist = (
            db.query(literal_column("1"))
            .select_from(wishlist_table)
            .filter(
                wishlist_table.c.user_id == user.user_id,
                wishlist_table.c.product_id == product.product_id
            )
            .first() is not None
        )
        product_dict["is_in_wishlist"] = is_in_wishlist
    
    for review in reviews:
        helpful_count = (
            db.query(func.count())
            .select_from(ReviewVote)
            .filter(ReviewVote.review_id == review.review_id, ReviewVote.is_helpful == True)
            .scalar() or 0
        )
        not_helpful_count = (
            db.query(func.count())
            .select_from(ReviewVote)
            .filter(ReviewVote.review_id == review.review_id, ReviewVote.is_helpful == False)
            .scalar() or 0
        )
        
        author_name = "unknown"
        if review.user_id:
            author = db.query(User).filter(User.user_id == review.user_id).first()
            if author:
                author_name = author.first_name
        elif review.order_id:
            order = db.query(Order).filter(Order.order_id == review.order_id).first()
            if order:
                author_name = order.first_name
        
        is_helpful = None
        if user:
            user_review_vote = db.query(ReviewVote).filter(
                ReviewVote.review_id == review.review_id,
                ReviewVote.user_id == user.user_id
            ).first()
            if user_review_vote:
                is_helpful = user_review_vote.is_helpful
        
        dict_reviews.append({
            "review_id": review.review_id,
            "author": author_name,
            "rating": review.rating,
            "is_helpful": is_helpful,
            "comment": review.comment,
            "title": review.title,
            "created_at": review.created_at,
            "is_helpful_counter": helpful_count,
            "is_not_helpful_counter": not_helpful_count,
        })
    
    product_dict["reviews"] = dict_reviews

    return product_dict
@router.get("/products-or-filter")
def get_products_filter(
    db: Session = Depends(get_db),
    min_price: Optional[float] = Query(None),
    max_price: Optional[float] = Query(None),
    category_ids: Optional[List[int]] = Query(None),
    user = Depends(get_optional_user)
):
    query = db.query(Product).options(
        joinedload(Product.media_items),
        joinedload(Product.variations).joinedload(Variation.attributes),
        joinedload(Product.variations).joinedload(Variation.media_items),
        joinedload(Product.attributes).joinedload(Attribute.values).joinedload(AttributeValue.media),
        selectinload(Product.media_groups).selectinload(MediaGroup.attributes),
            selectinload(Product.media_groups).selectinload(MediaGroup.combinations).selectinload(MediaGroupCombination.media_items),
            selectinload(Product.media_groups).selectinload(MediaGroup.combinations).selectinload(MediaGroupCombination.values),

    )

    # ✅ Price filtering (use discount_price if available)
    if min_price is not None or max_price is not None:
        effective_price = Product.discount_price
        fallback_price = Product.price

        price_expr = or_(effective_price, fallback_price)  # discount if exists, else price
        conditions = []
        if min_price is not None:
            conditions.append(or_(
                and_(Product.discount_price != None, Product.discount_price >= min_price),
                and_(Product.discount_price == None, Product.price >= min_price)
            ))
        if max_price is not None:
            conditions.append(or_(
                and_(Product.discount_price != None, Product.discount_price <= max_price),
                and_(Product.discount_price == None, Product.price <= max_price)
            ))

        query = query.filter(*conditions)

    # ✅ Category filtering (support parent & child)
    if category_ids:
        # Find all children for given category_ids
        subcategories = db.query(Category).filter(Category.parent_id.in_(category_ids)).all()
        subcategory_ids = [c.category_id for c in subcategories]

        all_ids = set(category_ids) | set(subcategory_ids)

        query = query.join(Product.categories).filter(Category.category_id.in_(all_ids))

    products = query.all()
        
    product_dicts = jsonable_encoder(products)

    for p in product_dicts:
        p["is_in_wishlist"] = False

    # ✅ If user is logged in, fetch all wishlist product_ids once
    if user and product_dicts:
        wishlist_product_ids = {
            row.product_id
            for row in db.query(wishlist_table.c.product_id)
            .filter(wishlist_table.c.user_id == user.user_id)
            .all()
        }
        for p in product_dicts:
            if p["product_id"] in wishlist_product_ids:
                p["is_in_wishlist"] = True
    return product_dicts

@router.get("/products-filter")
def get_products_filter(
    db: Session = Depends(get_db),
    user = Depends(get_optional_user),
    min_price: Optional[float] = Query(None),
    max_price: Optional[float] = Query(None),
    category_ids: Optional[List[int]] = Query(None),
):
    query = db.query(Product).options(
        joinedload(Product.media_items),
        joinedload(Product.variations).joinedload(Variation.attributes),
        joinedload(Product.variations).joinedload(Variation.media_items),
        joinedload(Product.attributes).joinedload(Attribute.values).joinedload(AttributeValue.media),
        selectinload(Product.media_groups).selectinload(MediaGroup.attributes),
            selectinload(Product.media_groups).selectinload(MediaGroup.combinations).selectinload(MediaGroupCombination.media_items),
            selectinload(Product.media_groups).selectinload(MediaGroup.combinations).selectinload(MediaGroupCombination.values),    
    )

    # ✅ Price filter (discount if available, otherwise price)
    if min_price is not None or max_price is not None:
        conditions = []
        if min_price is not None:
            conditions.append(or_(
                and_(Product.discount_price != None, Product.discount_price >= min_price),
                and_(Product.discount_price == None, Product.price >= min_price)
            ))
        if max_price is not None:
            conditions.append(or_(
                and_(Product.discount_price != None, Product.discount_price <= max_price),
                and_(Product.discount_price == None, Product.price <= max_price)
            ))
        query = query.filter(*conditions)

    # ✅ Category filter (AND logic)
    if category_ids:
        # include subcategories
        subcategories = db.query(Category).filter(Category.parent_id.in_(category_ids)).all()
        subcategory_ids = [c.category_id for c in subcategories]
        all_ids = set(category_ids) | set(subcategory_ids)

        query = (
            query.join(Product.categories)
            .filter(Category.category_id.in_(all_ids))
            .group_by(Product.product_id)
            .having(func.count(func.distinct(Category.category_id)) >= len(all_ids))
        )
    products = query.all()
        
    product_dicts = jsonable_encoder(products)

    for p in product_dicts:
        p["is_in_wishlist"] = False

    # ✅ If user is logged in, fetch all wishlist product_ids once
    if user and product_dicts:
        wishlist_product_ids = {
            row.product_id
            for row in db.query(wishlist_table.c.product_id)
            .filter(wishlist_table.c.user_id == user.user_id)
            .all()
        }
        for p in product_dicts:
            if p["product_id"] in wishlist_product_ids:
                p["is_in_wishlist"] = True
    return product_dicts

@router.get("/search")
def search(
    q: str = Query(..., min_length=2),
    limit: int = Query(20, ge=1, le=100),
    offset: int = Query(0, ge=0),
    db: Session = Depends(get_db),
    user = Depends(get_optional_user),
):
    words = [w.strip() for w in q.split() if w.strip()]
    if not words:
        return {"results": [], "total": 0, "limit": limit, "offset": offset}

    # ---------------------------
    # 1) Build conditions (AND across words)
    # ---------------------------
    product_conditions = []
    for word in words:
        pat = f"%{word}%"
        product_conditions.append(or_(
            Product.product_name.ilike(pat),
            Product.description.ilike(pat),
            Product.short_description.ilike(pat),
            Product.tags.any(Tag.tag_name.ilike(pat)),
            Product.attributes.any(
                Attribute.values.any(AttributeValue.value.ilike(pat))
            )
        ))

    # Direct product matches (primary)
    direct_ids = [
        pid for (pid,) in (
            db.query(Product.product_id)
            .filter(and_(*product_conditions))
            .distinct()
            .limit(1000)  # generous cap to keep memory in check
            .all()
        )
    ]

    # ---------------------------
    # 2) Category-based matches (secondary)
    # ---------------------------
    category_ids: List[int] = []
    cat_conditions = [Category.category_name.ilike(f"%{w}%") for w in words]
    if cat_conditions:
        category_ids = [cid for (cid,) in (
            db.query(Category.category_id)
            .filter(and_(*cat_conditions))
            .limit(100)
            .all()
        )]

    cat_prod_ids: List[int] = []
    if category_ids:
        cat_prod_ids = [
            pid for (pid,) in (
                db.query(Product.product_id)
                .join(Product.categories)
                .filter(Category.category_id.in_(category_ids))
                .distinct()
                .limit(1000)
                .all()
            )
        ]

    # ---------------------------
    # 3) Fuzzy fallback (tertiary)
    # ---------------------------
    fuzzy_ids: List[int] = []
    # Only bother if we still might need more
    if True:
        candidates = db.query(Product.product_id, Product.product_name).limit(2000).all()
        q_lower = q.lower()
        for pid, pname in candidates:
            pname_l = (pname or "").lower()
            if all(w in pname_l for w in words):
                score = 100
            else:
                score = fuzz.partial_ratio(q_lower, pname_l)
            if score >= 70:
                fuzzy_ids.append(pid)

    # ---------------------------
    # 4) Merge with priority and dedupe
    #    Priority: direct (3) > category (2) > fuzzy (1)
    # ---------------------------
    SCORE_DIRECT, SCORE_CAT, SCORE_FUZZY = 3, 2, 1
    scores: Dict[int, int] = {}

    for pid in direct_ids:
        scores[pid] = max(scores.get(pid, 0), SCORE_DIRECT)
    for pid in cat_prod_ids:
        scores[pid] = max(scores.get(pid, 0), SCORE_CAT)
    for pid in fuzzy_ids:
        scores[pid] = max(scores.get(pid, 0), SCORE_FUZZY)

    # Stable, deterministic ordering:
    # 1) by score desc, 2) by product_id asc
    all_ids_sorted = sorted(scores.keys(), key=lambda pid: (-scores[pid], pid))

    total_count = len(all_ids_sorted)
    if offset >= total_count:
        page_ids: List[int] = []
    else:
        page_ids = all_ids_sorted[offset: offset + limit]

    if not page_ids:
        return {"results": [], "total": total_count, "limit": limit, "offset": offset}

    # ---------------------------
    # 5) Load page products with eager relationships
    # ---------------------------
    products = (
        db.query(Product)
        .options(            
            # --- PRODUCT RELATIONS ---
            joinedload(Product.badges),
            joinedload(Product.categories),
            selectinload(Product.media_items),

            # --- VARIATIONS & ATTRIBUTES ---
            selectinload(Product.variations)
                .selectinload(Variation.attributes),
            selectinload(Product.variations)
                .selectinload(Variation.media_items),

            # --- PRODUCT ATTRIBUTES + VALUES + MEDIA ---
            selectinload(Product.attributes)
                .selectinload(Attribute.values)
                .selectinload(AttributeValue.media),

            # --- MEDIA GROUPS + COMBINATIONS + MEDIA ITEMS ---
            selectinload(Product.media_groups)  # CHANGED: joinedload → selectinload
                .selectinload(MediaGroup.combinations)  # CHANGED: joinedload → selectinload
                .selectinload(MediaGroupCombination.media_items),

            # --- MEDIA GROUPS + COMBINATIONS + VALUES ---
            selectinload(Product.media_groups)
                .selectinload(MediaGroup.combinations)
                .selectinload(MediaGroupCombination.values),

            # --- MEDIA GROUPS + ATTRIBUTES ---
            selectinload(Product.media_groups)
                .selectinload(MediaGroup.attributes),        
            # joinedload(Product.media_items),
            # joinedload(Product.variations).joinedload(Variation.attributes),
            # joinedload(Product.variations).joinedload(Variation.media_items),
            # joinedload(Product.attributes)
            #     .joinedload(Attribute.values)
            #     .joinedload(AttributeValue.media),
            # joinedload(Product.categories),
            # joinedload(Product.badges)  # if you have this rel
        )
        .filter(Product.product_id.in_(page_ids))
        .all()
    )

    # Preserve the order of page_ids
    idx = {pid: i for i, pid in enumerate(page_ids)}
    products.sort(key=lambda p: idx.get(p.product_id, 10**9))

    # ---------------------------
    # 6) Compute wishlist flags (correct way for secondary m2m)
    # ---------------------------
    wishlist_ids = set()
    if user:
        # Efficient: only check for the current page's product IDs
        rows = (
            db.query(wishlist_table.c.product_id)
            .filter(
                wishlist_table.c.user_id == user.user_id,
                wishlist_table.c.product_id.in_(page_ids),
            )
            .all()
        )
        wishlist_ids = {pid for (pid,) in rows}

        # NOTE: This is the "simple" but less efficient alternative:
        # wishlist_ids = {p.product_id for p in user.wishlist if p.product_id in set(page_ids)}

    # ---------------------------
    # 7) Shape response
    # ---------------------------
    results = jsonable_encoder(products)
    for p in results:
        p["is_in_wishlist"] = p["product_id"] in wishlist_ids
    
    # return {
    #     "results": results,
    #     "total": total_count,
    #     "limit": limit,
    #     "offset": offset,
    # }
    return results