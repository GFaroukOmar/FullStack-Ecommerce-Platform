import { useCallback, useContext, useEffect, useState } from "react";
import { MediaItem, Product, ProductAttribute, ProductAttributeValue, PublicDBProductReview, Variation } from "../../../types";
import NavBar from "../../NavBar"
import { useParams } from "react-router-dom";
import { publicGetProductById, publicGetProductReviews } from "../../../api";
import { transformDBProduct } from "./ProductPage";
import { backendApiUrl } from "../../../utils";
import { ChevronDownIcon, ChevronUpIcon, HeartIcon, ShoppingCartIcon, ClockIcon, HandThumbUpIcon, HandThumbDownIcon } from '@heroicons/react/24/outline';
import { HeartIcon as HeartIconSolid } from '@heroicons/react/24/solid';
import { UserContext } from "../../../hooks/UserContext";
import { useNotification } from "../../../hooks/useNotification";
import { useCart } from "../../../hooks/CartContext";
import ReviewsSection from "./ReviewsSection";
import MyFooter from "../../MyFooter";
interface AttributeSelectorProps {
  product: Product;
  selectedAttributeValues: Record<number, number>; // attributeId -> valueId
  setSelectedAttributeValues: (values: Record<number, number>) => void;
}

interface ProductPageProduct  extends Product{
  reviews:PublicDBProductReview[]
  rating:{"rating":number,"reviews":number}
}
const AttributeSelector: React.FC<AttributeSelectorProps> = ({
  product,
  selectedAttributeValues,
  setSelectedAttributeValues,
}) => {
  // Get available variations based on current selections
  const getAvailableVariations = (): Variation[] => {
    return product.variations.filter(variation => {
      return Object.entries(selectedAttributeValues).every(([attributeId, valueId]) => {
        return variation.attributes.some(attr => 
          attr.attributeId === parseInt(attributeId) && attr.valueId === valueId
        );
      });
    });
  };

  // Check if a specific attribute value is available
  const isAttributeValueAvailable = (attributeId: number, valueId: number): boolean => {
    const testSelections = { ...selectedAttributeValues, [attributeId]: valueId };
    
    return product.variations.some(variation => {
      return Object.entries(testSelections).every(([attrId, valId]) => {
        return variation.attributes.some(attr => 
          attr.attributeId === parseInt(attrId) && attr.valueId === valId
        );
      });
    });
  };

  // Handle attribute value selection
  const handleAttributeSelect = (attributeId: number, valueId: number) => {
    if (!isAttributeValueAvailable(attributeId, valueId)) return;

    setSelectedAttributeValues({
      ...selectedAttributeValues,
      [attributeId]: valueId,
    });
  };

  useEffect(() => {
    console.log("in use effect getAvailableVariations", getAvailableVariations());
  }, [selectedAttributeValues]);

  // Render different attribute types
  const renderAttributeValue = (attribute: ProductAttribute, value: ProductAttributeValue) => {
    const isSelected = selectedAttributeValues[attribute.attributeId] === value.valueId;
    const isAvailable = isAttributeValueAvailable(attribute.attributeId, value.valueId);

    const baseClasses = `inline-flex items-center justify-center border transition-all duration-200 cursor-pointer ${
      !isAvailable 
        ? 'opacity-30 cursor-not-allowed grayscale' 
        : 'hover:border-gray-600 hover:scale-105'
    } ${
      isSelected 
        ? 'border-black ring-2 ring-black ring-opacity-20 scale-105' 
        : 'border-gray-300'
    }`;

    switch (attribute.attributeType) {
      case 'color':
        return (
          <button
            key={value.valueId}
            className={`${baseClasses} w-8 h-8 rounded-full`}
            style={{ backgroundColor: value.color_code || '#ccc' }}
            onClick={() => handleAttributeSelect(attribute.attributeId, value.valueId)}
            disabled={!isAvailable}
            title={value.value}
          >
            {isSelected && (
              <svg 
                className="w-4 h-4 text-white drop-shadow-md" 
                fill="currentColor" 
                viewBox="0 0 20 20"
              >
                <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
              </svg>
            )}
          </button>
        );

      case 'pattern':
        return (
          <button
            key={value.valueId}
            className={`${baseClasses} w-10 h-10 rounded-md p-0.5`}
            onClick={() => handleAttributeSelect(attribute.attributeId, value.valueId)}
            disabled={!isAvailable}
            title={value.value}
          >
            {value.media?.url ? (
              <img
                src={backendApiUrl+"/"+value.media.url}
                alt={value.value}
                className="w-full h-full object-cover rounded-sm"
              />
            ) : (
              <span className="text-xs font-medium text-gray-600 px-1">{value.value}</span>
            )}
            {isSelected && (
              <div className="absolute inset-0 border-2 border-black rounded-md pointer-events-none" />
            )}
          </button>
        );

      case 'label':
      default:
        return (
          <button
            key={value.valueId}
            className={`${baseClasses} px-3 py-1.5 min-w-10 rounded-md ${
              isSelected ? 'bg-black text-white' : 'bg-white text-gray-700'
            }`}
            onClick={() => handleAttributeSelect(attribute.attributeId, value.valueId)}
            disabled={!isAvailable}
          >
            <span className={`text-xs font-medium whitespace-nowrap ${
              isSelected ? 'text-white' : 'text-gray-700'
            }`}>
              {value.value}
            </span>
          </button>
        );
    }
  };

  return (
    <div className="space-y-4">
      {product.attributes.map((attribute) => (
        <div key={attribute.attributeId} className="pb-3 last:pb-0 last:border-b-0">
          <div className="flex items-center justify-between mb-2">
            <h3 className="text-sm font-semibold text-gray-900">
              {attribute.attributeName}
            </h3>
            {selectedAttributeValues[attribute.attributeId] && (
              <span className="text-xs text-gray-500">
                Selected: {
                  attribute.values.find(
                    v => v.valueId === selectedAttributeValues[attribute.attributeId]
                  )?.value
                }
              </span>
            )}
          </div>
          
          <div className="flex flex-wrap gap-1.5">
            {attribute.values.map((value) => renderAttributeValue(attribute, value))}
          </div>
        </div>
      ))}
    </div>
  );
};
const getProductMedia = (
  product: Product,
  selectedAttributeValues: Record<number, number>
): MediaItem[] => {
  // Case 1: No media groups and no variations - return product media
  if ((!product.mediaGroups || product.mediaGroups.length === 0) && 
      (!product.variations || product.variations.length === 0)) {
    return [...product.media];
  }

  // Case 2: Has variations but no media groups
  if ((!product.mediaGroups || product.mediaGroups.length === 0) && 
      product.variations && product.variations.length > 0) {
    
    const selectedVariation = getSelectedVariation(product, selectedAttributeValues);
    const resultMedia: MediaItem[] = [];

    // Add variation media first if available
    if (selectedVariation && selectedVariation.media.length > 0) {
      resultMedia.push(...selectedVariation.media);
    }

    // Add product media (avoid duplicates if any)
    product.media.forEach(mediaItem => {
      if (!resultMedia.some(item => item.mediaId === mediaItem.mediaId)) {
        resultMedia.push(mediaItem);
      }
    });

    return resultMedia;
  }

  // Case 3 & 4: Has media groups
  if (product.mediaGroups && product.mediaGroups.length > 0) {
    const mediaGroup = product.mediaGroups[0]; // Only one media group as per notes
    
    // Find the most pertinent combination based on selected attribute values
    let pertinentCombination = findPertinentCombination(mediaGroup, selectedAttributeValues);
    
    const resultMedia: MediaItem[] = [];
    
    // Check if we have a selected variation with media
    const selectedVariation = getSelectedVariation(product, selectedAttributeValues);
    const hasVariationMedia = selectedVariation && selectedVariation.media.length > 0;

    // Case 4: If product has variations AND selected variation has media
    if (hasVariationMedia) {
      // Add variation media as first element
      resultMedia.push(...selectedVariation.media);
      
      // Add other combination media (excluding the variation media if it exists in combinations)
      if (pertinentCombination) {
        pertinentCombination.media.forEach(mediaItem => {
          if (!resultMedia.some(item => item.mediaId === mediaItem.mediaId)) {
            resultMedia.push(mediaItem);
          }
        });
      }
    } 
    // Case 3: No variation media, use combination media
    else if (pertinentCombination) {
        //@ts-ignore
      resultMedia.push(...pertinentCombination.mediaItems);
    }
    
    // If no pertinent combination found or no media from combinations, fall back to product media
    if (resultMedia.length === 0) {
      return [...product.media];
    }

    return resultMedia;
  }

  // Fallback: return product media
  return [...product.media];
};

