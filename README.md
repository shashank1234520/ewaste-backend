# ♻️ E-Waste Management Platform

A modern full-stack web application for managing electronic waste collection, tracking, and rewards.

## 🚀 Features

- **User Authentication** – Secure login/register with JWT tokens
- **E-Waste Reporting** – Submit e-waste pickup requests with device details
- **Pickup Tracking** – Real-time status tracking of scheduled pickups
- **Rewards System** – Earn and redeem points for responsible e-waste disposal
- **Admin Dashboard** – Manage users, pickups, and reward catalog
- **Responsive Desktop UI** – Wide-screen optimized modern interface

## 🛠️ Tech Stack

- **Backend**: Python + FastAPI + SQLite
- **Frontend**: HTML5 + CSS3 + Vanilla JavaScript
- **Auth**: JWT (python-jose) + bcrypt password hashing
- **Server**: Uvicorn ASGI

## ⚙️ Setup & Run

```bash
# 1. Create virtual environment
python -m venv .venv
.venv\Scripts\activate   # Windows

# 2. Install dependencies
pip install -r requirements.txt

# 3. Initialize & seed database
python seed.py

# 4. Start server
uvicorn main:app --reload --host 0.0.0.0 --port 8000
```

Then open **http://localhost:8000** in your browser.

## 📁 Project Structure

```
ewaste-backend/
├── main.py          # FastAPI app + API routes
├── database.py      # SQLite schema & queries
├── auth.py          # JWT & password auth utilities
├── seed.py          # Database seeder
├── requirements.txt # Python dependencies
└── static/
    ├── index.html   # Main dashboard
    ├── login.html   # Login / Register page
    ├── script.js    # Frontend logic
    └── styles.css   # Styles
```

## 🔐 Demo Credentials

After running `seed.py`:
- **Admin**: `admin@ewaste.com` / `admin123`
- **User**: `user@test.com` / `user123`
