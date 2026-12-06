import {
  useContext,
  useMemo,
  useState,
  memo,
  useCallback,
  useRef,
  useEffect,
} from "react";
import {
  CartProduct,
  MediaItem,
  Product,
  ProductAttribute,
  ProductAttributeValue,
  PublicDBProductReview,
  Variation,
} from "../types";
import { backendApiUrl, currency } from "../utils";
import { useNavigate } from "react-router-dom";
import { UserContext } from "../hooks/UserContext";
import { useCart } from "../hooks/CartContext";

interface ProductCardProduct extends Product {
  reviews?: PublicDBProductReview[];
  rating?: { rating: number; reviews: number };
}

// ---------- Lightweight star display ----------

const StarRating = memo(function StarRating({
  value,
  reviews,
}: {
  value: number;
  reviews: number;
}) {
  return (
    <div className="flex items-center gap-1" aria-label={`${value} out of 5`}>
      <div className="relative inline-block" style={{ fontSize: 14, lineHeight: 1 }}>
        <div className="text-gray-300 select-none">★★★★★</div>
        <div
          className="absolute inset-0 overflow-hidden text-yellow-500 select-none whitespace-nowrap"
          style={{ width: `${(value / 5) * 100}%` }}
        >
          ★★★★★
        </div>
      </div>
      <span className="text-xs text-gray-600">({reviews})</span>
    </div>
  );
});

// ---------- Media resolution ----------

function getMainProductMedia(product: Product): MediaItem | null {
  if (product.mainMediaId && product.media.length) {
    const m = product.media.find((x) => x.mediaId === product.mainMediaId);
    if (m) return m;
  }
  return product.media.length ? product.media[0] : null;
}

function findMatchingVariationMedia(
  variations: Variation[],
  sel: { attributeId: number; valueId: number }[]
): MediaItem | null {
  const exact = variations.filter((v) =>
    sel.every((s) =>
      v.attributes.some(
        (a) => a.attributeId === s.attributeId && a.valueId === s.valueId
      )
    )
  );
  if (exact.length) {
    const f = exact.find((v) => v.media.length > 0);
    if (f) return f.media[0];
  }
  const partial = variations.filter((v) =>
    sel.some((s) =>
      v.attributes.some(
        (a) => a.attributeId === s.attributeId && a.valueId === s.valueId
      )
    )
  );
  if (partial.length) {
    const f = partial.find((v) => v.media.length > 0);
    if (f) return f.media[0];
  }
  return null;
}

function findMatchingMediaFromGroup(
  group: {
    attributes: ProductAttribute[];
    combinations: {
      combinationId: number;
      values: ProductAttributeValue[];
      media: MediaItem[];
    }[];
  },
  sel: { attributeId: number; valueId: number }[]
): MediaItem | null {
  const exact = group.combinations.filter((c) =>
    sel.every((s) =>
      c.values.some(
        (v) => v.attributeId === s.attributeId && v.valueId === s.valueId
      )
    )
  );
  if (exact.length) {
    const f = exact.find((c) => c.media.length > 0);
    if (f) return f.media[0];
  }
  const partial = group.combinations.filter((c) =>
    sel.some((s) =>
      c.values.some(
        (v) => v.attributeId === s.attributeId && v.valueId === s.valueId
      )
    )
  );
  if (partial.length) {
    const f = partial.find((c) => c.media.length > 0);
    if (f) return f.media[0];
  }
  return null;
}

function getPertinentMedia(
  product: Product,
  sel: { attributeId: number; valueId: number }[]
): MediaItem | null {
  if (product.variations?.length) {
    const m = findMatchingVariationMedia(product.variations, sel);
    if (m) return m;
  }
  if (product.mediaGroups?.length) {
    const m = findMatchingMediaFromGroup(product.mediaGroups[0], sel);
    if (m) return m;
  }
  return getMainProductMedia(product);
}

function getSecondPertinentMedia(
  product: Product,
  sel: { attributeId: number; valueId: number }[]
): MediaItem | null {
  if (product.mediaGroups?.length) {
    const group = product.mediaGroups[0];
    const combo = group.combinations.find((c) =>
      sel.every((s) =>
        c.values.some(
          (v) => v.attributeId === s.attributeId && v.valueId === s.valueId
        )
      )
    );
    if (combo && combo.media.length > 1) return combo.media[1];
    if (combo && combo.media.length > 0) return combo.media[0];
  }
  if (product.variations?.length) {
    const exact = product.variations.filter((v) =>
      sel.every((s) =>
        v.attributes.some(
          (a) => a.attributeId === s.attributeId && a.valueId === s.valueId
        )
      )
    );
    const withMulti = exact.find((v) => v.media.length > 1);
    if (withMulti) return withMulti.media[1];
    const withOne = exact.find((v) => v.media.length > 0);
    if (withOne) return withOne.media[0];
  }
  if (product.media.length > 1) return product.media[1];
  return getMainProductMedia(product);
}

const imgUrl = (m?: MediaItem | null) =>
  m?.url ? `${backendApiUrl}/${m.url}` : "";

// ---------- Icons ----------

