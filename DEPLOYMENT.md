# Hosting Od Roots Live for Free (₹0/month)

This repository runs on **SQL Server LocalDB (`(localdb)\OdRootsDB`)** on your Windows laptop and **automatically switches to PostgreSQL** when `DATABASE_URL` is set in the cloud.

---

## Step 1: Create a Free Cloud Database (Neon)
1. Go to [neon.tech](https://neon.tech) and sign up with your personal email (`amitsahoopapun@gmail.com`).
2. Create a free project named `od-roots`.
3. Copy the **Connection String** (looks like `postgresql://neondb_owner:...@ep-...aws.neon.tech/neondb?sslmode=require`).
   *(On first boot, `server/db.js` automatically runs `database/schema.postgres.sql` and seeds all 12 products, 8 cities, and your admin account.)*

---

## Step 2: Push Code to Your Personal GitHub
1. Create a new **private or public** repository on your personal GitHub (`amitsahoopapun@gmail.com`), e.g. `od-roots-water`.
2. In `d:\AMIT\Business\Water`, run:
   ```powershell
   git remote add origin https://github.com/<your-personal-username>/od-roots-water.git
   git push -u origin main
   ```
   *(If Windows Credential Manager tries to use your office GitHub login, put your personal username in the URL: `https://<your-personal-username>@github.com/<your-personal-username>/od-roots-water.git` and authenticate with your personal GitHub account.)*

---

## Step 3: Deploy Free on Render
1. Go to [render.com](https://render.com) and sign in with your **personal GitHub** account.
2. Click **New +** → **Blueprint** (or **Web Service**) and select your `od-roots-water` repository.
   - `render.yaml` configures everything automatically (`npm install --include=dev && npm run build` and `npm start`).
3. Set these Environment Variables in Render:
   - `DATABASE_URL`: paste your Neon PostgreSQL connection string from Step 1
   - `ADMIN_EMAIL`: your admin email (e.g., `admin@odroots.in`)
   - `ADMIN_PASSWORD`: a strong admin password (do not use the local default)
   - `UPI_VPA`: your real business UPI ID (for the checkout QR code)
4. Click **Deploy**. After ~2 minutes, Render gives you a live public URL like `https://od-roots-water.onrender.com` that anyone in the world can open on phone or desktop!

---

## Optional: Connect Your Custom Domain (`odroots.in`)
- Buy `odroots.in` or `odroots.com` (~₹500–₹900/year from Cloudflare Registrar, Porkbun, or BigRock).
- In Render → **Settings → Custom Domains**, add `odroots.in` and follow the free SSL + DNS instructions.
