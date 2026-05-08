from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
import pandas as pd
import joblib
import glob
import os
import logging

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

app = FastAPI(title="Aegis Guard API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ── In-memory log ─────────────────────────────────────────────────────────────
prediction_log = []

# ── Load model ────────────────────────────────────────────────────────────────
def load_latest_model():
    base = os.path.dirname(os.path.abspath(__file__))
    search = os.path.join(base, "..", "Models", "fraud_model_*.pkl")
    files  = glob.glob(search)
    if not files:
        # also try current working directory
        files = glob.glob("Models/fraud_model_*.pkl")
    if not files:
        raise FileNotFoundError(f"No model found. Searched: {search}")
    latest = sorted(files)[-1]
    logger.info(f"Loading model: {latest}")
    return joblib.load(latest)

try:
    bundle    = load_latest_model()
    model     = bundle["model"]
    threshold = bundle["threshold"]
    features  = bundle.get("features", None)
    logger.info(f"Model loaded. Threshold: {threshold}")
except Exception as e:
    logger.error(f"Model load failed: {e}")
    model     = None
    threshold = 0.5
    features  = None

# ── Schema ────────────────────────────────────────────────────────────────────
class Transaction(BaseModel):
    Time: float
    Amount: float
    V1: float;  V2: float;  V3: float;  V4: float
    V5: float;  V6: float;  V7: float;  V8: float
    V9: float;  V10: float; V11: float; V12: float
    V13: float; V14: float; V15: float; V16: float
    V17: float; V18: float; V19: float; V20: float
    V21: float; V22: float; V23: float; V24: float
    V25: float; V26: float; V27: float; V28: float

# ── Routes ────────────────────────────────────────────────────────────────────
@app.get("/")
def root():
    return {"status": "Aegis Guard API running", "model_loaded": model is not None}

@app.get("/health")
def health():
    return {"status": "ok", "model_loaded": model is not None, "threshold": threshold}

@app.post("/predict")
def predict(transaction: Transaction):
    if model is None:
        raise HTTPException(status_code=503, detail="Model not loaded. Run training first.")
    try:
        df    = pd.DataFrame([transaction.dict()])
        proba = float(model.predict_proba(df)[0][1])
        fraud = int(proba > threshold)

        entry = {
            "time":       transaction.Time,
            "amount":     transaction.Amount,
            "fraud":      fraud,
            "risk_score": round(proba, 4),
        }
        prediction_log.append(entry)
        logger.info(f"Prediction: amount={transaction.Amount}, fraud={fraud}, score={proba:.4f}")

        return {"fraud": fraud, "risk_score": proba}

    except Exception as e:
        logger.error(f"Prediction error: {e}")
        raise HTTPException(status_code=400, detail=str(e))

@app.get("/history")
def get_history():
    return {"transactions": prediction_log[-50:]}

@app.get("/stats")
def get_stats():
    if not prediction_log:
        return {"total": 0, "fraud_count": 0, "fraud_rate": 0.0}
    total       = len(prediction_log)
    fraud_count = sum(1 for t in prediction_log if t["fraud"] == 1)
    return {
        "total":       total,
        "fraud_count": fraud_count,
        "fraud_rate":  round(fraud_count / total * 100, 2),
    }