// Helper function to find the most pertinent combination
const findPertinentCombination = (
  mediaGroup: Product['mediaGroups'][0],
  selectedAttributeValues: Record<number, number>
): Product['mediaGroups'][0]['combinations'][0] | null => {
  
  if (!mediaGroup.combinations || mediaGroup.combinations.length === 0) {
    return null;
  }

  // Filter combinations that match the selected attribute values
  const matchingCombinations = mediaGroup.combinations.filter(combination => {
    return combination.values.every(value => {
      const selectedValueId = selectedAttributeValues[value.attributeId];
      return selectedValueId === value.valueId;
    });
  });

  // Return the first matching combination (should be only one perfect match)
  if (matchingCombinations.length > 0) {
    return matchingCombinations[0];
  }

  // If no perfect match, find the combination with the most matching attributes
  let bestMatch: Product['mediaGroups'][0]['combinations'][0] | null = null;
  let bestMatchScore = 0;

  mediaGroup.combinations.forEach(combination => {
    let matchScore = 0;
    
    combination.values.forEach(value => {
      const selectedValueId = selectedAttributeValues[value.attributeId];
      if (selectedValueId === value.valueId) {
        matchScore++;
      }
    });

    if (matchScore > bestMatchScore) {
      bestMatchScore = matchScore;
      bestMatch = combination;
    }
  });

  return bestMatch;
};

