from flask import Flask
from flask_cors import CORS

from app.database import init_db
from app.routes.plant_routes import plant_bp
from app.routes.irrigation_routes import irrigation_bp
from app.routes.analytics_routes import analytics_bp
from app.routes.settings_routes import settings_bp


def create_app():
    app = Flask(__name__)
    CORS(app)

    init_db()

    app.register_blueprint(plant_bp, url_prefix="/api/plants")
    app.register_blueprint(irrigation_bp, url_prefix="/api/irrigation")
    app.register_blueprint(analytics_bp, url_prefix="/api/analytics")
    app.register_blueprint(settings_bp, url_prefix="/api/settings")

    @app.route("/api/health")
    def health():
        return {
            "status": "success",
            "message": "SmartGrow backend is running"
        }

    return app