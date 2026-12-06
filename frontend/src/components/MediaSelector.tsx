import React, { useState ,useEffect,useMemo,useCallback} from 'react';
import { X, Image, Check, Star } from 'lucide-react';
import { backendApiUrl } from '../utils';


interface MediaItem {
  media_id: number;
  url: string;
  alt_text?: string;
}

interface MediaSelectorProps {
  singular?: boolean;
  selectedIds: number[];
  mainId?: number | null;
  onChangeSelected: (ids: number[]) => void;
  onChangeMain?: (id: number | null) => void;
  mediaList: MediaItem[];
  loading: boolean;
}

const MediaSelector: React.FC<MediaSelectorProps> = ({
  singular = false,
  selectedIds,
  mainId = null,
  onChangeSelected,
  onChangeMain,
  mediaList = [],
  loading
}) => {
  const [modalOpen, setModalOpen] = useState(false);
  const [localSelectedIds, setLocalSelectedIds] = useState<number[]>(selectedIds);

  // Sync local state with props
  useEffect(() => {
    setLocalSelectedIds(selectedIds);
  }, [selectedIds]);

  const selectedMedia = useMemo(() => 
    mediaList.filter((media) => localSelectedIds.includes(media.media_id)),
    [mediaList, localSelectedIds]
  );

  const toggleSelect = useCallback((id: number) => {
    if (singular) {
      setLocalSelectedIds(localSelectedIds.includes(id) ? [] : [id]);
    } else {
      setLocalSelectedIds(prev =>
        prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]
      );
    }
  }, [singular, localSelectedIds]);

  const handleConfirm = useCallback(() => {
    onChangeSelected(localSelectedIds);
    setModalOpen(false);
  }, [localSelectedIds, onChangeSelected]);

  const handleCancel = useCallback(() => {
    setLocalSelectedIds(selectedIds);
    setModalOpen(false);
  }, [selectedIds]);

  const handleSetMain = useCallback((id: number) => {
    if (onChangeMain) {
      onChangeMain(mainId === id ? null : id);
    }
  }, [mainId, onChangeMain]);

  const getImageUrl = (url: string) => {
    // Replace with your actual image URL logic
    return `${backendApiUrl}/thumbnails/${url.split("/").pop()}`;
  };

  return (
    <div className="w-full">
      {/* Selection Trigger */}
      <button
        onClick={() => setModalOpen(true)}
        className="w-full py-2 px-4 bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition-colors flex items-center justify-center gap-2"
      >
        <Image size={20} />
        Select Media ({selectedIds.length})
      </button>

      {/* Selected Media Preview */}
      <div className="mt-4 grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
        {selectedMedia.map((media) => (
          <div
            key={media.media_id}
            className="relative group cursor-pointer"
            onClick={() => !singular && handleSetMain(media.media_id)}
          >
            <img
              loading='lazy'
              src={getImageUrl(media.url)}
              alt={media.alt_text || 'Selected media'}
              className={`
                w-full h-24 object-cover rounded-lg border-2 transition-all
                ${singular
                  ? 'border-blue-500'
                  : media.media_id === mainId
                  ? 'border-blue-500 ring-2 ring-blue-200'
                  : 'border-gray-300'
                }
              `}
            />
            
            {/* Selection Indicator */}
            <div className="absolute top-2 left-2">
              <div className="bg-blue-500 rounded-full p-1">
                <Check size={12} className="text-white" />
              </div>
            </div>

            {/* Main Image Badge */}
            {!singular && media.media_id === mainId && (
              <div className="absolute top-2 right-2 bg-blue-500 text-white px-2 py-1 rounded-full text-xs font-medium flex items-center gap-1">
                <Star size={12} />
                Main
              </div>
            )}

            {/* Remove Button */}
            <button
              onClick={(e) => {
                e.stopPropagation();
                onChangeSelected(selectedIds.filter(id => id !== media.media_id));
              }}
              className="absolute -top-2 -right-2 bg-red-500 text-white rounded-full p-1"
            >
              <X size={16} />
            </button>
          </div>
        ))}
      </div>

      {/* Modal */}
      {modalOpen && (
        <div 
          className="fixed inset-0  bg-opacity-60 backdrop-blur-sm flex items-center justify-center z-50 p-4"
          onClick={handleCancel}
        >
          <div 
            className="bg-white rounded-xl shadow-2xl max-w-4xl w-full max-h-[90vh] overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div className="flex items-center justify-between p-6 border-b">
              <h2 className="text-xl font-semibold">
                Select {singular ? 'an Image' : 'Images'}
              </h2>
              <button
                onClick={handleCancel}
                className="text-gray-500 hover:text-gray-700 transition-colors"
              >
                <X size={24} />
              </button>
            </div>

            {/* Media Grid */}
            <div className="p-6 overflow-y-auto max-h-[60vh]">
              {loading ? (
                <div className="flex justify-center items-center py-12">
                  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-500"></div>
                </div>
              ) : mediaList.length === 0 ? (
                <div className="text-center py-12 text-gray-500">
                  <Image size={48} className="mx-auto mb-4 text-gray-400" />
                  <p>No media available</p>
                </div>
              ) : (
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4">
                  {mediaList.map((media) => (
                    <div
                      key={media.media_id}
                      onClick={() => toggleSelect(media.media_id)}
                      className={`
                        relative cursor-pointer group rounded-lg overflow-hidden border-2 transition-all
                        ${localSelectedIds.includes(media.media_id)
                          ? 'border-blue-500 ring-2 ring-blue-200'
                          : 'border-gray-200 hover:border-gray-400'
                        }
                      `}
                    >
                      <img
                        loading='lazy'
                        src={getImageUrl(media.url)}
                        alt={media.alt_text || 'Media item'}
                        className="w-full h-24 object-cover"
                      />
                      
                      {/* Selection Checkbox */}
                      <div className={`
                        absolute top-2 left-2 w-5 h-5 border-2 rounded transition-colors flex items-center justify-center
                        ${localSelectedIds.includes(media.media_id)
                          ? 'bg-blue-500 border-blue-500'
                          : 'bg-white border-gray-400'
                        }
                      `}>
                        {localSelectedIds.includes(media.media_id) && (
                          <Check size={12} className="text-white" />
                        )}
                      </div>

                      {/* Hover Overlay */}
                      <div className="absolute inset-0  bg-opacity-0 group-hover:bg-opacity-20 transition-all" />
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Footer */}
            <div className="flex justify-between items-center p-6 border-t bg-gray-50">
              <div className="text-sm text-gray-600">
                {localSelectedIds.length} {singular ? 'image' : 'images'} selected
              </div>
              <div className="flex gap-3">
                <button
                  onClick={handleCancel}
                  className="px-4 py-2 text-gray-600 hover:text-gray-800 transition-colors"
                >
                  Cancel
                </button>
                <button
                  onClick={handleConfirm}
                  disabled={localSelectedIds.length === 0}
                  className={`
                    px-6 py-2 rounded-lg font-medium transition-colors
                    ${localSelectedIds.length === 0
                      ? 'bg-gray-300 cursor-not-allowed'
                      : 'bg-blue-500 hover:bg-blue-600 text-white'
                    }
                  `}
                >
                  Confirm Selection
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default MediaSelector;