const HeartIcon = ({ className }: { className?: string }) => (
  <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth={2}
      d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z"
    />
  </svg>
);

const FilledHeartIcon = ({ className }: { className?: string }) => (
  <svg className={className} fill="currentColor" viewBox="0 0 24 24">
    <path d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z" />
  </svg>
);

// ---------- Attribute pills ----------

const AttributeButton = memo(function AttributeButton({
  attributeId,
  attributeType,
  value,
  valueId,
  colorCode,
  media,
  selected,
  onSelect,
}: {
  attributeId: number;
  attributeType: "label" | "color" | "pattern";
  value: string;
  valueId: number;
  colorCode?: string | null;
  media?: MediaItem | null;
  selected: boolean;
  onSelect: (attributeId: number, valueId: number) => void;
}) {
  const isSwatch = attributeType === "color" || attributeType === "pattern";
  return (
    <button
      onClick={(e) => {
        e.stopPropagation();
        onSelect(attributeId, valueId);
      }}
      className={`flex-shrink-0 cursor-pointer transition-colors ${
        isSwatch
          ? `w-6 h-6 border-2 ${selected ? "border-black" : "border-gray-300"}`
          : `px-2 py-1 text-xs border-2 rounded-md ${
              selected
                ? "border-black bg-black text-white"
                : "border-gray-300 bg-gray-100 text-gray-700 hover:bg-gray-200"
            }`
      }`}
      style={
        attributeType === "color"
          ? { borderRadius: "50%", backgroundColor: colorCode || "black" }
          : {}
      }
      aria-label={value}
    >
      {attributeType === "pattern" && media ? (
        <img
          src={imgUrl(media)}
          alt=""
          className="w-full h-full object-cover"
          loading="lazy"
          decoding="async"
          width={24}
          height={24}
        />
      ) : attributeType === "label" ? (
        value
      ) : null}
    </button>
  );
});

const AttributeGroup = memo(function AttributeGroup({
  attribute,
  selectedIds,
  onSelect,
}: {
  attribute: ProductAttribute;
  selectedIds: Set<number>;
  onSelect: (attributeId: number, valueId: number) => void;
}) {
  const visible = attribute.values.slice(0, 4);
  const remaining = attribute.values.length - 4;
  return (
    <div className="flex gap-1 sm:gap-2 flex-wrap items-center">
      {visible.map((v) => (
        <AttributeButton
          key={v.valueId}
          attributeId={attribute.attributeId}
          attributeType={attribute.attributeType}
          value={v.value}
          valueId={v.valueId}
          colorCode={v.color_code}
          media={v.media}
          selected={selectedIds.has(v.valueId)}
          onSelect={onSelect}
        />
      ))}
      {remaining > 0 && (
        <span className="text-xs text-gray-500 px-1">+{remaining}</span>
      )}
    </div>
  );
});

// ---------- Main card ----------

