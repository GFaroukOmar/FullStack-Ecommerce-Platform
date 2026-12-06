import React, { useState, useCallback, useEffect } from 'react';
import { useDropzone } from 'react-dropzone';
import {
  uploadMedia,
  getAllMedia,
  updateAltText,
  deleteMedia,
  MediaListResponse
} from "../api";
import { backendApiUrl } from '../utils';

interface ExistingImage {
  id: number;
  url: string;
  alt: string;
  created_at?: string;
}

interface UploadedImage {
  file: File;
  alt: string;
  progress: number;
  preview: string;
  isUploading?: boolean;
}

const MediaManager: React.FC = () => {
  const [tab, setTab] = useState(0);
  const [selectedImage, setSelectedImage] = useState<ExistingImage | null>(null);
  const [altDraft, setAltDraft] = useState('');
  const [existingImages, setExistingImages] = useState<ExistingImage[]>([]);
  const [uploads, setUploads] = useState<UploadedImage[]>([]);
  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [savingAlt, setSavingAlt] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [sortBy, setSortBy] = useState<'newest' | 'oldest' | 'name'>('newest');

  const getSortedImages = useCallback(() => {
    const images = [...existingImages];
    
    switch (sortBy) {
      case 'newest':
        return images.sort((a, b) => {
          const dateA = a.created_at ? new Date(a.created_at).getTime() : 0;
          const dateB = b.created_at ? new Date(b.created_at).getTime() : 0;
          return dateB - dateA;
        });
        
      case 'oldest':
        return images.sort((a, b) => {
          const dateA = a.created_at ? new Date(a.created_at).getTime() : 0;
          const dateB = b.created_at ? new Date(b.created_at).getTime() : 0;
          return dateA - dateB;
        });
        
      case 'name':
        return images.sort((a, b) => {
          const nameA = (a.alt || 'Untitled').toLowerCase();
          const nameB = (b.alt || 'Untitled').toLowerCase();
          return nameA.localeCompare(nameB);
        });
        
      default:
        return images;
    }
  }, [existingImages, sortBy]);

  const handleTabChange = (_: React.SyntheticEvent, newValue: number) => {
    setTab(newValue);
    closePreview();
  };

  // Fetch existing media
  useEffect(() => {
    let mounted = true;
    setLoading(true);
    getAllMedia()
      .then((res: MediaListResponse[]) => {
        if (!mounted) return;
        const mapped = res.map(m => ({
          id: m.media_id,
          url: m.url,
          alt: (m as any).alt_text ?? '',
          created_at: (m as any).created_at
        }));
        setExistingImages(mapped);
      })
      .catch((err) => {
        console.error('failed to fetch media', err);
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });

    return () => { mounted = false; };
  }, []);

  // Dropzone handler
  const onDrop = useCallback((acceptedFiles: File[]) => {
    const newUploads = acceptedFiles.map((file) => ({
      file,
      alt: file.name.split('.')[0] || '', // Auto-fill alt with filename
      progress: 0,
      preview: URL.createObjectURL(file),
      isUploading: false
    }));
    setUploads(prev => [...prev, ...newUploads]);
  }, []);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({ 
    onDrop, 
    multiple: true,
    accept: {
      'image/*': ['.jpeg', '.jpg', '.png', '.gif', '.webp']
    }
  });

  // Modal handlers
  const openPreview = (img: ExistingImage) => {
    setSelectedImage(img);
    setAltDraft(img.alt);
  };

  const closePreview = () => {
    setSelectedImage(null);
    setAltDraft('');
  };

  const handleAltChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setAltDraft(e.target.value);
  };

  // Save alt text
  const saveAltChange = async () => {
    if (!selectedImage) return;
    setSavingAlt(true);
    try {
      await updateAltText(selectedImage.id, altDraft);
      setExistingImages(prev =>
        prev.map(img => img.id === selectedImage.id ? { ...img, alt: altDraft } : img)
      );
      closePreview();
    } catch (err) {
      console.error('failed saving alt', err);
      alert('Failed to save alt text');
    } finally {
      setSavingAlt(false);
    }
  };

  // Format date helper
  const formatDate = (dateString: string): string => {
    try {
      const date = new Date(dateString);
      if (isNaN(date.getTime())) {
        return 'Invalid date';
      }
      return date.toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric'
      });
    } catch (error) {
      return 'Invalid date';
    }
  };

  // Delete image
  const deleteImage = async () => {
    if (!selectedImage) return;
    if (!window.confirm('Are you sure you want to delete this image?')) return;
    
    const id = selectedImage.id;
    setDeleting(true);
    try {
      await deleteMedia(id);
      setExistingImages(prev => prev.filter(img => img.id !== id));
      closePreview();
    } catch (err) {
      console.error('failed deleting', err);
      alert('Failed to delete image');
    } finally {
      setDeleting(false);
    }
  };

  // Upload images
  const handleSaveUploads = async () => {
    if (uploads.length === 0) return;
    setUploading(true);

    const uploadsSnapshot = [...uploads];

    for (const up of uploadsSnapshot) {
      const previewKey = up.preview;
      try {
        setUploads(prev => prev.map(u => 
          u.preview === previewKey ? { ...u, isUploading: true } : u
        ));

        const result = await uploadMedia(up.file, up.alt);

        setExistingImages(prev => [
          ...prev,
          {
            id: result.media_id,
            url: result.url,
            alt: (result as any).alt_text ?? '',
            created_at: new Date().toISOString()
          }
        ]);

        setUploads(prev => {
          URL.revokeObjectURL(previewKey);
          return prev.filter(u => u.preview !== previewKey);
        });
      } catch (err) {
        console.error('upload failed for', up.file.name, err);
        setUploads(prev => prev.map(u => 
          u.preview === previewKey ? { ...u, isUploading: false } : u
        ));
        alert(`Upload failed: ${up.file.name}`);
      }
    }

    setUploading(false);
  };

  // Remove single upload
  const removeUpload = (previewKey: string) => {
    setUploads(prev => {
      const upload = prev.find(u => u.preview === previewKey);
      if (upload) URL.revokeObjectURL(upload.preview);
      return prev.filter(u => u.preview !== previewKey);
    });
  };

  // Cleanup
  useEffect(() => {
    return () => {
      uploads.forEach(u => URL.revokeObjectURL(u.preview));
    };
  }, [uploads]);

  const sortedImages = getSortedImages();

  return (
    <div className="max-w-7xl mx-auto p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Media Manager</h1>
          <p className="text-gray-600 mt-1">Manage your images and media files</p>
        </div>
        {loading && (
          <div className="flex items-center gap-2 text-sm text-gray-500">
            <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-blue-600"></div>
            Loading...
          </div>
        )}
      </div>

      {/* Tabs */}
      <div className="border-b border-gray-200">
        <nav className="-mb-px flex space-x-8">
          <button
            onClick={() => handleTabChange(null as any, 0)}
            className={`py-2 px-1 border-b-2 font-medium text-sm ${
              tab === 0
                ? 'border-blue-500 text-blue-600'
                : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
            }`}
          >
            Media Library ({existingImages.length})
          </button>
          <button
            onClick={() => handleTabChange(null as any, 1)}
            className={`py-2 px-1 border-b-2 font-medium text-sm ${
              tab === 1
                ? 'border-blue-500 text-blue-600'
                : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
            }`}
          >
            Upload Images {uploads.length > 0 && `(${uploads.length})`}
          </button>
        </nav>
      </div>

      {/* Media Library Tab */}
      {tab === 0 && (
        <div className="space-y-6">
          {/* Sort Controls */}
          {existingImages.length > 0 && (
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-4">
                <label className="text-sm font-medium text-gray-700">Sort by:</label>
                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value as any)}
                  className="border border-gray-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                >
                  <option value="newest">Newest First</option>
                  <option value="oldest">Oldest First</option>
                  <option value="name">Name</option>
                </select>
              </div>
              <div className="text-sm text-gray-500">
                {existingImages.length} image{existingImages.length !== 1 ? 's' : ''}
              </div>
            </div>
          )}

          {/* Images Grid */}
          {existingImages.length > 0 ? (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4">
              {sortedImages.map((image) => (
                <div
                  key={image.id}
                  className="bg-white rounded-lg border border-gray-200 shadow-sm overflow-hidden hover:shadow-md transition-shadow cursor-pointer"
                  onClick={() => openPreview(image)}
                >
                  <div className="aspect-square bg-gray-100">
                    <img
                      src={`${backendApiUrl}/${image.url}`}
                      alt={image.alt}
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="p-3">
                    <p className="text-sm font-medium text-gray-900 truncate">
                      {image.alt || 'Untitled'}
                    </p>
                    {image.created_at && (
                      <p className="text-xs text-gray-500 mt-1">
                        {formatDate(image.created_at)}
                      </p>
                    )}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-12 bg-gray-50 rounded-lg border-2 border-dashed border-gray-300">
              <div className="text-gray-400 text-6xl mb-4">🖼️</div>
              <h3 className="text-lg font-medium text-gray-900 mb-2">No media yet</h3>
              <p className="text-gray-500">Upload your first image to get started</p>
            </div>
          )}
        </div>
      )}

      {/* Upload Tab */}
      {tab === 1 && (
        <div className="space-y-6">
          {/* Dropzone */}
          <div
            {...getRootProps()}
            className={`border-2 border-dashed rounded-xl p-8 text-center transition-all cursor-pointer ${
              isDragActive
                ? 'border-blue-500 bg-blue-50'
                : 'border-gray-300 bg-gray-50 hover:border-gray-400 hover:bg-gray-100'
            }`}
          >
            <input {...getInputProps()} />
            <div className="text-gray-400 text-4xl mb-4">📁</div>
            <p className="text-lg font-medium text-gray-700 mb-2">
              {isDragActive ? 'Drop images here' : 'Drag & drop images here'}
            </p>
            <p className="text-gray-500 text-sm">
              or click to select files • Supports JPEG, PNG, GIF, WebP
            </p>
          </div>

          {/* Uploads Grid */}
          {uploads.length > 0 && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-lg font-medium text-gray-900">
                  Ready to Upload ({uploads.length})
                </h3>
                <button
                  onClick={handleSaveUploads}
                  disabled={uploading}
                  className="bg-blue-600 hover:bg-blue-700 disabled:bg-gray-400 text-white px-6 py-2 rounded-lg font-medium transition-colors flex items-center gap-2"
                >
                  {uploading ? (
                    <>
                      <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                      Uploading...
                    </>
                  ) : (
                    `Upload All`
                  )}
                </button>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4">
                {uploads.map((upload, index) => (
                  <div
                    key={upload.preview}
                    className="bg-white rounded-lg border border-gray-200 shadow-sm overflow-hidden"
                  >
                    <div className="aspect-square bg-gray-100 relative">
                      <img
                        src={upload.preview}
                        alt="Preview"
                        className="w-full h-full object-cover"
                      />
                      {upload.isUploading && (
                        <div className="absolute inset-0 bg-black bg-opacity-50 flex items-center justify-center">
                          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-white"></div>
                        </div>
                      )}
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          removeUpload(upload.preview);
                        }}
                        className="absolute top-2 right-2 bg-red-500 hover:bg-red-600 text-white rounded-full p-1 transition-colors"
                        disabled={upload.isUploading}
                      >
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                        </svg>
                      </button>
                    </div>
                    <div className="p-3">
                      <input
                        type="text"
                        placeholder="Alt text..."
                        value={upload.alt}
                        onChange={(e) =>
                          setUploads((prev) =>
                            prev.map((u, i) => i === index ? { ...u, alt: e.target.value } : u)
                          )
                        }
                        className="w-full px-2 py-1 text-sm border border-gray-300 rounded focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                        disabled={upload.isUploading}
                      />
                      <p className="text-xs text-gray-500 mt-1 truncate">
                        {upload.file.name}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Preview Modal */}
      {selectedImage && (
        <div
          className="fixed inset-0 bg-black bg-opacity-60 backdrop-blur-sm flex items-center justify-center z-50 p-4"
          onClick={closePreview}
        >
          <div
            className="bg-white rounded-xl shadow-2xl max-w-md w-full max-h-[90vh] overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Image */}
            <div className="bg-gray-100 p-6 flex items-center justify-center">
              <img
                src={`${backendApiUrl}/${selectedImage.url}`}
                alt={selectedImage.alt}
                className="max-w-full max-h-64 object-contain rounded-lg"
              />
            </div>

            {/* Content */}
            <div className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Alt Text
                </label>
                <input
                  type="text"
                  value={altDraft}
                  onChange={handleAltChange}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  placeholder="Describe this image..."
                />
                <p className="text-xs text-gray-500 mt-1">
                  Important for accessibility and SEO
                </p>
              </div>

              <div className="flex items-center justify-between pt-4 border-t border-gray-200">
                <button
                  onClick={deleteImage}
                  disabled={deleting}
                  className="bg-red-600 hover:bg-red-700 disabled:bg-red-400 text-white px-4 py-2 rounded-lg font-medium transition-colors flex items-center gap-2"
                >
                  {deleting ? (
                    <>
                      <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                      Deleting...
                    </>
                  ) : (
                    'Delete'
                  )}
                </button>

                <div className="flex gap-3">
                  <button
                    onClick={closePreview}
                    className="px-4 py-2 text-gray-700 hover:text-gray-900 font-medium transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={saveAltChange}
                    disabled={altDraft === selectedImage.alt || savingAlt}
                    className="bg-blue-600 hover:bg-blue-700 disabled:bg-gray-400 text-white px-6 py-2 rounded-lg font-medium transition-colors flex items-center gap-2"
                  >
                    {savingAlt ? (
                      <>
                        <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                        Saving...
                      </>
                    ) : (
                      'Save Changes'
                    )}
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default MediaManager;