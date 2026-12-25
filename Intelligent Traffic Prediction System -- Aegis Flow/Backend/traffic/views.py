import datetime
import json
import logging
import math
import os
import subprocess
import sys

from django.conf import settings
from django.http import HttpResponse, JsonResponse
from django.views.decorators.csrf import csrf_exempt

from .auth import admin_required, authenticate, create_token, username_from_token
from .models import Prediction
from .predictor import ModelUnavailable, load_model, predict_congestion

logger = logging.getLogger(__name__)


def index(request):
    return HttpResponse("Aegis Flow API is Running")


def read_json(request):
    """Return the JSON object in the request body, or raise ValueError."""
    data = json.loads(request.body)
    if not isinstance(data, dict):
        raise ValueError("Expected a JSON object")
    return data


def read_number(data, name, default, minimum=0):
    value = float(data.get(name, default))
    if not math.isfinite(value) or value < minimum:
        raise ValueError(f"{name} must be a number of at least {minimum}")
    return value


def read_coordinate(data, name):
    value = data.get(name)
    return None if value in (None, "") else read_number(data, name, 0, minimum=-180)


# ── PREDICTION ────────────────────────────────────────────────────────────────

@csrf_exempt
def run_prediction(request):
    if request.method != "POST":
        return JsonResponse({"error": "POST only"}, status=405)

    try:
        data = read_json(request) if request.content_type == "application/json" else request.POST
        length = read_number(data, "length", 772)
        speed = read_number(data, "speed", 92)
        time = read_number(data, "time", 501)
        routes = read_number(data, "routes", 2)
        score = read_number(data, "score", 5.7)
        latitude = read_coordinate(data, "lat")
        longitude = read_coordinate(data, "lng")
    except (TypeError, ValueError) as error:
        return JsonResponse({"error": f"Invalid input: {error}"}, status=400)

    weather = str(data.get("weather", "cloudy"))[:50]
    source = str(data.get("source", "Lagos"))[:100]
    forecast = str(data.get("forecast", "Now"))[:50]

    try:
        result = predict_congestion(length, speed, time, routes, score, weather, source)
    except ModelUnavailable as error:
        # Say so honestly. Never make up a prediction.
        logger.exception("Prediction model unavailable")
        return JsonResponse({"error": str(error)}, status=503)

    Prediction.objects.create(
        location=source,
        latitude=latitude,
        longitude=longitude,
        level=result,
        weather=weather,
        speed=speed,
        travel_time=time,
        road_length=length,
        forecast=forecast,
    )
    return JsonResponse({"result": result})


# ── HISTORY ───────────────────────────────────────────────────────────────────

def get_history(request):
    predictions = Prediction.objects.all()[:50]
    history = [
        {
            "id":          p.id,
            "location":    p.location,
            "level":       p.level,
            "time":        p.created_at.strftime("%H:%M"),
            "speed":       round(p.speed),
            "travel_time": round(p.travel_time),
            "weather":     p.weather,
            "forecast":    p.forecast,
            "lat":         p.latitude,
            "lng":         p.longitude,
        }
        for p in predictions
    ]
    return JsonResponse({"history": history})


# ── STATS ─────────────────────────────────────────────────────────────────────

def get_stats(request):
    total = Prediction.objects.count()

    if total == 0:
        return JsonResponse({
            "total_predictions":     0,
            "high_congestion_pct":   0,
            "medium_congestion_pct": 0,
            "low_congestion_pct":    0,
            "avg_speed_kmh":         0,
            "worst_road":            "No data yet",
            "best_road":             "No data yet",
        })

    high   = Prediction.objects.filter(level="High").count()
    medium = Prediction.objects.filter(level="Medium").count()
    low    = Prediction.objects.filter(level="Low").count()

    all_predictions = Prediction.objects.all()
    speeds    = [p.speed for p in all_predictions if p.speed > 0]
    avg_speed = round(sum(speeds) / len(speeds), 1) if speeds else 0

    worst_pred = Prediction.objects.filter(level="High").order_by("-created_at").first()
    best_pred  = Prediction.objects.filter(level="Low").order_by("-created_at").first()

    return JsonResponse({
        "total_predictions":     total,
        "high_congestion_pct":   round(high   / total * 100, 1),
        "medium_congestion_pct": round(medium / total * 100, 1),
        "low_congestion_pct":    round(low    / total * 100, 1),
        "avg_speed_kmh":         avg_speed,
        "worst_road":            worst_pred.location if worst_pred else "None",
        "best_road":             best_pred.location  if best_pred  else "None",
    })


# ── ADMIN: UPLOAD ─────────────────────────────────────────────────────────────

