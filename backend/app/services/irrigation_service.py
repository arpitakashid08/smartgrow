
from app.database import get_db


def log_action(cursor, plant_id, action, mode):
    cursor.execute("""
        INSERT INTO irrigation_logs (plant_id, action, mode)
        VALUES (?, ?, ?)
    """, (plant_id, action, mode))


def check_irrigation(cursor, plant):
    status = plant["irrigation_status"]
    moisture = plant["moisture"]
    minimum = plant["min_moisture"]
    target = plant["target_moisture"]
    mode = plant["mode"]

    if mode != "AUTO":
        return

    new_status = status

    if moisture <= minimum:
        new_status = "ON"
    elif moisture >= target:
        new_status = "OFF"

    if new_status != status:
        cursor.execute("""
            UPDATE plants
            SET irrigation_status = ?
            WHERE id = ?
        """, (new_status, plant["id"]))

        log_action(cursor, plant["id"], new_status, "AUTO")


def update_irrigation(plant_id, action):
    if action not in ["ON", "OFF"]:
        return False, "Invalid irrigation action"

    connection = get_db()
    cursor = connection.cursor()

    plant = cursor.execute(
        "SELECT * FROM plants WHERE id = ?",
        (plant_id,)
    ).fetchone()

    if not plant:
        connection.close()
        return False, "Plant not found"

    cursor.execute("""
        UPDATE plants
        SET irrigation_status = ?, mode = 'MANUAL'
        WHERE id = ?
    """, (action, plant_id))

    log_action(cursor, plant_id, action, "MANUAL")

    connection.commit()
    connection.close()

    return True, "Manual irrigation updated"


def set_automatic_mode(plant_id, enabled):
    connection = get_db()
    cursor = connection.cursor()

    plant = cursor.execute(
        "SELECT * FROM plants WHERE id = ?",
        (plant_id,)
    ).fetchone()

    if not plant:
        connection.close()
        return False

    new_mode = "AUTO" if enabled else "MANUAL"

    cursor.execute("""
        UPDATE plants
        SET mode = ?
        WHERE id = ?
    """, (new_mode, plant_id))

    if enabled:
        updated_plant = cursor.execute(
            "SELECT * FROM plants WHERE id = ?",
            (plant_id,)
        ).fetchone()

        check_irrigation(cursor, updated_plant)

    connection.commit()
    connection.close()

    return True
