import pandas as pd
import joblib
import os
from sklearn.preprocessing import LabelEncoder

BASE_DIR = os.environ.get(
    "DATA_DIR",
    os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "Data"),
)
input_path = os.path.join(BASE_DIR, "cleaned_traffic_data.csv")
output_path = os.path.join(BASE_DIR, "processed_features.csv")

def perform_engineering():
    df = pd.read_csv(input_path)

    # 1. Feature Math
    df['speed_efficiency'] = df['average_speed_km_h'] / (df['road_length_km'] + 0.1)
    df['delay_factor'] = df['travel_time_min'] / ((df['road_length_km'] / 100 * 60) + 1)

    # 2. Encoding
    df = pd.get_dummies(df, columns=['weather', 'source'], prefix=['w', 's'])
    
    le_cong = LabelEncoder()
    df["congestion_enc"] = le_cong.fit_transform(df["congestion_level"])
    joblib.dump(le_cong, os.path.join(BASE_DIR, "models", "target_encoder.pkl"))

    # 3. Select Features & SAVE THE NAMES
    # We drop columns we don't need for the model
    df_final = df.drop(['destination', 'congestion_level'], axis=1, errors='ignore')
    
    # Save the column names (excluding the target)
    features_only = df_final.drop("congestion_enc", axis=1).columns.tolist()
    joblib.dump(features_only, os.path.join(BASE_DIR, "models", "feature_names.joblib"))

    df_final.to_csv(output_path, index=False)
    print("✅ Step 2: Features Engineered & Map Saved.")

if __name__ == "__main__":
    perform_engineering()