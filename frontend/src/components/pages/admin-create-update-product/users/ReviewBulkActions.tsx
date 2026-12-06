// src/components/ReviewBulkActions.tsx
import React, { useState } from 'react';
import { Trash2, X, AlertTriangle, CheckCircle } from 'lucide-react';

interface ReviewBulkActionsProps {
  selectedCount: number;
  onBulkDelete: () => Promise<void>;
  onClearSelection: () => void;
  isDeleting: boolean;
}

const ReviewBulkActions: React.FC<ReviewBulkActionsProps> = ({
  selectedCount,
  onBulkDelete,
  onClearSelection,
  isDeleting
}) => {
  const [showConfirm, setShowConfirm] = useState<boolean>(false);

  if (selectedCount === 0) return null;

  return (
    <>
      <div className="fixed bottom-6 left-1/2 transform -translate-x-1/2 z-40">
        <div className="bg-white rounded-xl shadow-lg border border-gray-200 px-4 py-3">
          <div className="flex items-center space-x-4">
            <div className="flex items-center">
              <CheckCircle className="h-5 w-5 text-green-500 mr-2" />
              <span className="font-medium text-gray-900">
                {selectedCount} review{selectedCount !== 1 ? 's' : ''} selected
              </span>
            </div>
            
            <div className="flex items-center space-x-2">
              <button
                onClick={onClearSelection}
                className="px-3 py-1.5 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50 flex items-center"
                type="button"
              >
                <X className="h-4 w-4 mr-1" />
                Clear
              </button>
              
              <button
                onClick={() => setShowConfirm(true)}
                disabled={isDeleting}
                className="px-3 py-1.5 bg-red-50 text-red-600 rounded-lg hover:bg-red-100 disabled:opacity-50 flex items-center"
                type="button"
              >
                <Trash2 className="h-4 w-4 mr-1" />
                Delete Selected
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Bulk Delete Confirmation Modal */}
      {showConfirm && (
        <div className="fixed inset-0 z-50 overflow-y-auto">
          <div className="flex min-h-screen items-center justify-center p-4">
            <div 
              className="fixed inset-0 bg-black bg-opacity-50 transition-opacity"
              onClick={() => setShowConfirm(false)}
            />
            
            <div className="relative bg-white rounded-xl shadow-xl w-full max-w-md">
              <div className="p-6">
                <div className="flex items-center mb-4">
                  <AlertTriangle className="h-6 w-6 text-red-500 mr-3" />
                  <h3 className="text-lg font-bold text-gray-900">
                    Delete {selectedCount} Reviews
                  </h3>
                </div>
                
                <p className="text-gray-600 mb-6">
                  Are you sure you want to delete {selectedCount} selected review{selectedCount !== 1 ? 's' : ''}? 
                  This action cannot be undone.
                </p>
                
                <div className="flex justify-end space-x-3">
                  <button
                    onClick={() => setShowConfirm(false)}
                    className="px-4 py-2 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50"
                    type="button"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={async () => {
                      await onBulkDelete();
                      setShowConfirm(false);
                    }}
                    disabled={isDeleting}
                    className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 disabled:opacity-50 flex items-center"
                    type="button"
                  >
                    {isDeleting ? (
                      <>
                        <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                        Deleting...
                      </>
                    ) : (
                      <>
                        <Trash2 className="h-4 w-4 mr-2" />
                        Delete All
                      </>
                    )}
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

export default ReviewBulkActions;