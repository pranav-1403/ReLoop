# ReLoop — Smart Second-Hand Marketplace

A full-stack MERN marketplace starter with separate Buyer, Seller and Admin experiences, buying-only checkout (no barter/exchange), shipping workflow, smart listing assistance, price guidance, recommendations, search, notifications, reviews, reports, and persistent dark/light themes.

## Stack
- React + Vite + React Router
- Node.js + Express
- MongoDB + Mongoose
- JWT + bcrypt
- Recharts + Lucide React
- Optional Cloudinary and AI API integrations; demo fallbacks are included.

## Requirements
- Node.js 18+
- MongoDB local instance or MongoDB Atlas connection string

## Setup
1. Copy `backend/.env.example` to `backend/.env` and set `MONGO_URI` and `JWT_SECRET`.
2. Optionally set `AI_API_KEY`, `AI_API_URL`, `CLOUDINARY_*`.
3. From the project root run:
   ```bash
   npm run install:all
   npm run seed
   npm run dev
   ```
4. Frontend: http://localhost:5173
5. API health: http://localhost:5000/api/health

## Demo accounts
After seeding:
- Admin: `admin@reloop.demo` / `Admin123!`
- Seller: `seller@reloop.demo` / `Seller123!`
- Buyer: `buyer@reloop.demo` / `Buyer123!`

Change these credentials before any public deployment. Seeded accounts are for local demonstration only.

## Environment
See `backend/.env.example` and `frontend/.env.example`.

## Implemented demo behavior
- Authentication and server-side role checks.
- Product CRUD for sellers, browse/search/filter for buyers.
- Cart, demo checkout, orders and shipment status workflow.
- Seller offers and buyer offer submission.
- Reviews restricted to completed purchases.
- Reports and admin moderation.
- Admin user/category/overview controls.
- AI listing helper and price recommendation with deterministic fallback.
- Recommendations based on category/popularity.
- Persistent light/dark theme.
- Notifications and in-app messaging endpoints.

## Integrations
- Payment: demo mode records a simulated payment. It does not charge real money. Configure a payment gateway before production.
- Shipping: tracking is simulated unless a courier provider is integrated.
- AI: if no AI API is configured, the listing helper uses a local template fallback.
- Images: product image URLs work in demo; configure Cloudinary for production uploads.

## Production checklist
Use HTTPS, strong JWT secrets, restrict CORS, configure real payment and shipping providers, configure email delivery for password resets, add monitoring/backups, review marketplace prohibited-item policies, and perform security testing before launch.