// Standalone function if you need it separately
const getSelectedVariation = (
  product: Product,
  selectedAttributeValues: Record<number, number>
): Variation | undefined => {
  if (!product.variations.length) return undefined;

  const allAttributeIds = product.attributes.map(attr => attr.attributeId);
  const hasAllSelections = allAttributeIds.every(attrId => 
    selectedAttributeValues[attrId] !== undefined
  );

  if (!hasAllSelections) return undefined;

  return product.variations.find(variation => {
    const variationAttributeMap = variation.attributes.reduce((acc, attr) => {
      acc[attr.attributeId] = attr.valueId;
      return acc;
    }, {} as Record<number, number>);

    return allAttributeIds.every(attrId => 
      variationAttributeMap[attrId] === selectedAttributeValues[attrId]
    );
  });
};
interface Review {
  reviewId: number;
  author: string;
  rating: number;
  initialHelpful: boolean | null;
  content: string | null;
  isHelpfulCount: number;
  isNotHelpfulCount: number;
  title: string | null;
}

const MyProductPage = ({ product,setProduct }: {product: ProductPageProduct,setProduct:any }) => {
  const [selectedAttributeValues, setSelectedAttributeValues] = useState<Record<number, number>>({});
  const [media, setMedia] = useState<MediaItem[]>(product.media);
  const [activeAccordion, setActiveAccordion] = useState<string | null>('description');
  const [reviews, setReviews] = useState<Review[]>([]);
  const [reviewsOffset, setReviewsOffset] = useState(0);
  const [hasMoreReviews, setHasMoreReviews] = useState(true);
  const [isLoadingReviews, setIsLoadingReviews] = useState(false);
  const [selectedImage, setSelectedImage] = useState(0);
  const [timeLeft, setTimeLeft] = useState(calculateTimeLeft());
  const [isInWishList, setIsInWishList] = useState(product.isInWishlist);
  const {addNotification} = useNotification()
  const {addToCart} = useCart()
  // Calculate time left for discount
  function calculateTimeLeft() {
    if (!product.discountEndTime) return null;
    
    const end = new Date(product.discountEndTime).getTime();
    const now = new Date().getTime();
    const difference = end - now;
    
    if (difference <= 0) return null;
    
    return {
      days: Math.floor(difference / (1000 * 60 * 60 * 24)),
      hours: Math.floor((difference % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60)),
      minutes: Math.floor((difference % (1000 * 60 * 60)) / (1000 * 60)),
      seconds: Math.floor((difference % (1000 * 60)) / 1000)
    };
  }

  // Load reviews
  const loadReviews = useCallback(async (offset: number) => {
    if (!hasMoreReviews && offset > 0) return;
    
    setIsLoadingReviews(true);
    try {
      const data = await publicGetProductReviews(product.productId, offset, 25);
      const tempReviews: Review[] = data.map(dbr => ({
        ...dbr,
        reviewId: dbr.review_id,
        initialHelpful: dbr.is_helpful,
        content: dbr.comment,
        isHelpfulCount: dbr.is_helpful_counter,
        isNotHelpfulCount: dbr.is_not_helpful_counter,
      }));

      if (offset === 0) {
        setReviews(tempReviews);
      } else {
        setReviews(prev => [...prev, ...tempReviews]);
      }
      
      setHasMoreReviews(tempReviews.length === 25);
      setReviewsOffset(offset + tempReviews.length);
    } catch (error) {
      console.error('Failed to load reviews:', error);
    } finally {
      setIsLoadingReviews(false);
    }
  }, [product.productId, hasMoreReviews]);

  // Infinite scroll for reviews
  useEffect(() => {
    const handleScroll = () => {
      if (isLoadingReviews || !hasMoreReviews) return;
      
      const reviewsSection = document.getElementById('reviews-section');
      if (reviewsSection) {
        const { bottom } = reviewsSection.getBoundingClientRect();
        if (bottom <= window.innerHeight + 100) {
          loadReviews(reviewsOffset);
        }
      }
    };

    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, [isLoadingReviews, hasMoreReviews, reviewsOffset, loadReviews]);
  const user = useContext(UserContext);
  const handleCreateReview = () => {
    user.createReview(product.productId);
  };
  // Initial load and media update
  useEffect(() => {
    loadReviews(0);
  }, [loadReviews]);

  useEffect(() => {
    console.log("selected variation:", getSelectedVariation(product, selectedAttributeValues));
    setMedia(getProductMedia(product, selectedAttributeValues));
    setSelectedImage(0);
  }, [selectedAttributeValues, product]);

  // Countdown timer
  useEffect(() => {
    if (!product.discountEndTime) return;
    
    const timer = setInterval(() => {
      const newTimeLeft = calculateTimeLeft();
      setTimeLeft(newTimeLeft);
      if (!newTimeLeft) {
        clearInterval(timer);
      }
    }, 1000);

    return () => clearInterval(timer);
  }, [product.discountEndTime]);
  const {addToWishlist,removeFromWishlist} = useContext(UserContext)
  // Event handlers
  const handleAddToWishlist = () => {
    if(isInWishList){
      removeFromWishlist(product.productId)
      setIsInWishList(false)
    }
    else{
      addToWishlist(product.productId)
      setIsInWishList(true)
    }
    console.log('Add to wishlist clicked', { productId: product.productId });

    
  };

  const handleAddToCart = () => {
    const selectedVariation = getSelectedVariation(product, selectedAttributeValues);
    if(!selectedVariation && product.attributes && product.attributes.length>0){
      addNotification('error','no variation selected','please select variant first before adding to cart')
      return
    }
    let cartProduct
      if(product.attributes.length===0){
            cartProduct = {
                productId: product.productId,                
                productName: product.productName,
                cartQuantity: 1,
                price: product.price,                
                discountPrice: product.discountPrice,
                stockQuantity: product.stockQuantity,
                maxSellingQuantity: product.maxSellingQuantity,                
                thumbnailImage:backendApiUrl+"/"+media[0]?.url || "/placeholder.png",
            };
          }
      else{
        const variation = selectedVariation!
        console.log("variation is to cart",variation)
          cartProduct = {
              productId: product.productId,
              variationId: variation.variationId,
              productName: product.productName,
              cartQuantity: 1,
              price: product.price,
              discountPrice: product.discountPrice,
              stockQuantity: variation.stockQuantity,
              maxSellingQuantity: product.maxSellingQuantity,
              thumbnailImage:backendApiUrl+"/"+media[0]?.url || "/placeholder.png",
              attributes: variation.attributes.map(attr=>({
                attributeName:product.attributes.find(a=>a.attributeId===attr.attributeId)?.attributeName || '',  
                value:product.attributes.find(a=>a.attributeId===attr.attributeId)?.values.find(v=>v.valueId===attr.valueId)?.value || ''
              })),
          };
      }
      
      addToCart(cartProduct)  
  };

  const handleHelpfulClick = (reviewId: number, isHelpful: boolean) => {
    console.log('Helpful click', { reviewId, isHelpful });
    
    setReviews(prev => prev.map(review => {
      if (review.reviewId === reviewId) {
        const wasPreviouslyHelpful = review.initialHelpful;
        
        // If clicking the same button again, remove the vote
        if (wasPreviouslyHelpful === isHelpful) {
          return {
            ...review,
            initialHelpful: null,
            isHelpfulCount: isHelpful ? review.isHelpfulCount - 1 : review.isHelpfulCount,
            isNotHelpfulCount: !isHelpful ? review.isNotHelpfulCount - 1 : review.isNotHelpfulCount,
          };
        }
        
        // If changing vote
        const newReview = {
          ...review,
          initialHelpful: isHelpful,
          isHelpfulCount: isHelpful ? review.isHelpfulCount + 1 : Math.max(0, review.isHelpfulCount - (wasPreviouslyHelpful === false ? 0 : 1)),
          isNotHelpfulCount: !isHelpful ? review.isNotHelpfulCount + 1 : Math.max(0, review.isNotHelpfulCount - (wasPreviouslyHelpful === true ? 0 : 1)),
        };
        
        // Ensure counts don't go below 0
        newReview.isHelpfulCount = Math.max(0, newReview.isHelpfulCount);
        newReview.isNotHelpfulCount = Math.max(0, newReview.isNotHelpfulCount);
        
        return newReview;
      }
      return review;
    }));
  };

  const toggleAccordion = (section: string) => {
    setActiveAccordion(activeAccordion === section ? null : section);
  };

  const formatPrice = (price: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
    }).format(price);
  };

  return (
    <>
      <NavBar />
      <div className="min-h-screen bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="lg:grid lg:grid-cols-2 lg:gap-x-8 lg:items-start">
            {/* Image gallery */}
            <div className="flex flex-col-reverse">
              {/* Image grid */}
              <div className="hidden mt-6 w-full max-w-2xl mx-auto sm:block lg:max-w-none">
                <div className="grid grid-cols-4 gap-2">
                  {media.map((image, index) => (
                    <button
                      key={image.mediaId}
                      className={`relative h-24 bg-white rounded-md flex items-center justify-center overflow-hidden ${
                        selectedImage === index ? 'ring-2 ring-black' : 'ring-1 ring-gray-200'
                      }`}
                      onClick={() => setSelectedImage(index)}
                    >
                      <img
                        src={backendApiUrl + "/" + image.url}
                        alt={image.altText || `Product image ${index + 1}`}
                        className="w-full h-full object-center object-cover"
                      />
                    </button>
                  ))}
                </div>
              </div>

              {/* Main image */}
              <div className="w-full aspect-w-1 aspect-h-1">
                <img
                  src={backendApiUrl + "/" + media[selectedImage]?.url}
                  alt={media[selectedImage]?.altText || product.productName}
                  className="w-full h-full object-center object-cover sm:rounded-lg"
                />
              </div>
            </div>

            {/* Product info */}
            <div className="mt-10 px-4 sm:px-0 sm:mt-16 lg:mt-0">
              {/* Product name and rating */}
              <div className="mb-4">
                <h1 className="text-3xl font-extrabold tracking-tight text-gray-900">
                  {product.productName}
                </h1>
                {product.rating && (
                  <div className="mt-3 flex items-center">
                    <div className="flex items-center">
                      <div className="flex">
                        {[0, 1, 2, 3, 4].map((rating) => (
                          <svg
                            key={rating}
                            className={`h-5 w-5 flex-shrink-0 ${
                              product.rating.rating > rating ? 'text-gray-900' : 'text-gray-200'
                            }`}
                            fill="currentColor"
                            viewBox="0 0 20 20"
                          >
                            <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
                          </svg>
                        ))}
                      </div>
                      <p className="ml-2 text-sm text-gray-900">
                        {product.rating.rating.toFixed(1)}
                      </p>
                    </div>
                    <div className="ml-4 pl-4 border-l border-gray-300">
                      <p className="text-sm text-gray-500">
                        {product.rating.reviews} reviews
                      </p>
                    </div>
                  </div>
                )}
              </div>

              {/* Short description */}
              {product.shortDescription && (
                <p dangerouslySetInnerHTML={{ __html: product.shortDescription }} className="text-lg text-gray-700 mb-6">
                  {}
                </p>
              )}

              {/* Price */}
              <div className="mb-6">
                <div className="flex items-center">
                  {product.discountPrice ? (
                    <>
                      <p className="text-3xl text-gray-900">
                        {formatPrice(product.discountPrice)}
                      </p>
                      <p className="ml-2 text-lg text-gray-500 line-through">
                        {formatPrice(product.price)}
                      </p>
                      {timeLeft && (
                        <div className="ml-4 flex items-center text-sm text-red-600">
                          <ClockIcon className="flex-shrink-0 mr-1 h-4 w-4" />
                          <span>
                            {timeLeft.days}d {timeLeft.hours}h {timeLeft.minutes}m {timeLeft.seconds}s
                          </span>
                        </div>
                      )}
                    </>
                  ) : (
                    <p className="text-3xl text-gray-900">
                      {formatPrice(product.price)}
                    </p>
                  )}
                </div>
              </div>

              {/* Attribute selector */}
              <div className="mb-8">
                <AttributeSelector
                  setSelectedAttributeValues={setSelectedAttributeValues}
                  selectedAttributeValues={selectedAttributeValues}
                  product={product}
                />
              </div>

              {/* Add to cart and wishlist buttons */}
              <div className="flex space-x-4 mb-8">
                <button
                  onClick={handleAddToCart}
                  className="max-w-xs flex-1 bg-black border border-transparent rounded-md py-3 px-8 flex items-center justify-center text-base font-medium text-white hover:bg-gray-800 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-black"
                >
                  <ShoppingCartIcon className="h-5 w-5 mr-2" />
                  Add to Cart
                </button>
                <button
                  onClick={handleAddToWishlist}
                  className="flex-shrink-0 border border-gray-300 rounded-md p-3 flex items-center justify-center text-gray-400 hover:bg-gray-50 hover:text-gray-500"
                >
                  {isInWishList ? (
                    <HeartIconSolid className="h-6 w-6 text-red-500" />
                  ) : (
                    <HeartIcon className="h-6 w-6" />
                  )}
                </button>
              </div>

              {/* Description accordion */}
              <div className="border-t border-gray-200 pt-6">
                <button
                  onClick={() => toggleAccordion('description')}
                  className="flex justify-between items-center w-full text-left"
                >
                  <h3 className="text-lg font-medium text-gray-900">Description</h3>
                  {activeAccordion === 'description' ? (
                    <ChevronUpIcon className="h-5 w-5 text-gray-500" />
                  ) : (
                    <ChevronDownIcon className="h-5 w-5 text-gray-500" />
                  )}
                </button>
                {activeAccordion === 'description' && product.description && (
                  <div className="mt-4 prose prose-sm text-gray-500 max-w-none">
                    <p dangerouslySetInnerHTML={{ __html: product.description }}></p>
                  </div>
                )}
              </div>

              {/* Reviews accordion */}
              <div className="border-t border-gray-200 pt-6">
                <button
                  onClick={() => toggleAccordion('reviews')}
                  className="flex justify-between items-center w-full text-left"
                >
                  <h3 className="text-lg font-medium text-gray-900">
                    Reviews ({product.rating?.reviews || 0})
                  </h3>
                  {activeAccordion === 'reviews' ? (
                    <ChevronUpIcon className="h-5 w-5 text-gray-500" />
                  ) : (
                    <ChevronDownIcon className="h-5 w-5 text-gray-500" />
                  )}
                </button>
                {activeAccordion === 'reviews' && (
                  <div id="reviews-section" className="mt-4 space-y-6 max-h-96 overflow-y-auto">
                     <button
                      onClick={handleCreateReview}
                      className="w-full py-3 px-4 bg-gray-900 text-white font-medium rounded-lg hover:bg-gray-800 transition-colors flex items-center justify-center gap-2"
                    >
                      <span className="text-lg">✍️</span>
                      Write a Review
                    </button>
                    {reviews.map((review) => (
                      <div key={review.reviewId} className="border-b border-gray-200 pb-6 last:border-b-0">
                        <div className="flex items-center mb-2">
                          <div className="flex items-center">
                            {[0, 1, 2, 3, 4].map((rating) => (
                              <svg
                                key={rating}
                                className={`h-4 w-4 flex-shrink-0 ${
                                  review.rating > rating ? 'text-gray-900' : 'text-gray-200'
                                }`}
                                fill="currentColor"
                                viewBox="0 0 20 20"
                              >
                                <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
                              </svg>
                            ))}
                          </div>
                          <p className="ml-2 text-sm font-medium text-gray-900">
                            {review.author}
                          </p>
                        </div>
                        
                        {review.title && (
                          <h4 className="text-sm font-medium text-gray-900 mb-2">
                            {review.title}
                          </h4>
                        )}
                        
                        {review.content && (
                          <p className="text-sm text-gray-600 mb-3">
                            {review.content}
                          </p>
                        )}
                        
                        <div className="flex items-center space-x-4">
                          <button
                            onClick={() => handleHelpfulClick(review.reviewId, true)}
                            className={`flex items-center text-sm ${
                              review.initialHelpful === true ? 'text-black' : 'text-gray-500'
                            }`}
                          >
                            <HandThumbUpIcon className="h-4 w-4 mr-1" />
                            Helpful ({review.isHelpfulCount})
                          </button>
                          <button
                            onClick={() => handleHelpfulClick(review.reviewId, false)}
                            className={`flex items-center text-sm ${
                              review.initialHelpful === false ? 'text-black' : 'text-gray-500'
                            }`}
                          >
                            <HandThumbDownIcon className="h-4 w-4 mr-1" />
                            Not Helpful ({review.isNotHelpfulCount})
                          </button>
                        </div>
                      </div>
                    ))}
                    
                    {isLoadingReviews && (
                      <div className="text-center text-gray-500 py-4">
                        Loading more reviews...
                      </div>
                    )}
                    
                    {!hasMoreReviews && reviews.length > 0 && (
                      <div className="text-center text-gray-500 py-4">
                        No more reviews to load
                      </div>
                    )}
                    
                    
                  </div>
                )}
              </div>
              {/* <ReviewsSection  setProduct={setProduct} product={product} ></ReviewsSection> */}
            </div>
          </div>
        </div>
      </div>
    </>
  );
};


const MyProductPageFinal = ()=>{
    const [product,setProduct] = useState<ProductPageProduct>()
    console.log("transformed product",product)
    useEffect(()=>{},[product?.reviews])
    const { productId } = useParams<{ productId: string }>();
    useEffect(()=>{
        publicGetProductById(Number(productId)).then(data=>{
            console.log("recieved_product",data)
            const product = {...transformDBProduct(data),
              
            }                        
            //@ts-ignore
            console.log("rating",data.rating)
            //@ts-ignore
            setProduct({...product, isInWishlist: data.is_in_wishlist,reviews:data.reviews,rating:{rating:data.rating.rating,reviews:data.rating.reviews}})
        })        
    },[])
    if(!product) return <div>Loading...</div>
    return(
      <>
        <MyProductPage setProduct={setProduct} product={product}></MyProductPage>
        <MyFooter></MyFooter>
      </>

    )
}
export default MyProductPageFinal