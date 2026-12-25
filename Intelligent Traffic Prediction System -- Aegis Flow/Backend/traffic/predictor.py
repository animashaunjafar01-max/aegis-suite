"""Loads the trained congestion model and turns road data into a prediction."""
from functools import lru_cache

import joblib
import pandas as pd
from django.conf import settings

# The training LabelEncoder sorted the classes alphabetically: high, low, medium.
# This order must match it, otherwise every prediction gets the wrong label.
LABELS = {0: "High", 1: "Low", 2: "Medium"}


class ModelUnavailable(Exception):
    """The model files are missing or cannot be loaded."""


@lru_cache(maxsize=1)
def load_model():
    try:
        model = joblib.load(settings.MODEL_DIR / "aegis_model.pkl")
        features = joblib.load(settings.MODEL_DIR / "feature_names.joblib")
    except Exception as error:
        raise ModelUnavailable("The prediction model could not be loaded.") from error
    return model, list(features)


def predict_congestion(length, speed, time, routes, score, weather, source):
    """Return "Low", "Medium" or "High" for one road."""
    model, features = load_model()
    row = dict.fromkeys(features, 0.0)
    row.update({
        "road_length_km": length,
        "average_speed_km_h": speed,
        "travel_time_min": time,
        "alternative_routes": routes,
        "suitability_score": score,
        # Same formulas as feature_engineering.py in the training pipeline.
        "speed_efficiency": speed / (length + 0.1),
        "delay_factor": time / ((length / 100 * 60) + 1),
    })
    for column in (f"w_{weather.lower()}", f"s_{source}"):
        if column in row:
            row[column] = 1.0
    prediction = model.predict(pd.DataFrame([row], columns=features))[0]
    return LABELS[int(prediction)]
