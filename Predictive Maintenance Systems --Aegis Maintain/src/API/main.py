from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
import sys, os

BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
if BASE_DIR not in sys.path:
    sys.path.append(BASE_DIR)

from Models.predict_model import predict_rul

app = FastAPI(title="Aegis Maintain API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.get("/")
def root():
    return {"status": "Aegis Maintain API running"}

@app.get("/health")
def health():
    return {"status": "ok"}

@app.get("/predict")
def get_predictions(engine_id: int = None):
    try:
        if engine_id:
            pred, eid = predict_rul(engine_id)
            return {"engine_id": eid, "predicted_rul": round(pred, 2)}
        else:
            predictions = []
            for eid in range(1, 6):
                try:
                    pred, _ = predict_rul(eid)
                    predictions.append({
                        "engine_id": eid,
                        "predicted_rul": round(pred, 2)
                    })
                except Exception:
                    continue
            return predictions
    except Exception as e:
        return {"error": str(e)}

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)