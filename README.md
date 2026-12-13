# Kibanda Liquor Store

Vite, React, and TypeScript storefront with an Express API, Neon PostgreSQL, Render hosting, M-PESA checkout through PayHero, and card checkout through Paystack.

## Local development

1. Install dependencies with `npm ci`.
2. Copy `.env.example` to `.env` and fill in `DATABASE_URL`, `ADMIN_EMAIL`, `ADMIN_PASSWORD`, and `SESSION_SECRET`.
3. Set up the database with `npm run db:setup`.
4. Start the API with `npm run dev:api` and the storefront with `npm run dev` in separate terminals.

The development server proxies `/api` requests to the API at port 3000. Admin credentials are configured in environment variables; there is no public account signup.

## Deploy to Render with Neon

The Render web service serves the storefront and API. Neon stores products, orders, order items, and payments. At startup, the service applies `server/schema.sql` and loads `server/inventory.json` if the products table is empty.

1. Create a Neon PostgreSQL database and copy its **pooled** connection string.
2. Create a Render service from this repository using the included `render.yaml` blueprint.
3. Set `DATABASE_URL`, `ADMIN_EMAIL`, and a strong `ADMIN_PASSWORD` (12 or more characters) in Render. Render generates `SESSION_SECRET`.
4. Add `PAYHERO_AUTH_TOKEN` for M-PESA and `PAYSTACK_SECRET_KEY` for card payments. Use Paystack's test key while testing, then switch to its live key when ready to accept real payments.
5. Deploy. Render runs the database setup before starting the API.

The app uses Render's `RENDER_EXTERNAL_URL` for payment return and callback URLs. Set a `PUBLIC_URL` environment variable if you want to use a custom domain.

## Data migration

This setup starts with a fresh Neon database and a new Render admin login. Supabase order history and authentication accounts are not copied. The product catalog stays in the repository and seeds Neon automatically.
