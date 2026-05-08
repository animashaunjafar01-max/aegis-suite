import requests

sample_txn = {
    "Time": 10000,
    "Amount": 250.0,
    "V1": 0.1,
    "V2": -1.2,
    # ... fill remaining
}

res = requests.post("http://127.0.0.1:8000/predict", json=sample_txn)
print(res.json())