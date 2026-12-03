import os
from flask import Flask, jsonify
from flask_cors import CORS

from config import PORT, DEBUG, DB_PATH
from routes import api_bp
from seed_data import seed_database


def create_app() -> Flask:
    app = Flask(__name__)
    CORS(app)

    if not os.path.exists(DB_PATH):
        seed_database()

    app.register_blueprint(api_bp)

    @app.errorhandler(404)
    def not_found(_err):
        return jsonify({"error": "Endpoint not found"}), 404

    @app.errorhandler(500)
    def internal_error(_err):
        return jsonify({"error": "Internal server error"}), 500

    return app


app = create_app()

if __name__ == "__main__":
    app.run(host="0.0.0.0", port=PORT, debug=DEBUG)
