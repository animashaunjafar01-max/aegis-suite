import joblib
import sys
import os
import pandas as pd

BASE_DIR = r"C:\Users\Bae\Downloads\April Dump\Intelligent Traffic Prediction System -- Aegis Flow\Data"
MODEL_PATH = os.path.join(BASE_DIR, "models", "aegis_model.pkl")
NAMES_PATH = os.path.join(BASE_DIR, "models", "feature_names.joblib")

def predict():
    model = joblib.load(MODEL_PATH)
    feature_names = joblib.load(NAMES_PATH) # Load the exact "map"

    try:
        # Args: length, speed, time, alt_routes, score, weather, source
        r_len = float(sys.argv[1])
        speed = float(sys.argv[2])
        time = float(sys.argv[3])
        alts = float(sys.argv[4])
        score = float(sys.argv[5])
        weather = sys.argv[6].lower()
        source = sys.argv[7]
    except:
        print("Usage: python predict.py 772 92 501 2 5.7 cloudy Lagos")
        return

    # Build the input row using the saved feature names
    input_df = pd.DataFrame(0, index=[0], columns=feature_names)

    # Fill basic columns
    input_df["road_length_km"] = r_len
    input_df["average_speed_km_h"] = speed
    input_df["travel_time_min"] = time
    input_df["alternative_routes"] = alts
    input_df["suitability_score"] = score
    
    # Fill calculated columns
    input_df['speed_efficiency'] = speed / (r_len + 0.1)
    input_df['delay_factor'] = time / ((r_len / 100 * 60) + 1)

    # Fill One-Hot columns
    if f"w_{weather}" in input_df.columns: input_df[f"w_{weather}"] = 1
    if f"s_{source}" in input_df.columns: input_df[f"s_{source}"] = 1

    prediction = model.predict(input_df)
    mapping = {0: "Low", 1: "Medium", 2: "High"}
    print(f"RESULT: {mapping.get(prediction[0], prediction[0])}")

if __name__ == "__main__":
    predict()