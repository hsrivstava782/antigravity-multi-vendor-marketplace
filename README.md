# Antigravity Multi-Vendor Marketplace Platform 🚀

Welcome to **Antigravity**, a high-performance, premium-designed Multi-Vendor Marketplace Platform. Unlike standard industry platforms that levy hefty commission fees (typically 30%), Antigravity is built around a merchant-first **5% platform commission structure**—giving **95% of gross revenue** back to the independent sellers.

---

## 🏗️ Technical Architecture

The workspace contains two core projects:
1. **`marketplace-backend`**: Node.js & Express.js REST API with Swagger documentation, real-time Socket.io support, and automated in-memory MongoDB failover.
2. **`marketplace-frontend`**: React, TypeScript, and Vite SPA styled with a modern glassmorphic theme using Tailwind CSS and using Redux Toolkit for state management.

---

## 🛠️ Key Features Implemented

### 1. Buyer Shopping Experience
* **Landing & Navigation**: Interactive hero sections, category selectors, and featured products.
* **Product Catalog**: Dynamic search, category sidebar filters, price-range sliders, and multi-parameter sorting.
* **Detailed Product Info**: Image carousels, comprehensive specifications, verified buyer reviews, and stock counters.
* **Cart & Checkout**: Real-time tax (GST) calculations, cart persistence, shipping address manager, and simulated payment gateways (Stripe/Razorpay).
* **Order Tracking**: Dynamic progress timeline for orders (Pending ➜ Confirmed ➜ Shipped ➜ Delivered) powered by Socket.io for live updates.

### 2. Merchant/Seller Center
* **Vendor Application**: Onboarding flow requiring business validation fields (Shop Description, PAN Card Number, GST Number, Bank Account Number).
* **Revenue Dashboard**: Premium visualizations using `Recharts` comparing actual earnings under the 5% platform fee structure against standard 30% alternatives.
* **Inventory Control**: Comprehensive product creation, editing, inventory monitoring, SKU generation, and catalog management.
* **Order Fulfillment**: Actionable dashboards to ship orders, assign courier tracking numbers, and complete deliveries.

### 3. Administrator Console
* **Onboarding Verification Queue**: Queue to review newly registered sellers, examine business details (PAN/GST/Bank Info), and Approve or Reject vendor status.
* **Platform Analytics**: Global GMV (Gross Merchandise Value), platform commission earnings (5% cut), seller counts, and active product metrics.
* **Governance Panel**: Tools to suspend/unsuspend users or sellers to keep the platform secure.

---

## ⚙️ System Pre-requisites & Setup

Ensure you have [Node.js (v18+)](https://nodejs.org/) installed.

### 1. Environment Setup

#### Backend (`marketplace-backend/.env`)
The backend is pre-configured with a `.env` file that uses mock credentials and fallback modes for testing:
```env
PORT=5000
MONGODB_URI=mongodb://localhost:27017/marketplace
JWT_SECRET=supersecretkey123456
REDIS_URL=redis://localhost:6379
NODE_ENV=development
```
*Note: If no active MongoDB server is running on `MONGODB_URI`, the server automatically spins up an in-memory database (`mongodb-memory-server`) to enable immediate local testing.*

#### Frontend (`marketplace-frontend/`)
The client dynamically connects to `http://localhost:5000/api` by default. Custom configurations can be set by creating a `.env` file in the frontend folder with `VITE_API_URL`.

---

## 🚀 Running the Project Locally

To run the application, launch both the backend and frontend servers in separate terminals.

### Step 1: Run the Backend API
1. Navigate to `/marketplace-backend`:
   ```powershell
   cd marketplace-backend
   ```
2. Install dependencies:
   ```powershell
   npm install
   ```
3. Start the dev server:
   ```powershell
   npm run dev
   ```
* The backend API will start at **`http://localhost:5000`**
* You can access the Swagger API documentation at **`http://localhost:5000/api-docs`**

### Step 2: Run the Frontend Client
1. Navigate to `/marketplace-frontend`:
   ```powershell
   cd ../marketplace-frontend
   ```
2. Install dependencies:
   ```powershell
   npm install
   ```
3. Start the Vite development app:
   ```powershell
   npm run dev
   ```
* The web app will launch locally at **`http://localhost:5173`**

---

## 🧪 Running End-to-End (E2E) Tests

A comprehensive E2E verification test suite is provided to validate database operations, pre-save hooks, vendor calculations, and payment mock integrations.

1. Navigate to `/marketplace-backend`.
2. Run the test script:
   ```powershell
   node scratch/verify_e2e.js
   ```

**What the test covers:**
* Registering a Buyer, Seller, and Admin.
* Admin approval of the Seller.
* Seller uploading a new product with base pricing, discount rates, and auto-generated SKUs.
* Buyer adding products to the cart and checking out.
* Stripe payment validation hook processing.
* Seller shifting status to "Shipped" and "Delivered".
* Asserting mathematical correctness of the 5% platform fee cut vs 30% cut.
* Submitting verified buyer product reviews.

---

## 🔒 Security & Validation Standards
* **Hashing**: Safe password storage using `bcryptjs`.
* **Sessions**: Stateless verification using JSON Web Tokens (JWT) attached to authorization headers.
* **Mongoose Hooks**: Fully synchronous and optimized middleware patterns avoiding `next()` callbacks in modern Mongoose syntax.
