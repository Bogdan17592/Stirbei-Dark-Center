"""Flask application serving the Știrbei Center website."""

import os
from pathlib import Path

from flask import Flask, abort, request, send_from_directory

PUBLIC_DIR = Path(__file__).resolve().parent / "dist" / "public"
app = Flask(__name__, static_folder=None)


@app.after_request
def security_headers(response):
    response.headers["X-Content-Type-Options"] = "nosniff"
    response.headers["Referrer-Policy"] = "strict-origin-when-cross-origin"
    if response.mimetype == "text/html":
        response.headers["Cache-Control"] = "no-cache"
    elif request.path.startswith("/assets/"):
        response.headers["Cache-Control"] = "public, max-age=31536000, immutable"
    return response


@app.get("/healthz")
def health():
    return {"status": "ok", "server": "flask"}


@app.get("/")
@app.get("/contact")
@app.get("/gallery")
@app.get("/coworking")
@app.get("/coworking/admin")
@app.get("/coworking/checkout")
def index():
    return send_from_directory(PUBLIC_DIR, "index.html")


@app.get("/<path:filename>")
def public_file(filename):
    target = (PUBLIC_DIR / filename).resolve()
    if not target.is_relative_to(PUBLIC_DIR) or not target.is_file():
        abort(404)
    return send_from_directory(PUBLIC_DIR, filename)


if __name__ == "__main__":
    app.run(host="0.0.0.0", port=int(os.environ["PORT"]), debug=False)
