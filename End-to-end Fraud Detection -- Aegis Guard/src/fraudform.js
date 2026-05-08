import React, { useState } from "react";
import { predictFraud } from "./api";

function FraudForm() {
  const [amount, setAmount] = useState("");
  const [result, setResult] = useState(null);

  const handleSubmit = async () => {
    const txn = {
      Time: 10000,
      Amount: parseFloat(amount),
      V1: 0.1, V2: -1.1 // dummy values for now
    };

    const res = await predictFraud(txn);
    setResult(res);
  };

  return (
    <div>
      <h2>Aegis Guard Fraud Checker</h2>
      <input
        type="number"
        placeholder="Transaction Amount"
        value={amount}
        onChange={(e) => setAmount(e.target.value)}
      />
      <button onClick={handleSubmit}>Check Fraud</button>

      {result && (
        <div>
          <p>Fraud: {result.fraud ? "Yes" : "No"}</p>
          <p>Risk Score: {result.risk_score}</p>
        </div>
      )}
    </div>
  );
}

export default FraudForm;