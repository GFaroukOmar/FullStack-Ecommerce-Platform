import React, { useState, useEffect } from 'react';
import {generateRandomId} from "../utils";
// import './DragAndDropFiles.css'; // Import the CSS file

interface ImageType {
    imageId:number,
    imageUrl: string;
    isMainImage: boolean;
    altText: string;
}

interface DragAndDropFilesProps {
    multiple?: boolean;
    displayMainImage?: boolean;
    onImagesChange?: (images: ImageType[]) => void;
    initialImages?: ImageType[];
    label?:string;
}

const DragAndDropFiles: React.FC<DragAndDropFilesProps> = ({
                                                               multiple = true,
                                                               displayMainImage = true,
                                                               onImagesChange,
                                                               initialImages = [],
                                                               label="Drag and drop images here or"
                                                           }) => {
    const [images, setImages] = useState<ImageType[]>(initialImages);
    const [selectedImageId, setSelectedImageId] = useState<number | null>(null);
    const [inputId] = useState(() => `file-input-${generateRandomId()}`);

    useEffect(() => {
        onImagesChange?.(images);
    }, [images]);

    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const newFiles = Array.from(e.target.files || []);
        const newImages:ImageType[] = newFiles.map((file) => ({
            imageId:generateRandomId(),
            imageUrl: URL.createObjectURL(file),
            isMainImage: false,
            altText: '',
        }));

        e.target.value = '';
        if(!multiple){
            setImages(() => {
                const updatedImages = [newImages[0]];
                if (!updatedImages.some((img) => img.isMainImage) && updatedImages.length > 0) {
                    updatedImages[0].isMainImage = true;
                }
                return updatedImages;
            });
        }
        if (multiple) {
            setImages((prevImages) => {
                const updatedImages = [...prevImages, ...newImages];
                if (!updatedImages.some((img) => img.isMainImage) && updatedImages.length > 0) {
                    updatedImages[0].isMainImage = true;
                }
                return updatedImages;
            });
        }
        // else {
        //     const updatedImages = newImages;
        //     if (updatedImages.length > 0) {
        //         updatedImages[0].isMainImage = true;
        //     }
        //     setImages(updatedImages);
        // }
    };

    const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
        e.preventDefault();
        const newFiles = Array.from(e.dataTransfer.files);
        const newImages:ImageType[] = newFiles.map((file) => ({
            imageId:generateRandomId(),
            imageUrl: URL.createObjectURL(file),
            isMainImage: false,
            altText: '',
        }));
        if(!multiple){
            setImages(() => {
                const updatedImages = [newImages[0]];
                if (!updatedImages.some((img) => img.isMainImage) && updatedImages.length > 0) {
                    updatedImages[0].isMainImage = true;
                }
                return updatedImages;
            });
        }
        else {
            setImages((prevImages) => {
                const updatedImages = [...prevImages, ...newImages];
                if (!updatedImages.some((img) => img.isMainImage) && updatedImages.length > 0) {
                    updatedImages[0].isMainImage = true;
                }
                return updatedImages;
            });
        }
    };

    const handleRemoveImage = (imageId: number) => {
        setImages((prevImages) => {
            const updatedImages = prevImages.filter((img) => img.imageId !== imageId);
            if (updatedImages.length > 0 && !updatedImages.some((img) => img.isMainImage)) {
                updatedImages[0].isMainImage = true;
            }
            return updatedImages;
        });
    };

    const handleSetMainImage = (imageId:number) => {
        setImages((prevImages) =>
            prevImages.map((img) => ({
                ...img,
                isMainImage: img.imageId === imageId,
            }))
        );
    };

    const selectedImage = images.find((img) => img.imageId === selectedImageId );

    return (
        <div className="drag-and-drop-files">
            <div
                className="drop-area d-flex flex-column align-items-center"
                onDragOver={(e) => e.preventDefault()}
                onDrop={handleDrop}
            >
                <p style={{ textAlign: "center" }}>{label}</p>
                <button onClick={() => document.getElementById(inputId)?.click()}>
                    Browse Files
                </button>
                <input
                    id={inputId}
                    type="file"
                    multiple={multiple}
                    onChange={handleFileChange}
                    style={{ display: 'none' }}
                />
            </div>

            <div className="thumbnails">
                {images.map((image, index) => (
                    <div key={index} className="thumbnail-container">
                        <div className="thumbnail">
                            <div className="image-overlay" onClick={() => setSelectedImageId(image.imageId)}>
                                <img
                                    src={image.imageUrl}
                                    alt={image.altText || `Image ${index + 1}`}
                                    className={image.isMainImage ? 'main' : ''}
                                />
                                <div className="overlay">
                                    <span className="overlay-text">Edit</span>
                                </div>
                            </div>
                            <span
                                className="remove-btn"
                                onClick={() => handleRemoveImage(image.imageId)}
                            >
                                X
                            </span>
                        </div>
                        {displayMainImage && image.isMainImage && <span>Main Image</span>}
                    </div>
                ))}
            </div>

            {selectedImage && (
                <div className="modal-overlay">
                    <div className="image-modal">
                        <div className="modal-content">
                            <span  className="close scale" onClick={() => setSelectedImageId(null)}>
                                &times;
                            </span>
                            <div className="modal-body">
                                {multiple &&
                                    <div className="form-group">
                                        <label>Main Image:</label>
                                        <div>
                                            <label>
                                                <input
                                                    type="radio"
                                                    name="isMainImage"
                                                    value="true"
                                                    checked={selectedImage.isMainImage}
                                                    onChange={(e) => {
                                                        if (e.target.checked) {
                                                            handleSetMainImage(selectedImage?.imageId);
                                                        }
                                                    }}
                                                />
                                                Yes
                                            </label>

                                        </div>
                                    </div>
                                }
                                <div className="form-group">
                                    <label>Alt Text:</label>
                                    <input
                                        type="text"
                                        value={selectedImage.altText}
                                        onChange={(e) =>
                                            setImages((prev) =>
                                                prev.map((img) =>
                                                    img.imageUrl === selectedImage.imageUrl
                                                        ? { ...img, altText: e.target.value }
                                                        : img
                                                )
                                            )
                                        }
                                    />
                                </div>
                                <button onClick={() => setSelectedImageId(null)}  >
                                    Done
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default DragAndDropFiles;