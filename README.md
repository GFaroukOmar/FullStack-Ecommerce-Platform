# Full-Stack E-Commerce Platform

# 🌐 [VISIT THE PROJECT PORTFOLIO WEBSITE]([http://localhost](https://umargdm.netlify.app/ecommerce))

**Explore the complete project presentation, architecture diagrams, database design, development process, and application demonstration.**

## 🚀 See Live Demo

**[▶ VIEW LIVE DEMO]([http://localhost](https://flexwearecomdemo.netlify.app))**

Explore the application in action and discover its storefront, product management, checkout process, and administrative dashboard.

---

## Overview

A complete, self-hosted e-commerce platform featuring a customer-facing storefront and an administrative back-office.

Built as an independent alternative to platforms such as Shopify and WooCommerce, with custom product management, variations, inventory, payment processing, shipping integrations, and business analytics.

I independently handled the complete software development lifecycle, from requirements analysis and system design to implementation, deployment, and ongoing maintenance.

The platform has been sold in several copies and continues to be maintained and updated.

## Application Screenshots

### Customer Storefront

![Storefront](screenshots/storefront.png)

### Product Details & Variations

![Product Variations](screenshots/product-variations.png)

### Admin Dashboard & Analytics

![Admin Dashboard](screenshots/admin-dashboard.png)

### Product & Inventory Management

![Product Management](screenshots/product-management.png)

### Checkout & Shipping

![Checkout](screenshots/checkout.png)

## Technology Stack

- **Backend:** Python, FastAPI
- **Frontend:** React
- **ORM:** SQLAlchemy
- **Validation:** Pydantic
- **Authentication:** JWT
- **Payments:** Stripe, PayPal
- **Shipping:** FedEx API
- **API Documentation:** OpenAPI 3.1
- **Database:** Relational database

## Architecture & Engineering

### Layered Architecture

- FastAPI backend with a versioned REST API under `/api/v1`.
- React storefront and administrative application.
- Routers, Pydantic schemas, and SQLAlchemy models separated by responsibility.
- FastAPI serves the React production build and API from one server.
- OpenAPI 3.1 documentation for API endpoints and schemas.

### Database Design

- Relational modelling for products, attributes, variations, media, orders, customers, and reviews.
- Product variations with independent stock quantities.
- Shared media library allowing images to be reused across products and categories.
- Indexed lookups, full-text search, pagination, and advanced dashboard queries.
- Price snapshots preserving historical order information.
- Database relationships designed around composition and aggregation.

### Payment Processing

- Stripe and PayPal integration.
- Payment intents and order capture.
- Signed webhook verification.
- Order payment status updated based on gateway confirmation.
- Cash-on-delivery support.
- Payment methods configurable from the admin panel.

### Shipping Integration

- FedEx API integration for live shipping rates.
- OAuth token and shipping-rate caching with expiration.
- Shipping methods and pricing rules by country and state.
- Shipment creation, labels, and tracking information.

### Security

- JWT-based authentication.
- Email verification using expiring one-time codes.
- Password hashing.
- Pydantic request validation.
- Payment gateway secrets kept on the server.
- Signed webhook verification.

## Main Features

### Storefront

- Product browsing, categories, search, and filters.
- Product variations by attributes such as colour and size.
- Variation-specific images and stock.
- Product reviews and helpful votes.
- Wishlist and customer accounts.
- Guest checkout.

### Product & Media Management

- Product and category management.
- Attribute and variation management.
- Shared media library.
- Image thumbnails and alternative text.
- Rich product descriptions and coloured badges.
- Stock limits per product and variation.

### Orders & Payments

- Shopping cart and checkout.
- Stripe and PayPal payments.
- Cash on delivery.
- Order lifecycle management.
- Payment status tracking.
- Historical price snapshots.

### Shipping & Fulfilment

- Country and state-based shipping rules.
- Live FedEx rates.
- Shipment creation.
- Shipping labels and tracking numbers.

### Administration & Analytics

- Sales over time.
- Top-selling products.
- Recent orders.
- Customer statistics.
- Product, order, review, and user management.

## Design Patterns

- **Composite:** Used for hierarchical structures such as nested product categories.
- **Bridge:** Separates abstractions from their implementations.
- **Layered Architecture:** Separates request handling, validation, and data persistence.

## Development Lifecycle

I followed the Waterfall (Cascade) software development lifecycle:

1. **Requirements Analysis** — Identifying merchant needs, product variation requirements, shipping rules, and payment workflows.
2. **System Design** — Designing database relationships, API structure, payment flows, shipping integrations, and security.
3. **Implementation** — Developing the FastAPI backend, React storefront and admin panel, and external integrations.
4. **Testing** — Testing checkout, payment webhooks, stock limits, carrier rates, and order lifecycles.
5. **Deployment** — Deploying the API and React application together on one server.
6. **Maintenance** — Fixes, updates, and database migrations driven by customer feedback.

## My Responsibilities

I was the sole engineer and handled the complete project:

- Requirements analysis and technical planning.
- Database and system architecture.
- Backend API development.
- React storefront and admin development.
- Stripe, PayPal, and FedEx integrations.
- Authentication and security.
- Testing and deployment.
- Customer feedback, maintenance, and updates.

## Commercial Product & Maintenance

The platform has been sold in several copies and is maintained independently.

Ongoing work includes:

- Bug fixes and improvements.
- Customer feedback and feature updates.
- Database migrations designed to preserve existing store data.
- Maintenance of payment and shipping integrations.

## Proprietary Software

This repository serves as a public project overview and portfolio reference.

The commercial application's source code, production configuration, customer information, database credentials, and payment secrets are not included in this repository.

For the complete technical presentation, architecture diagrams, and project details, visit the **[Project Portfolio Website](http://localhost)**.
