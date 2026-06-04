from database import get_db_connection, init_db
from auth import get_password_hash

def seed_database():
    # Initialize the database tables
    init_db()
    
    conn = get_db_connection()
    cursor = conn.cursor()
    
    # 1. Check if we already have users. If yes, don't re-seed.
    cursor.execute("SELECT COUNT(*) FROM users")
    if cursor.fetchone()[0] > 0:
        print("Database already seeded.")
        conn.close()
        return

    print("Seeding database with high-quality mock data...")
    
    # 2. Add a default test user
    test_user_password = get_password_hash("password123")
    cursor.execute("""
    INSERT INTO users (email, full_name, hashed_password, green_points)
    VALUES (?, ?, ?, ?)
    """, ("test@ecoguard.com", "John Doe", test_user_password, 250))
    
    user_id = cursor.lastrowid
    
    # 3. Add mock Reports
    reports_data = [
        # (user_id, category, title, description, latitude, longitude, address, status, severity)
        (user_id, "air", "High Smoke Emissions", "Heavy industrial smoke released near residential blocks.", 12.93524, 77.62446, "Koramangala, Bengaluru", "in progress", "high"),
        (user_id, "water", "Lake Discoloration", "Noticeable blue chemical dye discharge near Bellandur lake bank.", 12.93041, 77.67840, "Bellandur Lake, Bengaluru", "pending", "high"),
        (user_id, "noise", "Midnight Construction Noise", "Drilling and excavation sounds exceeding decibel limit after 11 PM.", 12.92792, 77.62710, "Silk Board, Bengaluru", "resolved", "medium"),
        (user_id, "e-waste", "Abandoned Computer Monitors", "Found 4 broken CRT monitors dumped by the roadside corner.", 12.9716, 77.5946, "MG Road, Bengaluru", "pending", "medium")
    ]
    cursor.executemany("""
    INSERT INTO reports (user_id, category, title, description, latitude, longitude, address, status, severity)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    """, reports_data)
    
    # 4. Add mock Pickups
    pickups_data = [
        # (user_id, item_type, weight_estimate, address, preferred_date, status)
        (user_id, "Old Office Monitors & CPUs", 18.5, "Flat 402, Block A, Green Meadows, Koramangala", "2026-05-29", "scheduled"),
        (user_id, "Damaged Lithium Batteries", 2.1, "Flat 402, Block A, Green Meadows, Koramangala", "2026-05-25", "completed")
    ]
    cursor.executemany("""
    INSERT INTO pickups (user_id, item_type, weight_estimate, address, preferred_date, status)
    VALUES (?, ?, ?, ?, ?, ?)
    """, pickups_data)
    
    # 5. Add mock Rewards Catalog
    rewards_catalog_data = [
        # (title, description, points_cost, coupon_code, category)
        ("Paytm Cashback ₹100", "Redeem for Rs. 100 direct cashback into your Paytm wallet.", 150, "ECO-PAYTM-100-CBX", "cashback"),
        ("Amazon Shopping Voucher ₹250", "Get a Rs. 250 gift coupon code valid across Amazon India.", 220, "ECO-AMZN-250-GFT", "coupon"),
        ("Flipkart E-Gift Card ₹250", "Get a Rs. 250 voucher valid across Flipkart store.", 220, "ECO-FLPK-250-GFT", "coupon"),
        ("BookMyShow Movie Ticket", "Single movie ticket voucher worth up to Rs. 300.", 300, "ECO-BMS-MOV-TKT", "tickets")
    ]
    cursor.executemany("""
    INSERT INTO rewards_catalog (title, description, points_cost, coupon_code, category)
    VALUES (?, ?, ?, ?, ?)
    """, rewards_catalog_data)
    
    conn.commit()
    conn.close()
    print("Database seeding completed.")

if __name__ == "__main__":
    seed_database()
