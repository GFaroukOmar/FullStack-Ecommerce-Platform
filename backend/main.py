from fastapi import FastAPI, status,Form,UploadFile,Depends,HTTPException,UploadFile, File,Request,Response
from fastapi.staticfiles import StaticFiles
import database
import os
from fastapi.responses import JSONResponse
from database import get_db
from sqlalchemy.orm import Session
from typing import List,Optional
from starlette.middleware.base import BaseHTTPMiddleware
from models import Region, Country ,State
from fastapi.exceptions import RequestValidationError
from starlette.middleware.cors import CORSMiddleware
from database import DatabaseConnectionError
from routes.products import router as products_router
from routes.shipping import router as shipping_router
from routes.shipping import router as shipping_router
from routes.geograpic import router as geo_router
from routes.media import router as media_router 
from routes.category import router as categories_router
from routes.public import router as public_router
from routes.payment import router as payment_router
from routes.orders import router as admin_orders_router
from routes.users import router as user_router
from routes.auth import router as auth_router
from routes.reviews import router as reviews_router
from routes.fedex import router as fedex_router
from routes.dashboard import router as admin_dashboard_router
from routes.admin_users import router as admin_users_router 
from test import initialize_payment_methods_status,insert_media,insert_products,insert_world_data,initialize_fedex,initialize_paypal,initialize_stripe
import json
from fastapi.responses import FileResponse
from pathlib import Path

import logging
from pydantic import BaseModel
from typing import Annotated
import uvicorn


app = FastAPI()

# =============== API ROUTERS ===============
# Include all your API routers first
app.include_router(admin_users_router, prefix="/api/v1")
app.include_router(admin_dashboard_router, prefix="/api/v1")
app.include_router(fedex_router, tags=["fedex"], prefix="/api/v1")
app.include_router(reviews_router, tags=["reviews"], prefix="/api/v1")
app.include_router(auth_router, tags=["authentication"], prefix="/api/v1")
app.include_router(user_router, tags=["users"], prefix="/api/v1")
app.include_router(admin_orders_router, prefix="/api/v1")
app.include_router(payment_router, prefix="/api/v1")
app.include_router(public_router, tags=["public"], prefix="/api/v1")
app.include_router(media_router, tags=["media"], prefix="/api/v1")
app.include_router(products_router, prefix="/api/v1")
app.include_router(shipping_router, tags=["shipping"], prefix="/api/v1")
app.include_router(geo_router, tags=["geo"], prefix="/api/v1")
app.include_router(categories_router, tags=["categories"], prefix="/api/v1")

# =============== CREATE DIRECTORIES ===============
os.makedirs("thumbnails", exist_ok=True)
os.makedirs("uploads", exist_ok=True)

# =============== MOUNT STATIC FILES ===============
# Mount static files for uploads
app.mount("/api/v1/uploads", StaticFiles(directory="uploads"), name="uploads")
app.mount("/api/v1/thumbnails", StaticFiles(directory="thumbnails"), name="thumbnails")

# =============== CORS MIDDLEWARE ===============
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# =============== REACT BUILD PATH ===============
# build_path = Path(__file__).parent / "build"
build_path = Path(__file__).parent / "buildxxx"

# =============== REACT SPA MIDDLEWARE ===============
class ReactSpaMiddleware(BaseHTTPMiddleware):
    async def dispatch(self, request: Request, call_next):
        # Let FastAPI handle API routes and mounted static files
        if request.url.path.startswith("/api/v1") or request.url.path.startswith("/static"):
            return await call_next(request)
        
        # For all other routes, serve React app
        # Check if the requested file exists in build directory
        if request.url.path != "/":
            file_path = build_path / request.url.path.lstrip("/")
            if file_path.exists() and file_path.is_file():
                return FileResponse(file_path)
        
        # Serve index.html for all other routes (React Router will handle it)
        if build_path.exists():
            return FileResponse(build_path / "index.html")
        
        # If build directory doesn't exist
        return Response(
            content="React app not built. Please run 'npm run build' first.",
            status_code=404,
            media_type="text/plain"
        )

# =============== ADD REACT MIDDLEWARE ===============
# app.add_middleware(ReactSpaMiddleware)

# =============== MOUNT REACT STATIC FILES ===============
# Only mount if build directory exists
if build_path.exists():
    # Check if static directory exists before mounting
    static_path = build_path / "static"
    if static_path.exists():
        app.mount("/static", StaticFiles(directory=static_path), name="react_static")
    
    # Also mount assets if they exist
    assets_path = build_path / "assets"
    if assets_path.exists():
        app.mount("/assets", StaticFiles(directory=assets_path), name="react_assets")

# =============== SERVE FAVICON ===============
@app.get("/favicon.ico")
async def favicon():
    favicon_path = build_path / "favicon.ico"
    if favicon_path.exists():
        return FileResponse(favicon_path)
    return Response(status_code=404)

# =============== HEALTH CHECK ===============
@app.get("/api/v1/health")
async def health_check():
    return {
        "status": "healthy",
        "react_built": build_path.exists(),
        "api": "running"
    }

# =============== ERROR HANDLERS ===============
# Define DatabaseConnectionError if not already defined
class DatabaseConnectionError(Exception):
    def __init__(self, detail: str = "Database connection error"):
        self.detail = detail
        super().__init__(self.detail)

@app.exception_handler(DatabaseConnectionError)
async def database_connection_error_handler(_request, exc: DatabaseConnectionError):
    logging.error(f"Database connection error: {exc.detail}")
    return JSONResponse(
        status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
        content={"message": exc.detail}
    )

# Optional: Add a 404 handler for API routes
@app.exception_handler(404)
async def not_found_handler(request: Request, exc):
    # If it's an API route, return JSON
    if request.url.path.startswith("/api/"):
        return JSONResponse(
            status_code=404,
            content={"message": f"API endpoint {request.url.path} not found"}
        )
    # Otherwise, let the React middleware handle it
    raise exc

# =============== ROOT ENDPOINT (Fallback) ===============
@app.get("/")
async def root():
    if build_path.exists():
        return FileResponse(build_path / "index.html")
    return {
        "message": "FastAPI is running",
        "note": "React app not found. Build the React app and restart the server."
    }
if __name__ == "__main__":
    # os.makedirs("thumbnails", exist_ok=True)
    # os.makedirs("uploads", exist_ok=True)
    # print("creating db")
    # database.create_db()
    # insert_world_data(database.SessionLocal())
    # insert_media(database.SessionLocal())
    # insert_products(database.SessionLocal())
    # print("initializing shipping carriers")
    # initialize_fedex(database.SessionLocal())
    # print("initializing payment methods")
    # initialize_paypal(database.SessionLocal())
    # initialize_payment_methods_status(database.SessionLocal())

    # initialize_stripe(database.SessionLocal())
    # print("db created successfully")
    uvicorn.run(
        "main:app",
        # host="127.0.0.1",
        port=8000,
        reload=True
    )
