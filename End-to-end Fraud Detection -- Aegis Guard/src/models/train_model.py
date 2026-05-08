# src/models/train_model.py

import joblib
from sklearn.ensemble import RandomForestClassifier
from sklearn.model_selection import train_test_split
import joblib
from datetime import datetime

def save_model(model):
    timestamp = datetime.now().strftime("%Y%m%d_%H%M")
    path = f"models/fraud_model_{timestamp}.pkl"
    joblib.dump({
    "model": model,
    "threshold": best_threshold 
    }, path)
    return path

def train_model(df):
    """
    Trains a RandomForest model for fraud detection.
    """
    X = df.drop('Class', axis=1)
    y = df['Class']

    X_train, X_test, y_train, y_test = train_test_split(
        X, y, test_size=0.2, random_state=42, stratify=y
    )

    model = RandomForestClassifier(n_estimators=100, random_state=42)
    model.fit(X_train, y_train)

    joblib.dump(model, "models/fraud_model.pkl")

    return model