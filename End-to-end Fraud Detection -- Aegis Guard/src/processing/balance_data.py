from imblearn.over_sampling import SMOTE

def balance_dataset(X, y):
    # Ensure no strings remain
    if X.select_dtypes(include=['object']).columns.any():
        cols = X.select_dtypes(include=['object']).columns.tolist()
        raise ValueError(f"SMOTE failed! Columns are strings: {cols}")
    
    smote = SMOTE(random_state=42)
    # Correct assignment to avoid NameError
    X_resampled, y_resampled = smote.fit_resample(X, y)
    
    print(f"⚖️ Dataset balanced. New size: {len(X_resampled)}")
    return X_resampled, y_resampled