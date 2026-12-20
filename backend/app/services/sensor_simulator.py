import random

from app.database import get_db
from app.services.irrigation_service import check_irrigation


def simulate_readings():
    connection = get_db()
    cursor = connection.cursor()

    plants = cursor.execute(
        "SELECT * FROM plants"
    ).fetchall()

    results = []

    for plant in plants:
        moisture = plant["moisture"]

        if plant["irrigation_status"] == "ON":
            moisture += random.uniform(2, 5)
        else:
            moisture -= random.uniform(0.5, 2)

        moisture = max(0, min(100, moisture))
        moisture = round(moisture, 2)

        cursor.execute("""
            UPDATE plants
            SET moisture = ?
            WHERE id = ?
        """, (moisture, plant["id"]))

        cursor.execute("""
            INSERT INTO readings (plant_id, moisture)
            VALUES (?, ?)
        """, (plant["id"], moisture))

        updated_plant = cursor.execute(
            "SELECT * FROM plants WHERE id = ?",
            (plant["id"],)
        ).fetchone()

        check_irrigation(cursor, updated_plant)

        results.append({
            "plant": plant["name"],
            "moisture": moisture
        })

    connection.commit()
    connection.close()

    return results