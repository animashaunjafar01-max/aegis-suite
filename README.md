# Aegis Suite

Three machine-learning projects for everyday infrastructure problems:

| System | Problem | Built with | Status |
|---|---|---|---|
| **Aegis Flow** | Road congestion on Nigerian routes | Django, scikit-learn, React, Leaflet | API and website run. The model needs better data |
| **Aegis Guard** | Card fraud detection | FastAPI, scikit-learn, React | Model trained. The API needs fixing |
| **Aegis Maintain** | Remaining life of jet engines (NASA C-MAPSS) | FastAPI, TensorFlow LSTM | Model trained. The API needs its database |

## Run Aegis Flow

Backend (Python 3.12):

```bash
cd "Intelligent Traffic Prediction System -- Aegis Flow/Backend"
python -m venv .venv
source .venv/bin/activate        # Windows: .venv\Scripts\activate
pip install -r requirements.txt
export DEBUG=true                # Windows PowerShell: $env:DEBUG="true"
python manage.py migrate
python manage.py create_traffic_admin <username>
python manage.py runserver
```

Website, in a second terminal:

```bash
cd "Intelligent Traffic Prediction System -- Aegis Flow/Frontend/frontend"
npm install
npm start
```

Run the backend tests with `python manage.py test`.

## Known issues

**Aegis Flow**
- The model scores about 36% in 5-fold cross-validation, the same as always
  guessing the most common class. The current data (895 rows) does not carry
  enough signal, so treat predictions as a demo.
- The website sends simulated speeds and travel times, not live traffic data.

**Aegis Guard**
- The API looks for `Models/fraud_model_*.pkl`, but the saved file is
  `models/fraud_model.pkl`, so the model does not load.
- The API expects the columns `Time`, `Amount` and `V1` to `V28`, but the model
  was trained on different ones, such as `transaction_hour`.
- The AI assistant page calls the AI provider directly from the browser without
  a key, so it cannot work. It needs a backend endpoint that keeps the key private.

**Aegis Maintain**
- The API reads `src/aegis_maintain.db`, which is not in the repository.
- Its training scripts contain file paths from one computer.

## Folders

- `End-to-end Fraud Detection -- Aegis Guard/`: fraud data, training code and API
- `Intelligent Traffic Prediction System -- Aegis Flow/`: traffic data, training code, API and website
- `Predictive Maintenance Systems --Aegis Maintain/`: engine data, training code and API
- `frontend/`: the Aegis Guard website
