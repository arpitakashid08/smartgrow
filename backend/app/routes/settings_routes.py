from flask import Blueprint, jsonify, request

from app.database import get_db

settings_bp = Blueprint("settings", __name__)


@settings_bp.route("/<int:plant_id>", methods=["PUT"])
def update_settings(plant_id):
    data = request.get_json(silent=True) or {}

    minimum = data.get("min_moisture")
    target = data.get("target_moisture")

    if minimum is None or target is None:
        return jsonify({
            "error": "Both moisture thresholds are required"
        }), 400

    try:
        minimum = float(minimum)
        target = float(target)
    except (TypeError, ValueError):
        return jsonify({"error": "Thresholds must be numbers"}), 400

    if not (0 <= minimum < target <= 100):
        return jsonify({
            "error": "Minimum must be lower than target, and both must be between 0 and 100"
        }), 400

    connection = get_db()
    cursor = connection.cursor()

    plant = cursor.execute(
        "SELECT * FROM plants WHERE id = ?",
        (plant_id,)
    ).fetchone()

    if not plant:
        connection.close()
        return jsonify({"error": "Plant not found"}), 404

    cursor.execute("""
        UPDATE plants
        SET min_moisture = ?, target_moisture = ?
        WHERE id = ?
    """, (minimum, target, plant_id))

    connection.commit()
    connection.close()

    return jsonify({
        "message": "Plant settings updated",
        "min_moisture": minimum,
        "target_moisture": target
    })