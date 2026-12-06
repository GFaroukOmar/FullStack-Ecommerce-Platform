// src/components/ReviewDeleteModal.tsx
import React, { useState } from 'react';
import { 
  AlertTriangle, 
  X, 
  Star, 
  ThumbsUp, 
  ThumbsDown, 
  BarChart3,
  CheckCircle,
  Info,
  Trash2
} from 'lucide-react';
import { ReviewStats } from './Users';

interface ReviewDeleteModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => Promise<void>;
  review: {
    id: number;
    productName: string;
    rating: number;
    comment: string | null;
    createdAt: string;
  };
  stats: ReviewStats | null;
  isLoading: boolean;
  isStatsLoading: boolean;
}

const ReviewDeleteModal: React.FC<ReviewDeleteModalProps> = ({
  isOpen,
  onClose,
  onConfirm,
  review,
  stats,
  isLoading,
  isStatsLoading
}) => {
  const [deleteReason, setDeleteReason] = useState<string>('');
  const [notifyUser, setNotifyUser] = useState<boolean>(false);
  const [notificationMessage, setNotificationMessage] = useState<string>('');

  if (!isOpen) return null;

  const reasons = [
    'Inappropriate content',
    'Spam or fake review',
    'Contains personal information',
    'Violates community guidelines',
    'Irrelevant to product',
    'Other'
  ];

  const handleSubmit = async () => {
    await onConfirm();
  };

  const renderStars = (rating: number) => {
    return (
      <div className="flex">
        {[1, 2, 3, 4, 5].map((star) => (
          <Star
            key={star}
            className={`h-4 w-4 ${
              star <= rating ? 'text-yellow-400 fill-yellow-400' : 'text-gray-300'
            }`}
          />
        ))}
      </div>
    );
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto">
      <div className="flex min-h-screen items-center justify-center p-4">
        {/* Backdrop */}
        <div 
          className="fixed inset-0 bg-black bg-opacity-50 transition-opacity"
          onClick={onClose}
        />

        {/* Modal */}
        <div className="relative bg-white rounded-2xl shadow-xl w-full max-w-2xl">
          {/* Header */}
          <div className="flex items-center justify-between p-6 border-b border-gray-200">
            <div className="flex items-center">
              <AlertTriangle className="h-6 w-6 text-red-500 mr-3" />
              <h3 className="text-xl font-bold text-gray-900">Delete Review</h3>
            </div>
            <button
              onClick={onClose}
              className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
              type="button"
            >
              <X className="h-5 w-5 text-gray-500" />
            </button>
          </div>

          {/* Content */}
          <div className="p-6 space-y-6">
            {/* Review Preview */}
            <div className="bg-gray-50 rounded-lg p-4">
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center">
                  {renderStars(review.rating)}
                  <span className="ml-2 text-sm text-gray-500">
                    {new Date(review.createdAt).toLocaleDateString()}
                  </span>
                </div>
                <span className="text-sm font-medium text-gray-900">
                  {review.productName}
                </span>
              </div>
              {review.comment && (
                <p className="text-gray-700 mt-2 text-sm">{review.comment}</p>
              )}
            </div>

            {/* Statistics Section */}
            {stats && !isStatsLoading && (
              <div className="border border-gray-200 rounded-lg p-4">
                <h4 className="font-medium text-gray-900 mb-3 flex items-center">
                  <BarChart3 className="h-4 w-4 mr-2" />
                  Deletion Impact
                </h4>
                
                <div className="grid grid-cols-2 gap-4 mb-4">
                  <div className="text-center p-3 bg-blue-50 rounded-lg">
                    <div className="text-2xl font-bold text-blue-700">
                      {stats.statistics.helpful_votes}
                    </div>
                    <div className="text-sm text-blue-600 flex items-center justify-center">
                      <ThumbsUp className="h-3 w-3 mr-1" />
                      Helpful votes
                    </div>
                  </div>
                  
                  <div className="text-center p-3 bg-red-50 rounded-lg">
                    <div className="text-2xl font-bold text-red-700">
                      {stats.statistics.not_helpful_votes}
                    </div>
                    <div className="text-sm text-red-600 flex items-center justify-center">
                      <ThumbsDown className="h-3 w-3 mr-1" />
                      Not helpful votes
                    </div>
                  </div>
                </div>

                {stats.impact.will_affect_product_rating && (
                  <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-3">
                    <div className="flex items-start">
                      <Info className="h-4 w-4 text-yellow-600 mt-0.5 mr-2 flex-shrink-0" />
                      <div className="text-sm text-yellow-800">
                        <p className="font-medium">This will affect product rating</p>
                        <p className="mt-1">
                          Product rating will change from{' '}
                          <span className="font-bold">{stats.statistics.product_avg_rating}/5</span> to{' '}
                          <span className="font-bold">{stats.impact.new_avg_rating}/5</span>
                        </p>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Delete Reason */}
            <div>
              <label className="block text-sm font-medium text-gray-900 mb-3">
                Reason for deletion *
              </label>
              <div className="space-y-2">
                {reasons.map((reason) => (
                  <label key={reason} className="flex items-center">
                    <input
                      type="radio"
                      name="deleteReason"
                      value={reason}
                      checked={deleteReason === reason}
                      onChange={(e) => setDeleteReason(e.target.value)}
                      className="h-4 w-4 text-red-600 focus:ring-red-500"
                    />
                    <span className="ml-3 text-gray-700">{reason}</span>
                  </label>
                ))}
              </div>
            </div>

            {/* Notify User Option */}
            <div className="border-t border-gray-200 pt-4">
              <label className="flex items-center">
                <input
                  type="checkbox"
                  checked={notifyUser}
                  onChange={(e) => setNotifyUser(e.target.checked)}
                  className="h-4 w-4 text-blue-600 focus:ring-blue-500"
                />
                <span className="ml-3 font-medium text-gray-900">
                  Notify user about this deletion
                </span>
              </label>
              
              {notifyUser && (
                <div className="mt-3">
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Notification message
                  </label>
                  <textarea
                    value={notificationMessage}
                    onChange={(e) => setNotificationMessage(e.target.value)}
                    placeholder="Explain why this review was deleted..."
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    rows={3}
                  />
                  <p className="text-xs text-gray-500 mt-1">
                    This message will be sent to the user via email
                  </p>
                </div>
              )}
            </div>

            {/* Warning */}
            <div className="bg-red-50 border border-red-200 rounded-lg p-4">
              <div className="flex">
                <AlertTriangle className="h-5 w-5 text-red-400 flex-shrink-0" />
                <div className="ml-3">
                  <h4 className="text-sm font-medium text-red-800">Warning</h4>
                  <p className="text-sm text-red-700 mt-1">
                    This action cannot be undone. The review and all associated votes will be permanently deleted.
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Footer */}
          <div className="flex items-center justify-between p-6 border-t border-gray-200">
            <div className="text-sm text-gray-500">
              Review ID: #{review.id}
            </div>
            <div className="flex items-center space-x-3">
              <button
                onClick={onClose}
                disabled={isLoading}
                className="px-4 py-2.5 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50 disabled:opacity-50"
                type="button"
              >
                Cancel
              </button>
              <button
                onClick={handleSubmit}
                disabled={isLoading || !deleteReason}
                className="px-4 py-2.5 bg-red-600 text-white rounded-lg hover:bg-red-700 disabled:opacity-50 disabled:cursor-not-allowed flex items-center"
                type="button"
              >
                {isLoading ? (
                  <>
                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                    Deleting...
                  </>
                ) : (
                  <>
                    <Trash2 className="h-4 w-4 mr-2" />
                    Delete Review
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ReviewDeleteModal;