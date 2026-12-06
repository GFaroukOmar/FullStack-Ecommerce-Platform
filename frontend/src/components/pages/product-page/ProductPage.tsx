import React, { useState, useEffect, useMemo } from 'react';
import { publicGetProductById } from '../../../api';
import { useParams } from 'react-router-dom';
import { backendApiUrl } from '../../../utils';

// Types based on your data structure
interface MediaItem {
  url: string;
  altText: string | null;
  mediaId: number;
  createdAt: string;
}

interface ProductAttributeValue {
  value: string;
  attributeId: number;
  mediaId: number | null;
  valueId: number;
  color_code: string | null;
  media: MediaItem | null;
}

interface ProductAttribute {
  attributeName: string;
  productId: number;
  attributeId: number;
  attributeType: "label" | "color" | "pattern";
  values: ProductAttributeValue[];
}

interface VariationAttribute {
  variationId: number;
  attributeId: number;
  variationAttributeId: number;
  valueId: number;
}

interface Variation {
  stockQuantity: number;
  productId: number;
  variationId: number;
  attributes: VariationAttribute[];
  media: MediaItem[];
}

interface MediaGroup {
  groupId: number;
  productId: number;
  separatePages: boolean;
  attributes: ProductAttribute[];
  combinations: {
    groupId: number;
    combinationId: number;
    mediaItems: MediaItem[];
    values: ProductAttributeValue[];
  }[];
}

interface Product {
  productId: number;
  isInWishlist: boolean;
  productName: string;
  price: number;
  stockQuantity: number;
  maxSellingQuantity?: number;
  discountPrice?: number;
  discountEndTime?: string;
  shortDescription?: string;
  description?: string;
  mainMediaId: number | null;
  media: MediaItem[];
  badges?: { badgeId: number; badgeName: string; textColor: string; backgroundColor: string }[];
  attributes: ProductAttribute[];
  variations: Variation[];
  mediaGroups: MediaGroup[];
}

interface SelectedAttributes {
  [attributeId: number]: number; // attributeId -> valueId
}

