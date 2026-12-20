
import sqlite3
import os

# Use temporary storage on Vercel.
# Continue using the existing SQLite database locally.
if os.environ.get("VERCEL"):
    DATABASE = "/tmp/smartgrow.db"
else:
    DATABASE = os.path.abspath(
        os.path.join(
            os.path.dirname(__file__),
            "..",
            "instance",
            "smartgrow.db"
        )
    )


def get_db():
    connection = sqlite3.connect(DATABASE)
    connection.row_factory = sqlite3.Row
    return connection


def init_db():
    os.makedirs(os.path.dirname(DATABASE), exist_ok=True)

    connection = get_db()
    cursor = connection.cursor()

    cursor.execute("""
        CREATE TABLE IF NOT EXISTS plants (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT UNIQUE NOT NULL,
            moisture REAL NOT NULL,
            min_moisture REAL NOT NULL,
            target_moisture REAL NOT NULL,
            irrigation_status TEXT DEFAULT 'OFF',
            mode TEXT DEFAULT 'AUTO'
        )
    """)

    cursor.execute("""
        CREATE TABLE IF NOT EXISTS readings (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            plant_id INTEGER,
            moisture REAL NOT NULL,
            timestamp DATETIME DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (plant_id) REFERENCES plants(id)
        )
    """)

    cursor.execute("""
        CREATE TABLE IF NOT EXISTS irrigation_logs (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            plant_id INTEGER,
            action TEXT NOT NULL,
            mode TEXT NOT NULL,
            timestamp DATETIME DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (plant_id) REFERENCES plants(id)
        )
    """)

    plants = [
        ("Tomato", 35, 40, 60),
        ("Mint", 45, 50, 70),
        ("Aloe Vera", 20, 15, 30),
        ("Tulsi", 30, 35, 55)
    ]

    for name, moisture, minimum, target in plants:
        cursor.execute("""
            INSERT OR IGNORE INTO plants
            (name, moisture, min_moisture, target_moisture)
            VALUES (?, ?, ?, ?)
        """, (name, moisture, minimum, target))

    connection.commit()
    connection.close()
