import pandas as pd
import os

BASE_DIR = os.environ.get(
    "DATA_DIR",
    os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "Data"),
)
raw_path = os.path.join(BASE_DIR, "nigeria_traffic_data.csv")
output_path = os.path.join(BASE_DIR, "cleaned_traffic_data.csv")

def clean_data():
    df = pd.read_csv(raw_path)
    df.columns = df.columns.str.strip().str.lower().str.replace(" ", "_").str.replace("(", "").str.replace(")", "").str.replace("/", "_")
    df = df.drop_duplicates().dropna()
    df["weather"] = df["weather"].str.lower().str.strip()
    df["congestion_level"] = df["congestion_level"].str.lower().str.strip()
    df.to_csv(output_path, index=False)
    print("✅ Step 1: Data Cleaned.")

if __name__ == "__main__":
    clean_data()