import pandas as pd
import joblib
import os
from sklearn.model_selection import train_test_split
from sklearn.ensemble import RandomForestClassifier
from sklearn.metrics import classification_report
from sklearn.utils import resample

BASE_DIR = os.environ.get(
    "DATA_DIR",
    os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "Data"),
)
file_path = os.path.join(BASE_DIR, "processed_features.csv")
model_path = os.path.join(BASE_DIR, "models", "aegis_model.pkl")

def train_model():
    df = pd.read_csv(file_path)
    
    target = "congestion_enc"

    # Split first, so no copy of a test row can end up in the training data.
    train, test = train_test_split(
        df, test_size=0.2, random_state=42, stratify=df[target]
    )

    # Fix class imbalance: upsample smaller classes, in the training data only
    max_size = train[target].value_counts().max()
    balanced = []
    for label in train[target].unique():
        subset = train[train[target] == label]
        balanced.append(resample(subset, replace=True, n_samples=max_size, random_state=42))
    train = pd.concat(balanced)

    X_train, y_train = train.drop(target, axis=1), train[target]
    X_test, y_test = test.drop(target, axis=1), test[target]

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