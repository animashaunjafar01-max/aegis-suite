import pandas as pd

def create_features(df):
    # 1. Check if the dataset already has the hour column under a different name
    if 'transaction_hour' in df.columns and 'hour' not in df.columns:
        df['hour'] = df['transaction_hour']
        print("✅ Feature 'hour' mapped from 'transaction_hour'")
        
    # 2. If 'Time' exists (for other datasets), do the math
    elif 'Time' in df.columns:
        df['hour'] = (df['Time'] // 3600) % 24
        print("✅ Feature 'hour' calculated from 'Time'")
        
    # 3. Fallback: If no time data exists, default to 0 to avoid crashing the model
    elif 'hour' not in df.columns:
        df['hour'] = 0
        print("⚠️ Warning: No hour data found. Using default value 0.")

    return df