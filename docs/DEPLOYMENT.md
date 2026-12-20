# Deployment Guide

Deploy the backend API (`/server`) on **Render** and the React frontend (`/client`) on **Vercel**, backed by **MongoDB Atlas**.

---

## 1. Backend Deployment (Render)

1. Push the repository to GitHub (confirm `.env` and `node_modules` are excluded by `.gitignore`).
2. In Render, click **New → Web Service** and connect the repository.
3. Configure the service:
   - **Root Directory:** `server`
   - **Runtime:** `Node`
   - **Build Command:** `npm install`
   - **Start Command:** `npm start` *(runs `node src/server.js`)*
   - **Health Check Path:** `/api/health` *(returns `200 { "success": true, "data": { "status": "ok" } }`)*
4. Add these **Environment Variables** in Render (**names only — set real values in Render Dashboard**):
   - `NODE_ENV` *(set to `production`)*
   - `PORT` *(optional; Render injects it automatically)*
   - `MONGO_URI`
   - `JWT_SECRET`
   - `JWT_EXPIRES_IN`
   - `CLIENT_URL` *(set to your deployed Vercel frontend URL, e.g. `https://<app>.vercel.app`)*
   - `SEED_ADMIN_EMAIL` *(optional; used when running `npm run seed`)*
   - `SEED_ADMIN_PASSWORD` *(optional; used when running `npm run seed`)*
5. Deploy and verify `GET https://<your-render-url>/api/health` returns `{ "success": true, "data": { "status": "ok" } }`.
6. *(Optional)* Run `npm run seed` once via Render Shell to create initial demo data.

### MongoDB Atlas Checklist
- Create a dedicated database user with read/write access only to the app database.
- Ensure **Network Access** allows Render's outbound IPs (or `0.0.0.0/0` for assessment deployments).

---

## 2. Frontend Deployment (Vercel)

1. In Vercel, click **Add New → Project** and import the same GitHub repository.
2. Configure the project:
   - **Framework Preset:** `Vite`
   - **Root Directory:** `client`
   - **Build Command:** `npm run build`
   - **Output Directory:** `dist`
3. Add this **Environment Variable** in Vercel (**name only**):
   - `VITE_API_URL` *(set to `https://<your-render-url>/api`)*
4. SPA routing is already configured in `client/vercel.json` so refreshing deep links such as `/projects` or `/projects/:id` does not return `404`.
5. Deploy, copy the live Vercel URL, and update `CLIENT_URL` on Render to match (redeploy Render so CORS allows the live frontend origin).
