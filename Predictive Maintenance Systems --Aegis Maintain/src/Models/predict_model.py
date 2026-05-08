import sqlite3
import numpy as np
import pandas as pd
import pickle
import os
from tensorflow.keras.models import load_model

BASE_DIR    = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DB_PATH     = os.path.join(BASE_DIR, "aegis_maintain.db")
MODEL_PATH  = os.path.join(BASE_DIR, "Models", "rul_lstm_model.h5")
SCALER_PATH = os.path.join(BASE_DIR, "Features", "scaler.pkl")

SEQUENCE_LENGTH = 30
DROP_COLS = {"s1", "s5", "s10", "s16", "s18", "s19", "fleet"}

print("Loading model and scaler...")
GLOBAL_MODEL = load_model(MODEL_PATH)
with open(SCALER_PATH, "rb") as f:
    GLOBAL_SCALER = pickle.load(f)
print("Model and scaler loaded.")

def load_engine_data(engine_id=None):
    conn = sqlite3.connect(DB_PATH)
    if engine_id is not None:
        df = pd.read_sql(
            "SELECT * FROM engine_sensor_data WHERE engine_id = ? ORDER BY cycle",
            conn, params=(int(engine_id),)
        )
    else:
        df = pd.read_sql(
            "SELECT * FROM engine_sensor_data ORDER BY engine_id, cycle",
            conn
        )
    conn.close()
    return df

def get_sensor_columns(df):
    cols = [c for c in df.columns if c.startswith("s") or c.startswith("setting")]
    return [c for c in cols if c not in DROP_COLS and c in df.columns]

def preprocess_features(df, sensor_cols):
    df_scaled = df.copy()
    df_scaled[sensor_cols] = GLOBAL_SCALER.transform(df[sensor_cols])
    return df_scaled

def build_last_sequence(df, sensor_cols):
    if df.shape[0] < SEQUENCE_LENGTH:
        raise ValueError(f"Need at least {SEQUENCE_LENGTH} rows, got {df.shape[0]}")
    return np.expand_dims(df.iloc[-SEQUENCE_LENGTH:][sensor_cols].values, axis=0)

def predict_rul(engine_id=None):
    df = load_engine_data(engine_id)
    if df.empty:
        raise ValueError(f"No data found for engine_id={engine_id}")
    if engine_id is None:
        engine_id = int(df["engine_id"].iloc[-1])
    sensor_cols     = get_sensor_columns(df)
    df_preprocessed = preprocess_features(df, sensor_cols)
    seq             = build_last_sequence(df_preprocessed, sensor_cols)
    pred            = GLOBAL_MODEL.predict(seq, verbose=0)
    return float(pred[0][0]), engine_id