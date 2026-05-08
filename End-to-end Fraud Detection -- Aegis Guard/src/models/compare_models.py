from xgboost import XGBClassifier
from sklearn.ensemble import RandomForestClassifier

def get_models():
    return {
        "RandomForest": RandomForestClassifier(n_estimators=150),
        "XGBoost": XGBClassifier(eval_metric="logloss")
    }