// Main Product Page Component
const Page: React.FC<{ product: Product }> = ({ product }) => {
  const [selectedAttributes, setSelectedAttributes] = useState<SelectedAttributes>({});
  const [quantity, setQuantity] = useState(1);
  const [currentImages, setCurrentImages] = useState<MediaItem[]>([]);
  const [activeImageIndex, setActiveImageIndex] = useState(0);

  // Initialize current images with product media
  useEffect(() => {
    setCurrentImages(product.media);
  }, [product]);

  // Find available variations based on selected attributes
  const availableVariations = useMemo(() => {
    return product.variations.filter(variation => {
      return Object.entries(selectedAttributes).every(([attributeId, valueId]) => {
        return variation.attributes.some(attr => 
          attr.attributeId === parseInt(attributeId) && attr.valueId === valueId
        );
      });
    });
  }, [product.variations, selectedAttributes]);

  // Find the exact matching variation
  const currentVariation = useMemo(() => {
    return product.variations.find(variation => {
      return Object.entries(selectedAttributes).every(([attributeId, valueId]) => {
        return variation.attributes.some(attr => 
          attr.attributeId === parseInt(attributeId) && attr.valueId === valueId
        );
      }) && variation.attributes.length === Object.keys(selectedAttributes).length;
    });
  }, [product.variations, selectedAttributes]);

  // Update images when attributes change
  useEffect(() => {
    if (Object.keys(selectedAttributes).length === 0) {
      // No attributes selected, show product images
      setCurrentImages(product.media);
      return;
    }

    // Find matching media group
    const matchingMediaGroup = product.mediaGroups.find(group => {
      return group.attributes.every(attr => {
        return selectedAttributes[attr.attributeId] !== undefined;
      });
    });

    if (matchingMediaGroup) {
      // Find matching combination
      const matchingCombination = matchingMediaGroup.combinations.find(combination => {
        return combination.values.every(value => {
          return selectedAttributes[value.attributeId] === value.valueId;
        });
      });

      if (matchingCombination) {
        setCurrentImages(matchingCombination.mediaItems);
      } else {
        // Fallback to product images if no exact combination found
        setCurrentImages(product.media);
      }
    } else {
      // Fallback to product images
      setCurrentImages(product.media);
    }
  }, [selectedAttributes, product.mediaGroups, product.media]);

  // Handle attribute selection
  const handleAttributeSelect = (attributeId: number, valueId: number) => {
    setSelectedAttributes(prev => ({
      ...prev,
      [attributeId]: valueId
    }));
  };

  // Check if a value is available
  const isValueAvailable = (attributeId: number, valueId: number): boolean => {
    const testAttributes = {
      ...selectedAttributes,
      [attributeId]: valueId
    };

    return product.variations.some(variation => {
      return Object.entries(testAttributes).every(([attrId, valId]) => {
        return variation.attributes.some(attr => 
          attr.attributeId === parseInt(attrId) && attr.valueId === valId
        );
      });
    });
  };

  // Get available values for an attribute
  const getAvailableValues = (attributeId: number): number[] => {
    const availableValueIds = new Set<number>();
    
    product.variations.forEach(variation => {
      const hasSelectedAttributes = Object.entries(selectedAttributes).every(([attrId, valId]) => {
        if (parseInt(attrId) === attributeId) return true; // Skip current attribute
        return variation.attributes.some(attr => 
          attr.attributeId === parseInt(attrId) && attr.valueId === valId
        );
      });

      if (hasSelectedAttributes) {
        variation.attributes.forEach(attr => {
          if (attr.attributeId === attributeId) {
            availableValueIds.add(attr.valueId);
          }
        });
      }
    });

    return Array.from(availableValueIds);
  };

  // Handle quantity changes
  const handleQuantityChange = (newQuantity: number) => {
    const maxQuantity = currentVariation 
      ? Math.min(currentVariation.stockQuantity, product.maxSellingQuantity || currentVariation.stockQuantity)
      : Math.min(product.stockQuantity, product.maxSellingQuantity || product.stockQuantity);
    
    if (newQuantity >= 1 && newQuantity <= maxQuantity) {
      setQuantity(newQuantity);
    }
  };

  // Add to cart function
  const handleAddToCart = () => {
    // Implement your add to cart logic here
    console.log('Adding to cart:', {
      productId: product.productId,
      variationId: currentVariation?.variationId,
      quantity,
      attributes: selectedAttributes
    });
  };

  // Toggle wishlist
  const handleToggleWishlist = () => {
    // Implement your wishlist logic here
    console.log('Toggling wishlist for product:', product.productId);
  };

  const isDiscounted = product.discountPrice && product.discountPrice < product.price;
  const displayPrice = isDiscounted ? product.discountPrice : product.price;

  return (
    <div className="min-h-screen bg-white">
      {/* Product Header */}
      <div className="bg-gray-50 border-b">
        <div className="container mx-auto px-4 py-2">
          <nav className="flex space-x-2 text-sm text-gray-600">
            <a href="/" className="hover:text-gray-900">Home</a>
            <span>/</span>
            <a href="/shop" className="hover:text-gray-900">Shop</a>
            <span>/</span>
            <span className="text-gray-900">{product.productName}</span>
          </nav>
        </div>
      </div>

      {/* Main Product Section */}
      <div className="container mx-auto px-4 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12">
          {/* Product Images */}
          <div className="space-y-4">
            {/* Main Image */}
            <div className="bg-gray-100 rounded-lg overflow-hidden aspect-square">
              {currentImages.length > 0 && (
                <img
                  src={backendApiUrl+"/"+currentImages[activeImageIndex].url}
                  alt={currentImages[activeImageIndex].altText || product.productName}
                  className="w-full h-full object-cover"
                />
              )}
            </div>

            {/* Image Grid */}
            {currentImages.length > 1 && (
              <div className={`grid gap-2 ${
                currentImages.length <= 4 ? 'grid-cols-4' : 'grid-cols-5'
              }`}>
                {currentImages.map((image, index) => (
                  <button
                    key={image.mediaId}
                    onClick={() => setActiveImageIndex(index)}
                    className={`bg-gray-100 rounded-lg overflow-hidden aspect-square border-2 ${
                      activeImageIndex === index ? 'border-blue-500' : 'border-transparent'
                    }`}
                  >
                    <img
                      src={backendApiUrl+"/"+image.url}
                      alt={image.altText || product.productName}
                      className="w-full h-full object-cover"
                    />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Product Info */}
          <div className="space-y-6">
            {/* Product Name and Badges */}
            <div className="space-y-2">
              <h1 className="text-3xl font-bold text-gray-900">{product.productName}</h1>
              
              {/* Badges */}
              {product.badges && product.badges.length > 0 && (
                <div className="flex flex-wrap gap-2">
                  {product.badges.map(badge => (
                    <span
                      key={badge.badgeId}
                      className="px-3 py-1 text-xs font-medium rounded-full"
                      style={{
                        backgroundColor: badge.backgroundColor,
                        color: badge.textColor
                      }}
                    >
                      {badge.badgeName}
                    </span>
                  ))}
                </div>
              )}
            </div>

            {/* Price */}
            <div className="flex items-center space-x-2">
              <span className="text-2xl font-bold text-gray-900">
                ${displayPrice}
              </span>
              {isDiscounted && (
                <>
                  <span className="text-lg text-gray-500 line-through">
                    ${product.price}
                  </span>
                  <span className="px-2 py-1 bg-red-100 text-red-800 text-sm font-medium rounded">
                    Save ${(product.price - product.discountPrice!).toFixed(2)}
                  </span>
                </>
              )}
            </div>

            {/* Short Description */}
            {product.shortDescription && (
              <div 
                className="text-gray-600 leading-relaxed"
                dangerouslySetInnerHTML={{ __html: product.shortDescription }}
              />
            )}

            {/* Attributes Selection */}
            {product.attributes.map(attribute => (
              <div key={attribute.attributeId} className="space-y-3">
                <div className="flex items-center justify-between">
                  <label className="text-sm font-medium text-gray-900">
                    {attribute.attributeName}
                  </label>
                  {selectedAttributes[attribute.attributeId] && (
                    <span className="text-sm text-gray-500">
                      Selected: {
                        attribute.values.find(v => v.valueId === selectedAttributes[attribute.attributeId])?.value
                      }
                    </span>
                  )}
                </div>
                
                <div className="flex flex-wrap gap-2">
                  {attribute.values.map(value => {
                    const isAvailable = isValueAvailable(attribute.attributeId, value.valueId);
                    const isSelected = selectedAttributes[attribute.attributeId] === value.valueId;
                    
                    return (
                      <button
                        key={value.valueId}
                        onClick={() => isAvailable && handleAttributeSelect(attribute.attributeId, value.valueId)}
                        disabled={!isAvailable}
                        className={`
                          relative px-4 py-2 border rounded-lg text-sm font-medium transition-all duration-200
                          ${isSelected 
                            ? 'border-blue-500 bg-blue-50 text-blue-700' 
                            : isAvailable
                            ? 'border-gray-300 bg-white text-gray-700 hover:border-gray-400'
                            : 'border-gray-200 bg-gray-100 text-gray-400 cursor-not-allowed'
                          }
                        `}
                      >
                        {/* Value display based on attribute type */}
                        {attribute.attributeType === 'color' && value.color_code && (
                          <div className="flex items-center space-x-2">
                            <div 
                              className="w-4 h-4 rounded-full border"
                              style={{ backgroundColor: value.color_code }}
                            />
                            <span>{value.value}</span>
                          </div>
                        )}
                        
                        {attribute.attributeType === 'pattern' && value.media && (
                          <div className="flex items-center space-x-2">
                            <img 
                              src={backendApiUrl+"/"+value.media.url} 
                              alt={value.value}
                              className="w-6 h-6 object-cover rounded"
                            />
                            <span>{value.value}</span>
                          </div>
                        )}
                        
                        {attribute.attributeType === 'label' && (
                          <span>{value.value}</span>
                        )}

                        {/* Out of stock overlay */}
                        {!isAvailable && (
                          <div className="absolute inset-0 bg-white bg-opacity-70 rounded-lg flex items-center justify-center">
                            <div className="w-full h-px bg-gray-400 transform rotate-45" />
                          </div>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}

            {/* Stock Information */}
            <div className="space-y-2">
              {currentVariation ? (
                <div className={`text-sm font-medium ${
                  currentVariation.stockQuantity > 0 ? 'text-green-600' : 'text-red-600'
                }`}>
                  {currentVariation.stockQuantity > 0 
                    ? `In Stock (${currentVariation.stockQuantity} available)`
                    : 'Out of Stock'
                  }
                </div>
              ) : (
                <div className="text-sm text-gray-600">
                  Select options to see availability
                </div>
              )}
            </div>

            {/* Quantity and Add to Cart */}
            <div className="space-y-4">
              <div className="flex items-center space-x-4">
                <label className="text-sm font-medium text-gray-900">Quantity:</label>
                <div className="flex items-center border border-gray-300 rounded-lg">
                  <button
                    onClick={() => handleQuantityChange(quantity - 1)}
                    disabled={quantity <= 1}
                    className="px-3 py-2 text-gray-600 hover:text-gray-900 disabled:text-gray-300"
                  >
                    -
                  </button>
                  <input
                    type="number"
                    value={quantity}
                    onChange={(e) => handleQuantityChange(parseInt(e.target.value) || 1)}
                    min="1"
                    max={currentVariation?.stockQuantity || product.stockQuantity}
                    className="w-16 py-2 text-center border-0 focus:ring-0"
                  />
                  <button
                    onClick={() => handleQuantityChange(quantity + 1)}
                    disabled={quantity >= (currentVariation?.stockQuantity || product.stockQuantity)}
                    className="px-3 py-2 text-gray-600 hover:text-gray-900 disabled:text-gray-300"
                  >
                    +
                  </button>
                </div>
              </div>

              <div className="flex space-x-4">
                <button
                  onClick={handleAddToCart}
                  disabled={!currentVariation || currentVariation.stockQuantity === 0}
                  className={`
                    flex-1 px-6 py-3 rounded-lg font-medium transition-all duration-200
                    ${currentVariation && currentVariation.stockQuantity > 0
                      ? 'bg-blue-600 text-white hover:bg-blue-700'
                      : 'bg-gray-300 text-gray-500 cursor-not-allowed'
                    }
                  `}
                >
                  {currentVariation && currentVariation.stockQuantity > 0 
                    ? 'Add to Cart' 
                    : 'Out of Stock'
                  }
                </button>
                
                <button
                  onClick={handleToggleWishlist}
                  className="px-4 py-3 border border-gray-300 rounded-lg hover:border-gray-400 transition-colors duration-200"
                >
                  <svg 
                    className={`w-6 h-6 ${product.isInWishlist ? 'fill-red-500 text-red-500' : 'text-gray-400'}`}
                    fill={product.isInWishlist ? 'currentColor' : 'none'}
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z" />
                  </svg>
                </button>
              </div>
            </div>

            {/* Additional Info */}
            <div className="border-t border-gray-200 pt-6 space-y-4">
              <div className="flex items-center text-sm text-gray-600">
                <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" />
                </svg>
                Free shipping on orders over $50
              </div>
              
              <div className="flex items-center text-sm text-gray-600">
                <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z" />
                </svg>
                30-day return policy
              </div>
            </div>
          </div>
        </div>

        {/* Product Description */}
        {product.description && (
          <div className="mt-16 border-t border-gray-200 pt-12">
            <h2 className="text-2xl font-bold text-gray-900 mb-6">Product Description</h2>
            <div 
              className="prose prose-lg max-w-none text-gray-600"
              dangerouslySetInnerHTML={{ __html: product.description }}
            />
          </div>
        )}

        {/* Recommended Products Section */}
        <div className="mt-16 border-t border-gray-200 pt-12">
          <h2 className="text-2xl font-bold text-gray-900 mb-8">You May Also Like</h2>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
            {/* Add your recommended products here */}
          </div>
        </div>
      </div>
    </div>
  );
};

// Utility function to transform your DB product to the expected format
export const transformDBProduct = (dbProduct: any): Product => {
  return {
    productId: dbProduct.product_id,
    isInWishlist: dbProduct.is_in_wishlist || false,
    productName: dbProduct.product_name,
    price: dbProduct.price,
    stockQuantity: dbProduct.stock_quantity,
    maxSellingQuantity: dbProduct.max_selling_quantity,
    discountPrice: dbProduct.discount_price,
    discountEndTime: dbProduct.discount_end_time,
    shortDescription: dbProduct.short_description,
    description: dbProduct.description,
    mainMediaId: dbProduct.main_media_id,
    media: dbProduct.media_items?.map((item: any) => ({
      url: item.url,
      altText: item.alt_text,
      mediaId: item.media_id,
      createdAt: item.created_at
    })) || [],
    badges: dbProduct.badges?.map((badge: any) => ({
      badgeId: badge.badge_id,
      badgeName: badge.badge_name,
      textColor: badge.text_color,
      backgroundColor: badge.background_color
    })) || [],
    attributes: dbProduct.attributes?.map((attr: any) => ({
      attributeName: attr.attribute_name,
      productId: attr.product_id,
      attributeId: attr.attribute_id,
      attributeType: attr.attribute_type,
      values: attr.values?.map((val: any) => ({
        value: val.value,
        attributeId: val.attribute_id,
        mediaId: val.media_id,
        valueId: val.value_id,
        color_code: val.color_code,
        media: val.media ? {
          url: val.media.url,
          altText: val.media.alt_text,
          mediaId: val.media.media_id,
          createdAt: val.media.created_at
        } : null
      })) || []
    })) || [],
    variations: dbProduct.variations?.map((variation: any) => ({
      stockQuantity: variation.stock_quantity,
      productId: variation.product_id,
      variationId: variation.variation_id,
      attributes: variation.attributes?.map((attr: any) => ({
        variationId: attr.variation_id,
        attributeId: attr.attribute_id,
        variationAttributeId: attr.variation_attribute_id,
        valueId: attr.value_id
      })) || [],
      media: variation.media_items?.map((item: any) => ({
        url: item.url,
        altText: item.alt_text,
        mediaId: item.media_id,
        createdAt: item.created_at
      })) || []
    })) || [],
    mediaGroups: dbProduct.media_groups?.map((group: any) => ({
      groupId: group.group_id,
      productId: group.product_id,
      separatePages: group.separate_pages,
      attributes: group.attributes?.map((attr: any) => ({
        attributeName: attr.attribute_name,
        productId: attr.product_id,
        attributeId: attr.attribute_id,
        attributeType: attr.attribute_type,
        values: attr.values?.map((val: any) => ({
          value: val.value,
          attributeId: val.attribute_id,
          mediaId: val.media_id,
          valueId: val.value_id,
          color_code: val.color_code,
          media: val.media ? {
            url: val.media.url,
            altText: val.media.alt_text,
            mediaId: val.media.media_id,
            createdAt: val.media.created_at
          } : null
        })) || []
      })) || [],
      combinations: group.combinations?.map((combo: any) => ({
        groupId: combo.group_id,
        combinationId: combo.combination_id,
        mediaItems: combo.media_items?.map((item: any) => ({
          url: item.url,
          altText: item.alt_text,
          mediaId: item.media_id,
          createdAt: item.created_at
        })) || [],
        values: combo.values?.map((val: any) => ({
          value: val.value,
          attributeId: val.attribute_id,
          mediaId: val.media_id,
          valueId: val.value_id,
          color_code: val.color_code,
          media: val.media ? {
            url: val.media.url,
            altText: val.media.alt_text,
            mediaId: val.media.media_id,
            createdAt: val.media.created_at
          } : null
        })) || []
      })) || []
    })) || []
  };
};

const ProductPage = ()=>{
    const [product,setProduct] = useState<Product>()
    const { productId } = useParams<{ productId: string }>();
    useEffect(()=>{
        publicGetProductById(Number(productId)).then(data=>{
            console.log("recieved_product",data)
            const product = transformDBProduct(data)            
            setProduct(product)
        })        
    },[])
    if(!product) return <div>Loading...</div>
    return(
        <Page product={product}></Page>
    )
}
export default ProductPage;