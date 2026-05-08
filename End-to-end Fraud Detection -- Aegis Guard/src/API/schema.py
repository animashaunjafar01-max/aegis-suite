from pydantic import BaseModel

class Transaction(BaseModel):
    Time: float
    Amount: float
    V1: float
    V2: float
    # ... continue until V28    