const ProductCard = ({
  product,
  imageLoading = "lazy",
}: {
  product: ProductCardProduct;
  imageLoading?: "lazy" | "eager";
}) => {
  const navigate = useNavigate();
  const { addToWishlist, removeFromWishlist } = useContext(UserContext);
  const { addToCart } = useCart();

  const [selectedAttrs, setSelectedAttrs] = useState<
    { attributeId: number; valueId: number }[]
  >([]);
  const [isInWishlist, setIsInWishlist] = useState(product.isInWishlist);

  // Detect real hover capability ONCE. If touch-only, skip hover logic entirely.
  const supportsHoverRef = useRef<boolean>(true);
  useEffect(() => {
    supportsHoverRef.current =
      typeof window !== "undefined" &&
      window.matchMedia?.("(hover: hover) and (pointer: fine)").matches;
  }, []);

  const mainMedia = useMemo(
    () =>
      product.media.find((m) => m.mediaId === product.mainMediaId) ??
      product.media[0] ??
      null,
    [product.media, product.mainMediaId]
  );

  const primaryUrl = useMemo(() => {
    if (selectedAttrs.length === 0) return imgUrl(mainMedia);
    return imgUrl(getPertinentMedia(product, selectedAttrs)) || imgUrl(mainMedia);
  }, [product, selectedAttrs, mainMedia]);

  const hoverUrl = useMemo(() => {
    if (selectedAttrs.length === 0) {
      return imgUrl(product.media[1] ?? mainMedia);
    }
    return imgUrl(getSecondPertinentMedia(product, selectedAttrs)) || primaryUrl;
  }, [product, selectedAttrs, mainMedia, primaryUrl]);

  const hasDistinctHover = !!hoverUrl && hoverUrl !== primaryUrl;

  const selectedIdSet = useMemo(
    () => new Set(selectedAttrs.map((a) => a.valueId)),
    [selectedAttrs]
  );

  const handleSelect = useCallback((attributeId: number, valueId: number) => {
    setSelectedAttrs((prev) => {
      const idx = prev.findIndex((x) => x.attributeId === attributeId);
      if (idx >= 0) {
        const next = prev.slice();
        next[idx] = { attributeId, valueId };
        return next;
      }
      return [...prev, { attributeId, valueId }];
    });
  }, []);

  const handleProductClick = useCallback(() => {
    navigate(`/product/${product.productId}`);
  }, [navigate, product.productId]);

  const handleAddToCart = useCallback(
    (e: React.MouseEvent) => {
      e.stopPropagation();
      if (product.variations && product.variations.length > 0) {
        navigate(`/product/${product.productId}`);
        return;
      }
      const item: CartProduct = {
        cartQuantity: 1,
        price: product.price,
        productId: product.productId,
        productName: product.productName,
        stockQuantity: product.stockQuantity,
        thumbnailImage: imgUrl(mainMedia),
        maxSellingQuantity: product.maxSellingQuantity,
        discountPrice: product.discountPrice,
        discountEndTime: product.discountEndTime
          ? new Date(product.discountEndTime)
          : undefined,
      };
      addToCart(item);
    },
    [addToCart, navigate, product, mainMedia]
  );

  const handleWishlistToggle = useCallback(
    (e: React.MouseEvent) => {
      e.stopPropagation();
      if (isInWishlist) removeFromWishlist(product.productId);
      else addToWishlist(product.productId);
      setIsInWishlist((w) => !w);
    },
    [addToWishlist, removeFromWishlist, isInWishlist, product.productId]
  );

  const attrs = useMemo(
    () => product.mediaGroups?.[0]?.attributes ?? product.attributes ?? [],
    [product.mediaGroups, product.attributes]
  );
  const badges = product.badges ?? [];

  return (
    <div
      className="group product-card-1 w-full relative cursor-pointer flex flex-col"
      onClick={handleProductClick}
    >
      {/*
        CSS-only hover. No React state changes on hover, no re-renders.
        content-visibility:auto skips rendering offscreen cards entirely.
      */}
      <div className="product-card-media relative overflow-hidden bg-gray-100 rounded-lg aspect-[3/4]">
        <img
          src={primaryUrl}
          alt={mainMedia?.altText || product.productName}
          loading={imageLoading}
          decoding="async"
          fetchPriority={imageLoading === "eager" ? "high" : "auto"}
          width={400}
          height={533}
          className="product-img-primary absolute inset-0 w-full h-full object-cover"
        />
        {hasDistinctHover && supportsHoverRef.current && (
          <img
            src={hoverUrl}
            alt=""
            aria-hidden
            loading="lazy"
            decoding="async"
            width={400}
            height={533}
            className="product-img-hover absolute inset-0 w-full h-full object-cover"
          />
        )}

        {badges.length > 0 && (
          <div className="absolute top-2 left-2 flex flex-col gap-2 z-10 pointer-events-none">
            {badges.slice(0, 2).map((b) => (
              <span
                key={b.badgeId}
                className="px-2 py-1 text-xs font-medium rounded-md whitespace-nowrap shadow-sm"
                style={{
                  backgroundColor: b.backgroundColor || "#3b82f6",
                  color: b.textColor || "#ffffff",
                }}
              >
                {b.badgeName}
              </span>
            ))}
          </div>
        )}

        {/* Wishlist — CSS-only fade */}
        <div className="product-card-actions absolute top-2 right-2 z-10">
          <button
            onClick={handleWishlistToggle}
            className="p-2 bg-white rounded-full shadow hover:bg-gray-50 transition-colors"
            aria-label={isInWishlist ? "Remove from wishlist" : "Add to wishlist"}
          >
            {isInWishlist ? (
              <FilledHeartIcon className="w-4 h-4 sm:w-5 sm:h-5 text-red-500" />
            ) : (
              <HeartIcon className="w-4 h-4 sm:w-5 sm:h-5 text-gray-600" />
            )}
          </button>
        </div>

        {/* Add to cart — CSS-only slide */}
        <button
          onClick={handleAddToCart}
          className="product-card-cart absolute bottom-0 left-0 right-0 bg-black text-white py-2.5 px-4 font-medium text-sm hover:bg-gray-800"
        >
          Add to Cart
        </button>
      </div>

      {attrs.length > 0 && (
        <div className="space-y-2 mt-2">
          {attrs.map((attr) => (
            <AttributeGroup
              key={attr.attributeId}
              attribute={attr}
              selectedIds={selectedIdSet}
              onSelect={handleSelect}
            />
          ))}
        </div>
      )}

      <div className="mt-3 space-y-1">
        <h3 className="font-medium text-gray-900 line-clamp-2 text-sm sm:text-base">
          {product.productName}
        </h3>

        {product.rating && (
          <StarRating
            value={product.rating.rating}
            reviews={product.rating.reviews}
          />
        )}

        <div className="flex items-center gap-2">
          {product.discountPrice ? (
            <>
              <span className="text-base sm:text-lg font-bold text-gray-900">
                {currency}
                {product.discountPrice}
              </span>
              <span className="text-sm text-gray-500 line-through">
                {currency}
                {product.price}
              </span>
            </>
          ) : (
            <span className="text-base sm:text-lg font-bold text-gray-900">
              {currency}
              {product.price}
            </span>
          )}
        </div>
      </div>
    </div>
  );
};

export default memo(ProductCard, (a, b) => a.product.productId === b.product.productId);