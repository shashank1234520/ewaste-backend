import os
from datetime import datetime
from typing import Optional
from fastapi import FastAPI, Depends, HTTPException, status, Header
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, EmailStr

from database import get_db_connection
from auth import get_password_hash, verify_password, create_access_token, decode_access_token

app = FastAPI(
    title="Eco Guard API",
    description="Backend services for E-Waste Tracking and Pollution Management",
    version="1.0.0"
)

# CORS config
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Schemas
class SignupRequest(BaseModel):
    email: EmailStr
    full_name: str
    password: str

class LoginRequest(BaseModel):
    email: EmailStr
    password: str

class AuthResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    email: str
    full_name: str
    green_points: int

class ReportCreate(BaseModel):
    category: str  # air, water, garbage, noise, e-waste
    title: str
    description: str
    latitude: Optional[float] = None
    longitude: Optional[float] = None
    address: str
    severity: Optional[str] = "medium"

class PickupCreate(BaseModel):
    item_type: str
    weight_estimate: float
    address: str
    preferred_date: str

class RedeemRequest(BaseModel):
    reward_id: int

# Helpers
def get_current_user(authorization: Optional[str] = Header(None)):
    if not authorization or not authorization.startswith("Bearer "):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Missing or invalid authentication token"
        )
    token = authorization.split(" ")[1]
    payload = decode_access_token(token)
    if not payload or "email" not in payload:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Token is invalid or expired"
        )
    
    conn = get_db_connection()
    cursor = conn.cursor()
    cursor.execute("SELECT id, email, full_name, green_points FROM users WHERE email = ?", (payload["email"],))
    user = cursor.fetchone()
    conn.close()
    
    if not user:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="User not found"
        )
    return dict(user)

# Endpoints

@app.post("/api/auth/signup", response_model=AuthResponse)
def signup(req: SignupRequest):
    conn = get_db_connection()
    cursor = conn.cursor()
    
    # Check if user already exists
    cursor.execute("SELECT id FROM users WHERE email = ?", (req.email,))
    if cursor.fetchone():
        conn.close()
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Email is already registered"
        )
        
    hashed_pwd = get_password_hash(req.password)
    
    try:
        cursor.execute("""
        INSERT INTO users (email, full_name, hashed_password, green_points)
        VALUES (?, ?, ?, 250)
        """, (req.email, req.full_name, hashed_pwd))
        conn.commit()
        
        user_id = cursor.lastrowid
        token = create_access_token({"email": req.email, "id": user_id})
        
        conn.close()
        return AuthResponse(
            access_token=token,
            email=req.email,
            full_name=req.full_name,
            green_points=250
        )
    except Exception as e:
        conn.close()
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to register user: {e}"
        )

@app.post("/api/auth/login", response_model=AuthResponse)
def login(req: LoginRequest):
    conn = get_db_connection()
    cursor = conn.cursor()
    
    cursor.execute("SELECT * FROM users WHERE email = ?", (req.email,))
    user = cursor.fetchone()
    conn.close()
    
    if not user or not verify_password(req.password, user["hashed_password"]):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect email or password"
        )
        
    token = create_access_token({"email": user["email"], "id": user["id"]})
    return AuthResponse(
        access_token=token,
        email=user["email"],
        full_name=user["full_name"],
        green_points=user["green_points"]
    )

@app.get("/api/auth/me")
def get_me(user: dict = Depends(get_current_user)):
    return user

@app.get("/api/dashboard/stats")
def get_stats(authorization: Optional[str] = Header(None)):
    user_points = 250
    if authorization and authorization.startswith("Bearer "):
        try:
            user = get_current_user(authorization)
            user_points = user["green_points"]
        except Exception:
            pass
            
    conn = get_db_connection()
    cursor = conn.cursor()
    
    # Tracked devices = base 1284 + count of all pickups in db
    cursor.execute("SELECT COUNT(*) FROM pickups")
    pickups_count = cursor.fetchone()[0]
    tracked_devices = 1284 + pickups_count
    
    # Reports counts
    cursor.execute("SELECT COUNT(*) FROM reports WHERE status != 'resolved'")
    open_reports = cursor.fetchone()[0]
    
    # Fetch recent reports for notifications list
    cursor.execute("SELECT title, status, created_at FROM reports ORDER BY id DESC LIMIT 5")
    recent_reports = [dict(row) for row in cursor.fetchall()]
    
    # Fetch recent pickups for queue list
    cursor.execute("SELECT id, item_type, status FROM pickups ORDER BY id DESC LIMIT 3")
    pickups_queue = [dict(row) for row in cursor.fetchall()]
    
    conn.close()
    
    # Mock alerts reflecting the high-fidelity UI layout
    recent_alerts = [
        {"title": "High AQI Alert", "desc": "AQI 186 in Koramangala", "type": "red"},
        {"title": "Water Quality Warning", "desc": "Unsafe pH in Bellandur Lake", "type": "blue"},
        {"title": "Noise Threshold Crossed", "desc": "78 dB near Silk Board", "type": "purple"}
    ]
    
    # Live Intake Queue reflecting the mock UI
    intake_queue = []
    # Dynamic values combined with baseline static list
    for idx, pk in enumerate(pickups_queue):
        intake_queue.append({
            "id": f"EW-{100 + pk['id']}",
            "desc": pk["item_type"],
            "risk": "Medium risk" if pk["status"] == "scheduled" else "Low risk"
        })
    # Seed values if database queue is too small
    if len(intake_queue) < 3:
        intake_queue.extend([
            {"id": "EW-204", "desc": "Damaged lithium batteries, 240 units", "risk": "High risk"},
            {"id": "EW-198", "desc": "Desktop CPUs and boards, 78 units", "risk": "Medium risk"},
            {"id": "EW-176", "desc": "Office monitors, 61 units", "risk": "Low risk"}
        ])
    intake_queue = intake_queue[:3]

    return {
        "aqi": 156,
        "tracked_devices": tracked_devices,
        "green_points": user_points,
        "open_alerts": open_reports + 3,  # Base alerts + reports
        "recent_alerts": recent_alerts,
        "intake_queue": intake_queue
    }

