from flask import Blueprint, jsonify

from app.database import get_db

analytics_bp = Blueprint("analytics", __name__)


@analytics_bp.route("/readings", methods=["GET"])
def get_readings():
    connection = get_db()

    readings = connection.execute("""
        SELECT
            readings.id,
            plants.name AS plant,
            readings.moisture,
            readings.timestamp
        FROM readings
        JOIN plants ON plants.id = readings.plant_id
        ORDER BY readings.id DESC
        LIMIT 100
    """).fetchall()

    connection.close()

    return jsonify([dict(row) for row in readings])


@analytics_bp.route("/logs", methods=["GET"])
def get_logs():
    connection = get_db()

    logs = connection.execute("""
        SELECT
            irrigation_logs.id,
            plants.name AS plant,
            irrigation_logs.action,
            irrigation_logs.mode,
            irrigation_logs.timestamp
        FROM irrigation_logs
        JOIN plants ON plants.id = irrigation_logs.plant_id
        ORDER BY irrigation_logs.id DESC
        LIMIT 100
    """).fetchall()

    connection.close()

    return jsonify([dict(row) for row in logs])


@analytics_bp.route("/dashboard", methods=["GET"])
def dashboard():
    connection = get_db()

    stats = connection.execute("""
        SELECT
            COUNT(*) AS total_plants,
            ROUND(AVG(moisture), 2) AS average_moisture,
            SUM(CASE WHEN irrigation_status = 'ON' THEN 1 ELSE 0 END)
                AS active_irrigation
        FROM plants
    """).fetchone()

    connection.close()

    return jsonify(dict(stats))