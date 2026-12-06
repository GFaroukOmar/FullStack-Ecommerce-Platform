import uuid

from fastapi import UploadFile, HTTPException, status
import os
from pathlib import Path

ALLOWED_EXTENSIONS = {'jpeg', 'jpg', 'png', 'webp','avif'}
PRODUCT_IMAGES_UPLOAD_DIRECTORY = 'uploads/images/products'
if not os.path.exists(PRODUCT_IMAGES_UPLOAD_DIRECTORY):
    os.makedirs(PRODUCT_IMAGES_UPLOAD_DIRECTORY)


def invalid_image_format_exception():
    raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST,
                        detail={f"detail": f"invalid image format \n allowed formats : {ALLOWED_EXTENSIONS}"})


async def save_uploaded_file(file: UploadFile, save_path: str, create_directory_if_not_exists: bool = True):
    """
    Save the uploaded file to the specified path.

    :param file: The file to be saved (FastAPI's UploadFile type).
    :param save_path: The destination path (including filename) to save the file to.
    :param create_directory_if_not_exists: Flag to create the directory if it doesn't exist.
    """
    dir_path = os.path.dirname(save_path)

    # Check if directory exists, if not, create it
    if create_directory_if_not_exists:
        Path(dir_path).mkdir(parents=True, exist_ok=True)

    # Save the file to the specified path in binary write mode
    try:
        await file.seek(0)  # Reset file pointer to the beginning
        with open(save_path, "wb") as f:  # Open in binary write mode
            f.write(await file.read())  # Write the file content
        # await file.seek(0)  # Reset file pointer again after writing
        await file.seek(0)  # Reset file pointer to the beginning after writing
    except PermissionError as e:
        raise HTTPException(status_code=500, detail=f"Permission error: {e}")
    
    return save_path


def allowed_file(filename: str) -> bool:
    if '.' in filename and filename.rsplit('.', 1)[1].lower() in ALLOWED_EXTENSIONS:
        return True
    raise HTTPException(status_code=400, detail="Invalid image format")


def generate_unique_filename(filename: str) -> str:
    # Extract the file extension
    file_extension = filename.rsplit('.', 1)[1].lower()
    # Generate a unique filename using hash
    unique_filename = f"{uuid.uuid4()}.{file_extension}"
    return unique_filename


def get_product_directory(product_name, product_id):
    # split product name then format id-product-name
    product_name = product_name.replace(' ', '-')
    return os.path.join(PRODUCT_IMAGES_UPLOAD_DIRECTORY, f'{product_id}-{product_name}')


async def save_product_image(file: UploadFile, filename: str, product_name: str, product_id: int) -> str:
    # Ensure that the upload directory exists for the product
    product_directory = get_product_directory(product_name, product_id)
    if not os.path.exists(product_directory):
        os.makedirs(product_directory)

    # Generate a unique filename
    unique_filename = generate_unique_filename(filename)

    # Create the full path to save the image (file path, not directory)
    save_path = os.path.join(product_directory, unique_filename)
    # replace \ with / in save_path

    save_path = save_path.replace('\\', '/')

    # Save the file to the specified path in binary write mode
    save_path = await save_uploaded_file(file, save_path, True)

    return save_path

async def save_variation_image(file: UploadFile, product_name, product_id)->str:
    file_name = generate_unique_filename(file.filename)
    save_path = os.path.join(get_product_directory(product_name,product_id), "variations", file_name)
    save_path = save_path.replace("\\",'/')
    allowed_file(file_name)
    await save_uploaded_file(file, save_path, True)
    return save_path

from PIL import Image
import os
import io

async def save_media(file: UploadFile) -> str:
    """
    Save original media file to /uploads and a compressed thumbnail to /thumbnails.
    Return the original file path (relative).
    """
    if not allowed_file(file.filename):
        invalid_image_format_exception()

    # Generate unique filename
    unique_filename = generate_unique_filename(file.filename)

    # === Save Original ===
    uploads_dir = os.path.join("uploads")

    save_path = os.path.join(uploads_dir, unique_filename).replace("\\", "/")
    await save_uploaded_file(file, save_path)

    # === Save Thumbnail ===

    thumbnails_dir = os.path.join("thumbnails")
    os.makedirs(thumbnails_dir, exist_ok=True)

    thumbnail_path = os.path.join(thumbnails_dir, unique_filename).replace("\\", "/")
    print(f"Thumbnail will be saved at {thumbnail_path}")

    try:
        
        img = Image.open(file.file)
        img.thumbnail((400, 400))  # Resize to fit within 400x400
        img.save(thumbnail_path, format="JPEG", quality=40)
        print(f"Thumbnail saved at {thumbnail_path}")
    except Exception as e:
        print(f"Warning: Thumbnail creation failed — {e}")

    return save_path  

