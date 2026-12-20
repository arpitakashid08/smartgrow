
from flask import Blueprint, jsonify, request

from app.services.irrigation_service import (
    update_irrigation,
    set_automatic_mode
)

from app.services.sensor_simulator import simulate_readings

irrigation_bp = Blueprint("irrigation", __name__)


@irrigation_bp.route("/control/<int:plant_id>", methods=["POST"])
def control_irrigation(plant_id):
    data = request.get_json(silent=True) or {}
    action = data.get("action")

    success, message = update_irrigation(plant_id, action)

    if not success:
        return jsonify({"error": message}), 400

    return jsonify({
        "message": message,
        "action": action
    })


@irrigation_bp.route("/auto/<int:plant_id>", methods=["POST"])
def enable_auto(plant_id):
    data = request.get_json(silent=True) or {}
    enabled = data.get("enabled")

    if not isinstance(enabled, bool):
        return jsonify({
            "error": "enabled must be true or false"
        }), 400

    success = set_automatic_mode(plant_id, enabled)

    if not success:
        return jsonify({"error": "Plant not found"}), 404

    return jsonify({
        "message": (
            "Automatic irrigation enabled"
            if enabled
            else "Automatic irrigation disabled"
        ),
        "mode": "AUTO" if enabled else "MANUAL"
    })


@irrigation_bp.route("/simulate", methods=["POST"])
def simulate():
    readings = simulate_readings()

    return jsonify({
        "message": "Sensor readings updated",
        "readings": readings
    })

