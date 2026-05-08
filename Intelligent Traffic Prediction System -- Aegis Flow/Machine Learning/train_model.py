import pandas as pd
import joblib
import os
from sklearn.model_selection import train_test_split
from sklearn.ensemble import RandomForestClassifier
from sklearn.metrics import classification_report
from sklearn.utils import resample

BASE_DIR = r"C:\Users\Bae\Downloads\April Dump\Intelligent Traffic Prediction System -- Aegis Flow\Data"
file_path = os.path.join(BASE_DIR, "processed_features.csv")
model_path = os.path.join(BASE_DIR, "models", "aegis_model.pkl")

def train_model():
    df = pd.read_csv(file_path)
    
    # Fix class imbalance — upsample minority classes to match majority
    target = "congestion_enc"
    max_size = df[target].value_counts().max()
    
    balanced = []
    for label in df[target].unique():
        subset = df[df[target] == label]
        upsampled = resample(subset, replace=True, n_samples=max_size, random_state=42)
        balanced.append(upsampled)
    
    df = pd.concat(balanced)
    
    X = df.drop(target, axis=1)
    y = df[target]

    X_train, X_test, y_train, y_test = train_test_split(
        X, y, test_size=0.2, random_state=42, stratify=y
    )

    model = RandomForestClassifier(
        n_estimators=200,
        max_depth=10,
        min_samples_split=4,
        random_state=42,
        class_weight="balanced"
    )
    model.fit(X_train, y_train)

    print(classification_report(y_test, model.predict(X_test)))
    joblib.dump(model, model_path)
    print("✅ Model saved.")

if __name__ == "__main__":
    train_model()