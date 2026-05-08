import sqlite3

conn = sqlite3.connect("aegis_maintain.db")
cursor = conn.cursor()

cursor.execute("""
CREATE TABLE IF NOT EXISTS engine_sensor_data (
    engine_id INTEGER,
    cycle INTEGER,
    setting1 REAL,
    setting2 REAL,
    setting3 REAL,
    s1 REAL,
    s2 REAL,
    s3 REAL,
    s4 REAL,
    s5 REAL,
    s6 REAL,
    s7 REAL,
    s8 REAL,
    s9 REAL,
    s10 REAL,
    s11 REAL,
    s12 REAL,
    s13 REAL,
    s14 REAL,
    s15 REAL,
    s16 REAL,
    s17 REAL,
    s18 REAL,
    s19 REAL,
    s20 REAL,
    s21 REAL
)
""")

conn.commit()
conn.close()
print("SQLite database and table created!")

#So the database and tbale is created, I would load the data their

import pandas as pd

# 1. Connect to SQLite
conn = sqlite3.connect("aegis_maintain.db")

# 2. Read CMAPSS dataset
File_path = r'C:\Users\Bae\Downloads\April Dump\Predictive Maintenance Systems --Aegis Maintain\Data\CMAPSSData\train_FD001.txt'
df = pd.read_csv(File_path, sep='\s+', header=None)

# 3. Assign column names
df.columns = [
    "engine_id", "cycle",
    "setting1", "setting2", "setting3",
    "s1","s2","s3","s4","s5","s6","s7","s8","s9","s10",
    "s11","s12","s13","s14","s15","s16","s17","s18","s19","s20","s21"
]

# 4. Insert into SQLite
df.to_sql("engine_sensor_data", conn, if_exists="append", index=False)

# 5. Verify row count
row_count = pd.read_sql("SELECT COUNT(*) AS count FROM engine_sensor_data", conn)
print(row_count)

conn.close()