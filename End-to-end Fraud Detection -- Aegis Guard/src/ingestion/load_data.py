# src/ingestion/load_data.py

import pandas as pd

def load_raw_data(path: str) -> pd.DataFrame:
    """
    Loads the raw credit card fraud dataset from CSV.

    Parameters:
        path (str): Path to the CSV file.

    Returns:
        pd.DataFrame: Loaded dataset.
    """
    df = pd.read_csv(path)
    return df