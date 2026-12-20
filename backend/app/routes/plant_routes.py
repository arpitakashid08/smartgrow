from flask import Blueprint, jsonify

from app.database import get_db

plant_bp = Blueprint("plants", __name__)


@plant_bp.route("/", methods=["GET"])
def get_plants():
    connection = get_db()

    plants = connection.execute(
        "SELECT * FROM plants"
    ).fetchall()

    connection.close()

    return jsonify([dict(plant) for plant in plants])


@plant_bp.route("/<int:plant_id>", methods=["GET"])
def get_plant(plant_id):
    connection = get_db()

    plant = connection.execute(
        "SELECT * FROM plants WHERE id = ?",
        (plant_id,)
    ).fetchone()

    connection.close()

    if not plant:
        return jsonify({"error": "Plant not found"}), 404

    return jsonify(dict(plant))