# RaselShop — E-Commerce Web Application

A single-seller e-commerce web app: the owner sells all products himself.
Built with **React** (frontend), **FastAPI** (backend) and **PostgreSQL** (database).

- Language: **English by default**, with a বাংলা toggle in the header. Every product has both an English and a Bangla name/description.
- Payments: Cash on Delivery, bKash and Nagad (manual number).
- Admin panel: add / edit / delete products, see orders, change order status.

## Project structure

```
ecommerce-app/
├── frontend/     React + Vite app  (shop, cart, checkout, admin pages)
├── backend/      FastAPI app       (products API, orders API, admin login)
└── docker-compose.yml   PostgreSQL + backend + frontend, all in one command
```

## Run it — Option 1: Docker (easiest)

You only need Docker installed.

```bash
docker compose up --build
```

- Shop: http://localhost:5173
- API docs: http://localhost:8000/docs
- Admin: http://localhost:5173/admin — sign in with the admin email and password you set in your `.env` file, then enter the verification code sent to that email

## Run it — Option 2: Step by step (no Docker)

### 1. Database (PostgreSQL)

Install PostgreSQL, then create the database:

```sql
CREATE USER ecommerce WITH PASSWORD 'ecommerce123';
CREATE DATABASE ecommerce_db OWNER ecommerce;
```

Or run only the database in Docker: `docker compose up db`

### 2. Backend

```bash
cd backend
copy .env.example .env        # Windows — on Mac/Linux: cp .env.example .env
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
```

The API starts at http://localhost:8000 — open `/docs` to test every endpoint.
On first run, 10 sample electronics products are added automatically. Delete or edit them from the Admin panel.

### 3. Frontend

```bash
cd frontend
copy .env.example .env        # Windows — on Mac/Linux: cp .env.example .env
npm install
npm run dev
```

The shop opens at http://localhost:5173

## Before real use — change these

| What | Where |
|---|---|
| Admin email | `backend/.env` → `ADMIN_EMAIL`
| Admin password | `backend/.env` → `ADMIN_PASSWORD` |
| Admin secret token | `backend/.env` → `ADMIN_TOKEN` |
| bKash / Rocket / Nagad receiving numbers (demo numbers are in the file) | `frontend/src/i18n.js` → `payToNumber` |
| Shop name | `frontend/src/i18n.js` → `shopName` |
| Sample products | Admin panel → delete them, add your real products |


## Accounts & security

**Customers** register with their **full name, email, phone number and a password**
(passwords are stored hashed, never in plain text). They can also use
**Continue with Google**:

1. Go to [Google Cloud Console](https://console.cloud.google.com) → create a project (free)
2. APIs & Services → Credentials → Create Credentials → **OAuth client ID** → Web application
3. Add `http://localhost:5173` under "Authorized JavaScript origins"
4. Put the Client ID in **both**: `frontend/.env` as `VITE_GOOGLE_CLIENT_ID` and `backend/.env` as `GOOGLE_CLIENT_ID`

**Admin login is two-step (extra security):** email + password first, then a
**6-digit code sent to the admin email** — the login completes only with that code.
The code expires in 10 minutes and allows 5 tries. To receive real emails, set the
SMTP values in `backend/.env`. With Gmail: turn on 2-Step Verification, create an
**App Password** (Google Account → Security → App passwords), then use
`SMTP_HOST=smtp.gmail.com`, `SMTP_USER=your@gmail.com`, `SMTP_PASS=<app password>`.
Until SMTP is set, the code is shown in the API response so local testing still works.

## Push to GitHub

```bash
git init
git add .
git commit -m "E-commerce app: React + FastAPI + PostgreSQL"
git branch -M main
git remote add origin https://github.com/MdAminourIslam/ecommerce-app.git
git push -u origin main
```

(Create the empty repo `ecommerce-app` on github.com/new first.)

## Deploy (free)

- **Backend + database:** Render — create a PostgreSQL instance and a Web Service from the `backend/` folder (start command: `uvicorn app.main:app --host 0.0.0.0 --port $PORT`), then set `DATABASE_URL`, `ADMIN_PASSWORD`, `ADMIN_TOKEN` and `CORS_ORIGINS` (your frontend URL) in Environment.
- **Frontend:** Render Static Site or Vercel from the `frontend/` folder (build: `npm run build`, publish: `dist`), and set `VITE_API_URL` to your backend URL.

## API summary

| Method | Endpoint | Who |
|---|---|---|
| GET | `/api/products?search=&category=` | Everyone |
| GET | `/api/products/{id}` | Everyone |
| GET | `/api/products/suggestion?search=` | Everyone ("Did you mean...?") |
| POST | `/api/orders` | Everyone (checkout) |
| POST | `/api/auth/register` · `/api/auth/login` | Customers |
| POST | `/api/auth/google` | Customers (Google) |
| POST | `/api/admin/login` → `/api/admin/verify` | Admin (email + code) |
| POST / PUT / DELETE | `/api/products...` | Admin only |
| GET | `/api/orders` | Admin only |
| PUT | `/api/orders/{id}/status` | Admin only |

## Design note

The interface follows a quiet, product-first design direction: neutral surfaces,
one accent color, consistent 4px spacing and line icons instead of emoji labels.
Method adapted from the [unslop](https://github.com/heydamir/unslop) skill
by Damir Sokolovsky (CC BY 4.0).