@csrf_exempt
@admin_required
def admin_upload(request):
    if request.method != "POST":
        return JsonResponse({"error": "POST only"}, status=405)

    uploaded = request.FILES.get("file")
    if not uploaded:
        return JsonResponse({"error": "No file received"}, status=400)
    if not uploaded.name.lower().endswith(".csv"):
        return JsonResponse({"error": "Only CSV files accepted"}, status=400)
    if not settings.DATA_DIR.is_dir():
        return JsonResponse({"error": "Uploads are not set up on this server"}, status=503)

    save_path = settings.DATA_DIR / "nigeria_traffic_data.csv"
    with open(save_path, "wb") as file:
        for chunk in uploaded.chunks():
            file.write(chunk)
    with open(save_path, "rb") as file:
        row_count = max(sum(1 for _ in file) - 1, 0)

    return JsonResponse({
        "success": True,
        "message": f"Dataset uploaded successfully ({uploaded.name})",
        "rows": row_count,
    })


# ── ADMIN: RETRAIN ────────────────────────────────────────────────────────────

TRAINING_STEPS = [
    ("Cleaning data", "clean_data.py"),
    ("Engineering features", "feature_engineering.py"),
    ("Training model", "train_model.py"),
]


@csrf_exempt
@admin_required
def admin_retrain(request):
    if request.method != "POST":
        return JsonResponse({"error": "POST only"}, status=405)
    if not settings.ML_DIR.is_dir():
        return JsonResponse({"error": "Retraining is not set up on this server"}, status=503)

    log_lines = []
    for label, script in TRAINING_STEPS:
        try:
            result = subprocess.run(
                [sys.executable, str(settings.ML_DIR / script)],
                capture_output=True,
                text=True,
                timeout=120,
                env={**os.environ, "DATA_DIR": str(settings.DATA_DIR), "PYTHONIOENCODING": "utf-8"},
            )
        except subprocess.TimeoutExpired:
            return JsonResponse({"error": f"{label} timed out after 120s", "log": log_lines}, status=500)
        log_lines.append(f"[{label}] {result.stdout.strip() or 'done'}")
        if result.returncode != 0:
            logger.error("%s failed: %s", label, result.stderr)
            return JsonResponse({
                "success": False,
                "error": f"{label} failed. See the server log.",
                "log": log_lines,
            }, status=500)

    load_model.cache_clear()
    return JsonResponse({
        "success": True,
        "message": "Model retrained successfully",
        "log": log_lines,
    })


# ── ADMIN: MODEL INFO ─────────────────────────────────────────────────────────

@admin_required
def admin_model_info(request):
    try:
        model, features = load_model()
    except ModelUnavailable as error:
        return JsonResponse({"error": str(error)}, status=503)

    model_file = (settings.MODEL_DIR / "aegis_model.pkl").stat()
    data_path = settings.DATA_DIR / "processed_features.csv"
    training_rows = None
    if data_path.is_file():
        with open(data_path, "rb") as file:
            training_rows = max(sum(1 for _ in file) - 1, 0)

    return JsonResponse({
        "model_type": type(model).__name__,
        "feature_count": len(features),
        "training_rows": training_rows,
        "model_size_kb": round(model_file.st_size / 1024, 1),
        "last_trained": datetime.datetime.fromtimestamp(model_file.st_mtime).strftime("%Y-%m-%d %H:%M"),
        "features": features[:10],
    })


# ── ADMIN: AUTH ───────────────────────────────────────────────────────────────
# Admin users are created on the server with:
#   python manage.py create_traffic_admin <username>

@csrf_exempt
def admin_login(request):
    if request.method != "POST":
        return JsonResponse({"error": "POST only"}, status=405)
    try:
        data = read_json(request)
    except ValueError:
        return JsonResponse({"error": "Invalid JSON"}, status=400)

    username = str(data.get("username", "")).strip()
    password = str(data.get("password", ""))
    if not username or not password:
        return JsonResponse({"error": "Username and password required"}, status=400)
    if authenticate(username, password) is None:
        return JsonResponse({"error": "Invalid credentials"}, status=401)
    return JsonResponse({"success": True, "token": create_token(username), "username": username})


@csrf_exempt
def admin_verify_token(request):
    if request.method != "POST":
        return JsonResponse({"error": "POST only"}, status=405)
    try:
        data = read_json(request)
    except ValueError:
        return JsonResponse({"error": "Invalid JSON"}, status=400)

    username = username_from_token(str(data.get("token", "")))
    if username is None or username != data.get("username"):
        return JsonResponse({"valid": False}, status=401)
    return JsonResponse({"valid": True})
