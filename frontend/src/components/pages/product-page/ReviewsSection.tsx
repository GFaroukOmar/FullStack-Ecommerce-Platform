import React, { useState, useEffect, useRef, useContext } from 'react';
import { ThumbsUp, ThumbsDown, ChevronDown, X } from 'lucide-react';
import { Product, PublicDBProductReview } from '../../../types';
import { publicGetProductReviews } from '../../../api';
import { UserContext } from '../../../hooks/UserContext';

interface ProductPageProduct  extends Product{
  reviews:PublicDBProductReview[]
  rating:{"rating":number,"reviews":number}
}
type ReviewsPopupProps = {
  isOpen: boolean;
  onClose: () => void;
  productId: number;
  setProduct: React.Dispatch<React.SetStateAction<ProductPageProduct | null>>;
};

type Review = {
  reviewId: number;
  author: string;
  rating: number;
  title: string | null;
  content: string | null;
  isHelpfulCount: number;
  isNotHelpfulCount: number;
  initialHelpful: boolean | null;
};

const ReviewsPopup: React.FC<ReviewsPopupProps> = ({ isOpen, onClose, productId, setProduct }) => {
  const [reviews, setReviews] = useState<Review[]>([]);
  const [offset, setOffset] = useState(0);
  const [hasMore, setHasMore] = useState(true);
  const [loading, setLoading] = useState(false);

  const containerRef = useRef<HTMLDivElement>(null);

  const fetchReviews = async (newOffset: number) => {
    if (loading || !hasMore) return;

    setLoading(true);
    try {
      const data = await publicGetProductReviews(productId, offset, 25);
      console.log("reviews data is ", data);
      const tempReviews: Review[] = data.map(dbr => ({
        ...dbr,
        reviewId: dbr.review_id,
        initialHelpful: dbr.is_helpful,
        content: dbr.comment,
        isHelpfulCount: dbr.is_helpful_counter,
        isNotHelpfulCount: dbr.is_not_helpful_counter,
      }));
      if (data.length < 25) setHasMore(false);

      setReviews(prev => [...prev, ...tempReviews]);
      setOffset(newOffset + 25);
    } catch (err) {
      console.error("Failed to fetch reviews", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isOpen) {
      setReviews([]);
      setOffset(0);
      setHasMore(true);
      fetchReviews(0);
    }
  }, [isOpen]);

  const handleScroll = () => {
    if (!containerRef.current) return;

    const { scrollTop, scrollHeight, clientHeight } = containerRef.current;

    if (scrollTop + clientHeight >= scrollHeight - 50) {
      fetchReviews(offset);
    }
  };

  if (!isOpen) return null;

  return (
    <div 
      className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4"
      onClick={(e) => { e.stopPropagation(); onClose(); }}
    >
      <div 
        className="bg-white w-full max-w-3xl h-[80vh] flex flex-col rounded-lg shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-gray-200">
          <h2 className="text-2xl font-bold text-gray-900">Product Reviews</h2>
          <button 
            onClick={onClose}
            className="p-2 hover:bg-gray-100 rounded-full transition-colors"
            aria-label="Close reviews"
          >
            <X size={24} className="text-gray-700" />
          </button>
        </div>

        {/* Reviews List */}
        <div 
          ref={containerRef}
          onScroll={handleScroll}
          className="flex-1 overflow-y-auto p-6 space-y-4"
        >
          {reviews.map((review, index) => (
            <AccordionReviewCell
              key={`${review.reviewId}-${index}`}
              {...review}
              setProduct={setProduct}
            />
          ))}
          
          {loading && (
            <div className="flex justify-center py-8">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-gray-900"></div>
            </div>
          )}
          
          {!hasMore && reviews.length > 0 && (
            <p className="text-center text-gray-500 py-4 border-t border-gray-200">
              No more reviews to load
            </p>
          )}
          
          {!hasMore && reviews.length === 0 && (
            <div className="text-center py-12">
              <p className="text-gray-500 text-lg">No reviews yet</p>
              <p className="text-gray-400 mt-2">Be the first to share your thoughts!</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

interface AccordionReviewCellProps extends Review {
  setProduct: React.Dispatch<React.SetStateAction<ProductPageProduct | null>>;
}

const AccordionReviewCell: React.FC<AccordionReviewCellProps> = ({
  reviewId,
  author,
  rating,
  title,
  content,
  initialHelpful = null,
  setProduct,
  isHelpfulCount,
  isNotHelpfulCount,
}) => {
  const [isHelpful, setIsHelpful] = useState<boolean | null>(initialHelpful);
  const [isHelpfulCounter, setIsHelpfulCounter] = useState<number>(isHelpfulCount);
  const [isNotHelpfulCounter, setIsNotHelpfulCounter] = useState<number>(isNotHelpfulCount);
  const [loading, setLoading] = useState<boolean>(false);
  const [expanded, setExpanded] = useState(false);

  const changeProduct = (isHelpful: boolean | null) => {
    setProduct(prev => {
      if (!prev) return prev;
      return {
        ...prev,
        reviews: prev.reviews.map(r =>
          r.review_id === reviewId
            ? { ...r, is_helpful: isHelpful }
            : r
        ),
      };
    });
  };

  const user = useContext(UserContext);

  const handleVote = async (value: boolean | null) => {
    if (loading) return;
    setLoading(true);

    try {
      setIsHelpful(value);
      changeProduct(value);

      setIsHelpfulCounter(prev => {
        if (isHelpful === null && value === true) return prev + 1;
        if (isHelpful === true && value === null) return prev - 1;
        if (isHelpful === false && value === true) return prev + 1;
        if (isHelpful === true && value === false) return prev - 1;
        return prev;
      });

      setIsNotHelpfulCounter(prev => {
        if (isHelpful === null && value === false) return prev + 1;
        if (isHelpful === false && value === null) return prev - 1;
        if (isHelpful === true && value === false) return prev + 1;
        if (isHelpful === false && value === true) return prev - 1;
        return prev;
      });

      if (value === null) {
        await user.deleteReview(reviewId, undefined);
      } else {
        await user.voteReview(reviewId, value, undefined);
      }
    } finally {
      setLoading(false);
    }
  };

  const handleUpvote = () => handleVote(isHelpful === true ? null : true);
  const handleDownvote = () => handleVote(isHelpful === false ? null : false);

  return (
    <div className="border border-gray-200 rounded-lg p-5 bg-white hover:bg-gray-50 transition-colors">
      {/* Header */}
      <div className="flex items-start justify-between mb-4">
        <div className="flex-1">
          {/* Title & Rating */}
          <div className="flex items-center gap-4 mb-2">
            {title && (
              <h3 className="text-lg font-semibold text-gray-900">{title}</h3>
            )}
            <div className="flex items-center gap-1">
              {[...Array(5)].map((_, i) => (
                <span
                  key={i}
                  className={`text-xl ${
                    i < Math.floor(rating) ? 'text-gray-900' :
                    i < rating ? 'text-gray-700' : 'text-gray-300'
                  }`}
                >
                  ★
                </span>
              ))}
              <span className="ml-2 text-gray-700 font-medium">
                {rating.toFixed(1)}
              </span>
            </div>
          </div>
          
          {/* Author */}
          <p className="text-gray-600 text-sm">
            By <span className="font-medium text-gray-900">{author}</span>
          </p>
        </div>
      </div>

      {/* Content */}
      <div className="mb-4">
        {content && (
          <>
            <p className={`text-gray-700 ${!expanded && content.length > 200 ? 'line-clamp-3' : ''}`}>
              {content}
            </p>
            {content.length > 200 && (
              <button
                onClick={() => setExpanded(!expanded)}
                className="mt-2 text-gray-600 hover:text-gray-900 text-sm font-medium flex items-center gap-1"
              >
                {expanded ? 'Show less' : 'Read more'}
                <ChevronDown 
                  size={16} 
                  className={`transition-transform ${expanded ? 'rotate-180' : ''}`}
                />
              </button>
            )}
          </>
        )}
      </div>

      {/* Helpful Section */}
      <div className="flex items-center gap-4 pt-4 border-t border-gray-100">
        <div className="text-sm text-gray-600">Was this review helpful?</div>
        <div className="flex items-center gap-2">
          <button
            onClick={handleUpvote}
            disabled={loading}
            className={`flex items-center gap-2 px-3 py-1.5 rounded-md transition-colors ${
              isHelpful === true 
                ? 'bg-gray-900 text-white' 
                : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
            } ${loading ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}`}
          >
            <ThumbsUp size={16} className={isHelpful === true ? '' : 'opacity-70'} />
            <span className="font-medium">{isHelpfulCounter}</span>
          </button>
          
          <button
            onClick={handleDownvote}
            disabled={loading}
            className={`flex items-center gap-2 px-3 py-1.5 rounded-md transition-colors ${
              isHelpful === false 
                ? 'bg-gray-900 text-white' 
                : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
            } ${loading ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}`}
          >
            <ThumbsDown size={16} className={isHelpful === false ? '' : 'opacity-70'} />
            <span className="font-medium">{isNotHelpfulCounter}</span>
          </button>
        </div>
      </div>
    </div>
  );
};

const ReviewsSection = ({ product, setProduct }: { 
  setProduct: React.Dispatch<React.SetStateAction<ProductPageProduct | null>>; 
  product: ProductPageProduct;
}) => {
  const [reviewsPopup, setReviewsPopup] = useState(false);
  const user = useContext(UserContext);
  const [reviews, setReviews] = useState<Review[]>(
    product.reviews.map(r => ({
      ...r,
      rating: r.rating,
      content: r.comment,
      initialHelpful: r.is_helpful,
      reviewId: r.review_id,
      isHelpfulCount: r.is_helpful_counter,
      isNotHelpfulCount: r.is_not_helpful_counter,
    }))
  );

  const handleCreateReview = () => {
    user.createReview(product.productId);
  };

  return (
    <div id="reviews" className="border border-gray-200 rounded-lg p-6 bg-white">
      <ReviewsPopup 
        setProduct={setProduct} 
        productId={product.productId} 
        isOpen={reviewsPopup} 
        onClose={() => setReviewsPopup(false)} 
      />
      
      {/* Accordion Header */}
      <div 
        className="flex items-center justify-between cursor-pointer mb-4"
        onClick={() => {
          // Toggle expanded state logic if needed
        }}
      >
        <div>
          <h3 className="text-xl font-bold text-gray-900 mb-1">Customer Reviews</h3>
          <div className="flex items-center gap-2">
            <div className="flex items-center">
              {[...Array(5)].map((_, i) => (
                <span
                  key={i}
                  className={`text-2xl ${
                    i < Math.floor(product.rating.rating) ? 'text-gray-900' :
                    i < product.rating.rating ? 'text-gray-700' : 'text-gray-300'
                  }`}
                >
                  ★
                </span>
              ))}
            </div>
            <span className="text-gray-700 font-medium">
              {product.rating.rating.toFixed(1)} out of 5
            </span>
            <span className="text-gray-500">•</span>
            <span className="text-gray-600">
              {product.rating.reviews} reviews
            </span>
          </div>
        </div>
        <ChevronDown 
          size={24} 
          className="text-gray-500 transition-transform"
        />
      </div>

      {/* Create Review Button */}
      <div className="mb-6">
        <button
          onClick={handleCreateReview}
          className="w-full py-3 px-4 bg-gray-900 text-white font-medium rounded-lg hover:bg-gray-800 transition-colors flex items-center justify-center gap-2"
        >
          <span className="text-lg">✍️</span>
          Write a Review
        </button>
      </div>

      {/* Recent Reviews */}
      <div className="space-y-4">
        {reviews.length > 0 ? (
          reviews.slice(0, 3).map((review, index) => (
            <AccordionReviewCell 
              key={`${review.reviewId}-${index}`}
              {...review}
              setProduct={setProduct}
            />
          ))
        ) : (
          <div className="text-center py-8 border border-gray-200 rounded-lg">
            <p className="text-gray-500 mb-2">No reviews yet</p>
            <p className="text-gray-400 text-sm">Share your thoughts with other customers</p>
          </div>
        )}

        {/* View All Reviews Button */}
        {reviews.length > 3 && (
          <div className="pt-4 border-t border-gray-200">
            <button
              onClick={() => setReviewsPopup(true)}
              className="w-full py-3 px-4 border border-gray-300 text-gray-700 font-medium rounded-lg hover:bg-gray-50 transition-colors flex items-center justify-center gap-2"
            >
              View All {product.rating.reviews} Reviews
              <ChevronDown size={18} />
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
export default ReviewsSection;