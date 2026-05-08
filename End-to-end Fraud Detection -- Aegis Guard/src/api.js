import axios from "axios";

export const predictFraud = async (transaction) => {
  const response = await axios.post("http://127.0.0.1:8000/predict", transaction);
  return response.data;
};