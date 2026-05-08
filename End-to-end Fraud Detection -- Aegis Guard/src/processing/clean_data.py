# src/processing/clean_data.py

import pandas as pd

def clean_data(df: pd.DataFrame) -> pd.DataFrame:
    print("📊 Current Columns in Dataset:", df.columns.tolist())
    """
    Cleans the dataset by checking missing values and data types.
    """
    df = df.drop_duplicates()
    df = df.fillna(0)
    return df