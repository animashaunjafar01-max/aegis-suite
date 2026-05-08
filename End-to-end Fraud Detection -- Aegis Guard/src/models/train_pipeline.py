import os
import joblib
import pandas as pd  # <--- CRITICAL: Fixes the 'pd' error
from sklearn.model_selection import train_test_split

# Custom imports
from ingestion.load_data import load_raw_data
from processing.clean_data import clean_data
from features.build_features import create_features
from processing.balance_data import balance_dataset
from models.pipeline import build_pipeline
from models.evaluate import evaluate_model

def run_training():
    # 1. Load and Initial Cleaning
    df = load_raw_data(r'C:\Users\Bae\Downloads\April Dump\End-to-end Fraud Detection -- Aegis Guard\Data\credit_card_fraud_10k.csv')
    df = clean_data(df)
    df = create_features(df)

    # 2. Engineering & Selection
    if 'transaction_id' in df.columns:
        df = df.drop('transaction_id', axis=1)

    # Encode categories so SMOTE doesn't crash on strings
    df = pd.get_dummies(df, columns=['merchant_category'], drop_first=True)

    # 3. Data Splitting
    X = df.drop("is_fraud", axis=1)
    y = df["is_fraud"]
    
    # Define feature names HERE so it's available for the save step
    feature_names = X.columns.tolist() 

    X_train, X_test, y_train, y_test = train_test_split(
        X, y, stratify=y, test_size=0.2, random_state=42
    )

    # 4. Balancing (Everything is numeric now!)
    X_train, y_train = balance_dataset(X_train, y_train)

    # 5. Build and Train
    pipeline = build_pipeline()
    pipeline.fit(X_train, y_train)

    # 6. Evaluation
    evaluate_model(pipeline, X_test, y_test)

    # 7. SAVE (Absolute Pathing)
    current_dir = os.path.dirname(os.path.abspath(__file__))
    save_path = os.path.join(current_dir, "fraud_model.pkl")

    bundle = {
        "model": pipeline,
        "features": feature_names,
        "threshold": 0.5
    }

    joblib.dump(bundle, save_path)
    print(f"✅ SUCCESS: Model saved to: {save_path}")

if __name__ == "__main__":
    run_training()