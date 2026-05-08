import sqlite3
import pandas as pd
import numpy as np
from sklearn.preprocessing import MinMaxScaler
import joblib

# Load data
conn = sqlite3.connect(r"C:\Users\Bae\Downloads\April Dump\aegis_maintain.db")
df = pd.read_sql("SELECT * FROM engine_sensor_data", conn)
conn.close()

# Compute RUL
max_cycles = df.groupby('engine_id')['cycle'].max().reset_index()
max_cycles.columns = ['engine_id', 'max_cycle']
df = df.merge(max_cycles, on='engine_id')
df['RUL'] = df['max_cycle'] - df['cycle']
df['RUL'] = df['RUL'].clip(upper=125)
df.drop(columns=['max_cycle'], inplace=True)

# Drop low-info sensors
preferred_drop_cols = ['s1', 's5', 's10', 's16', 's18', 's19', 'fleet']
drop_cols = [col for col in preferred_drop_cols if col in df.columns]
if drop_cols:
    df.drop(columns=drop_cols, inplace=True)

# Define sensor columns
sensor_cols = [col for col in df.columns if col.startswith('s') or col.startswith('setting')]

# Normalize
scaler = MinMaxScaler()
df[sensor_cols] = scaler.fit_transform(df[sensor_cols])
import pickle
pickle.dump(scaler, open("scaler.pkl", "wb"))

print("Scaler saved. Exiting early.")
exit(0)

# Sort
df = df.sort_values(['engine_id', 'cycle'])

# Create sequences
SEQUENCE_LENGTH = 30

def create_sequences(data, seq_length):
    X, y = [], []
    for engine_id in data['engine_id'].unique():
        engine_data = data[data['engine_id'] == engine_id].reset_index(drop=True)
        for i in range(len(engine_data) - seq_length):
            X.append(engine_data.iloc[i:i+seq_length][sensor_cols].values)
            y.append(engine_data.iloc[i+seq_length]['RUL'])
    return np.array(X), np.array(y)

X, y = create_sequences(df, SEQUENCE_LENGTH)

print("X shape:", X.shape)
print("y shape:", y.shape)

np.save("X_train.npy", X)
np.save("y_train.npy", y)
print("Saved.")