@app.get("/api/reports")
def get_reports():
    conn = get_db_connection()
    cursor = conn.cursor()
    cursor.execute("SELECT * FROM reports ORDER BY id DESC")
    reports = [dict(row) for row in cursor.fetchall()]
    conn.close()
    return reports

@app.post("/api/reports")
def create_report(req: ReportCreate, user: dict = Depends(get_current_user)):
    conn = get_db_connection()
    cursor = conn.cursor()
    
    # Insert report
    cursor.execute("""
    INSERT INTO reports (user_id, category, title, description, latitude, longitude, address, severity)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    """, (user["id"], req.category, req.title, req.description, req.latitude, req.longitude, req.address, req.severity))
    
    # Award 20 Green Points to user
    new_points = user["green_points"] + 20
    cursor.execute("UPDATE users SET green_points = ? WHERE id = ?", (new_points, user["id"]))
    
    conn.commit()
    conn.close()
    
    return {
        "message": "Report submitted successfully! +20 Green Points earned.",
        "new_green_points": new_points
    }

@app.get("/api/pickups")
def get_pickups(user: dict = Depends(get_current_user)):
    conn = get_db_connection()
    cursor = conn.cursor()
    cursor.execute("SELECT * FROM pickups WHERE user_id = ? ORDER BY id DESC", (user["id"],))
    pickups = [dict(row) for row in cursor.fetchall()]
    conn.close()
    return pickups

@app.post("/api/pickups")
def create_pickup(req: PickupCreate, user: dict = Depends(get_current_user)):
    conn = get_db_connection()
    cursor = conn.cursor()
    
    # Insert pickup
    cursor.execute("""
    INSERT INTO pickups (user_id, item_type, weight_estimate, address, preferred_date, status)
    VALUES (?, ?, ?, ?, ?, 'scheduled')
    """, (user["id"], req.item_type, req.weight_estimate, req.address, req.preferred_date))
    
    pickup_id = cursor.lastrowid
    
    # Award 30 Green Points for scheduling e-waste collection
    new_points = user["green_points"] + 30
    cursor.execute("UPDATE users SET green_points = ? WHERE id = ?", (new_points, user["id"]))
    
    conn.commit()
    conn.close()
    
    return {
        "message": "Pickup scheduled successfully! +30 Green Points earned.",
        "pickup_id": f"EW-{100 + pickup_id}",
        "new_green_points": new_points
    }

@app.get("/api/rewards/catalog")
def get_rewards_catalog():
    conn = get_db_connection()
    cursor = conn.cursor()
    cursor.execute("SELECT * FROM rewards_catalog")
    catalog = [dict(row) for row in cursor.fetchall()]
    conn.close()
    return catalog

@app.post("/api/rewards/redeem")
def redeem_reward(req: RedeemRequest, user: dict = Depends(get_current_user)):
    conn = get_db_connection()
    cursor = conn.cursor()
    
    # Fetch reward details
    cursor.execute("SELECT * FROM rewards_catalog WHERE id = ?", (req.reward_id,))
    reward = cursor.fetchone()
    
    if not reward:
        conn.close()
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Reward item not found"
        )
        
    if user["green_points"] < reward["points_cost"]:
        conn.close()
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Insufficient Green Points to redeem this reward"
        )
        
    # Deduct points
    new_points = user["green_points"] - reward["points_cost"]
    cursor.execute("UPDATE users SET green_points = ? WHERE id = ?", (new_points, user["id"]))
    
    # Record redemption
    cursor.execute("""
    INSERT INTO redemptions (user_id, reward_id, coupon_code)
    VALUES (?, ?, ?)
    """, (user["id"], reward["id"], reward["coupon_code"]))
    
    conn.commit()
    conn.close()
    
    return {
        "message": "Redemption successful!",
        "coupon_code": reward["coupon_code"],
        "points_cost": reward["points_cost"],
        "new_green_points": new_points
    }

@app.get("/api/tips")
def get_eco_tips():
    return [
        {"title": "Recycle Old Electronics", "desc": "Reduce toxic e-waste leakages by turning in aged or defunct devices."},
        {"title": "Opt for Smart Power Strips", "desc": "Smart power strips detect standby power draws and cut current off."},
        {"title": "Say No to Single-Use Plastic", "desc": "Keep reusable steel containers or jute tote bags handy in vehicles."},
        {"title": "Plant Native Trees", "desc": "Indigenous trees adapt quicker, providing shade and filtering regional air pollution."}
    ]

# Serve Frontend static directory
app.mount("/", StaticFiles(directory="static", html=True), name="static")

if __name__ == "__main__":
    import uvicorn
    uvicorn.run("main:app", host="127.0.0.1", port=8000, reload=True)
