# src/models/threshold.py

import numpy as np
from sklearn.metrics import precision_recall_curve

def find_best_threshold(model, X_test, y_test):
    """
    Finds threshold that balances precision and recall.
    """
    probs = model.predict_proba(X_test)[:, 1]
    precision, recall, thresholds = precision_recall_curve(y_test, probs)

    fscore = (2 * precision * recall) / (precision + recall + 1e-6)
    idx = np.argmax(fscore)

    best_threshold = thresholds[idx]
    return best_threshold