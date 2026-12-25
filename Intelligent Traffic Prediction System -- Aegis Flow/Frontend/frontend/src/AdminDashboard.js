import React, { useState, useEffect } from "react";
import axios from "axios";
import { useNavigate } from "react-router-dom";

const API = process.env.REACT_APP_API_URL || "http://127.0.0.1:8000";

const authHeaders = () => ({
  Authorization: `Bearer ${localStorage.getItem("aegis_token")}`,
});

const congestionColor = (level = "") => {
  if (level.includes("High"))   return "#e74c3c";
  if (level.includes("Medium")) return "#f39c12";
  if (level.includes("Low"))    return "#27ae60";
  return "#888";
};

const card  = { background: "#1e2130", borderRadius: 12, padding: "20px 24px", marginBottom: 20 };
const label = { fontSize: 11, color: "#555", fontWeight: 600, textTransform: "uppercase", letterSpacing: 0.5, marginBottom: 12 };

function StatBox({ title, value, color }) {
  return (
    <div style={{ background: "#252840", borderRadius: 10, padding: "14px 16px", flex: 1, minWidth: 120 }}>
      <div style={{ fontSize: 10, color: "#555", marginBottom: 4 }}>{title}</div>
      <div style={{ fontSize: 15, fontWeight: 700, color: color || "#eee" }}>{value ?? "—"}</div>
    </div>
  );
}

// ── LOGIN SCREEN ──────────────────────────────────────────────────────────────

function LoginScreen({ onLogin }) {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [loading,  setLoading]  = useState(false);
  const [error,    setError]    = useState("");

  const handleLogin = async () => {
    if (!username || !password) {
      setError("Enter username and password");
      return;
    }
    setLoading(true);
    setError("");
    try {
      const res = await axios.post(`${API}/admin-login/`, { username, password });
      localStorage.setItem("aegis_token",    res.data.token);
      localStorage.setItem("aegis_username", res.data.username);
      onLogin(res.data.token, res.data.username);
    } catch (e) {
      setError(e.response?.data?.error || "Login failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{
      minHeight: "100vh", background: "#0f1117",
      display: "flex", alignItems: "center", justifyContent: "center",
      fontFamily: "sans-serif",
    }}>
      <div style={{
        background: "#1e2130", borderRadius: 16,
        padding: "40px 36px", width: 360,
      }}>
        <div style={{ fontSize: 22, fontWeight: 700, color: "#4fc3f7", marginBottom: 4 }}>
          Aegis Flow
        </div>
        <div style={{ fontSize: 13, color: "#555", marginBottom: 32 }}>
          Admin Dashboard Login
        </div>

        <div style={{ marginBottom: 14 }}>
          <div style={{ fontSize: 11, color: "#555", marginBottom: 5 }}>USERNAME</div>
          <input
            value={username}
            onChange={e => setUsername(e.target.value)}
            onKeyDown={e => e.key === "Enter" && handleLogin()}
            placeholder="admin"
            style={{
              width: "100%", padding: "10px 14px", background: "#252840",
              border: "1px solid #3a3d4a", color: "#eee",
              borderRadius: 8, fontSize: 13, boxSizing: "border-box",
            }}
          />
        </div>

        <div style={{ marginBottom: 20 }}>
          <div style={{ fontSize: 11, color: "#555", marginBottom: 5 }}>PASSWORD</div>
          <input
            type="password"
            value={password}
            onChange={e => setPassword(e.target.value)}
            onKeyDown={e => e.key === "Enter" && handleLogin()}
            placeholder="••••••••"
            style={{
              width: "100%", padding: "10px 14px", background: "#252840",
              border: "1px solid #3a3d4a", color: "#eee",
              borderRadius: 8, fontSize: 13, boxSizing: "border-box",
            }}
          />
        </div>

        {error && (
          <div style={{
            marginBottom: 14, padding: "8px 12px", borderRadius: 8,
            background: "#e74c3c18", color: "#e74c3c",
            borderLeft: "3px solid #e74c3c", fontSize: 12,
          }}>
            {error}
          </div>
        )}

        <button
          onClick={handleLogin}
          disabled={loading}
          style={{
            width: "100%", padding: "12px 0", borderRadius: 8,
            border: "none", background: loading ? "#2a2d3a" : "#4fc3f7",
            color: loading ? "#555" : "#000",
            fontWeight: 700, fontSize: 14, cursor: loading ? "not-allowed" : "pointer",
          }}
        >
          {loading ? "Signing in..." : "Sign In"}
        </button>

        <div style={{ marginTop: 16, fontSize: 11, color: "#444", textAlign: "center" }}>
          Default: admin / aegisflow2024
        </div>
      </div>
    </div>
  );
}

// ── MAIN DASHBOARD ────────────────────────────────────────────────────────────

export default function AdminDashboard() {
  const navigate = useNavigate();

  const [authed,   setAuthed]   = useState(false);
  const [username, setUsername] = useState("");

  const [modelInfo,      setModelInfo]      = useState(null);
  const [modelError,     setModelError]     = useState("");
  const [modelLoading,   setModelLoading]   = useState(true);
  const [stats,          setStats]          = useState(null);
  const [history,        setHistory]        = useState([]);

  const [uploadFile,     setUploadFile]     = useState(null);
  const [uploadLoading,  setUploadLoading]  = useState(false);
  const [uploadResult,   setUploadResult]   = useState(null);
  const [uploadOk,       setUploadOk]       = useState(false);

  const [retrainLoading, setRetrainLoading] = useState(false);
  const [retrainLog,     setRetrainLog]     = useState([]);

  // check existing session on mount
  useEffect(() => {
    const token = localStorage.getItem("aegis_token");
    const user  = localStorage.getItem("aegis_username");
    if (token && user) {
      axios.post(`${API}/admin-verify/`, { username: user, token })
        .then(() => { setAuthed(true); setUsername(user); })
        .catch(() => { localStorage.clear(); });
    }
  }, []);

  // load dashboard data when authed
  useEffect(() => {
    if (!authed) return;
    const load = async () => {
      try {
        const [mRes, sRes, hRes] = await Promise.all([
          axios.get(`${API}/admin-model/`, { headers: authHeaders() }),
          axios.get(`${API}/stats/`),
          axios.get(`${API}/history/`),
        ]);
        setModelInfo(mRes.data);
        setStats(sRes.data);
        setHistory(hRes.data.history || []);
      } catch {
        setModelError("Could not connect to Django backend.");
      } finally {
        setModelLoading(false);
      }
    };
    load();
    const timer = setInterval(load, 10000);
    return () => clearInterval(timer);
  }, [authed]);

  const handleLogin = (token, user) => {
    setAuthed(true);
    setUsername(user);
  };

  const handleLogout = () => {
    localStorage.removeItem("aegis_token");
    localStorage.removeItem("aegis_username");
    setAuthed(false);
    setUsername("");
  };

  const handleUpload = async () => {
    if (!uploadFile) return;
    setUploadLoading(true);
    setUploadResult(null);
    setUploadOk(false);
    try {
      const form = new FormData();
      form.append("file", uploadFile);
      const res = await axios.post(`${API}/admin-upload/`, form, {
        headers: { ...authHeaders(), "Content-Type": "multipart/form-data" },
      });
      setUploadResult(res.data.message || "Upload successful");
      setUploadOk(true);
    } catch (e) {
      setUploadResult(e.response?.data?.error || "Upload failed");
      setUploadOk(false);
    } finally {
      setUploadLoading(false);
    }
  };

  const handleRetrain = async () => {
    setRetrainLoading(true);
    setRetrainLog(["⏳ Starting pipeline..."]);
    try {
      const res = await axios.post(`${API}/admin-retrain/`, null, { headers: authHeaders() });
      setRetrainLog([...(res.data.log || []), "✅ Pipeline complete — model updated"]);
      const mRes = await axios.get(`${API}/admin-model/`, { headers: authHeaders() });
      setModelInfo(mRes.data);
    } catch (e) {
      const errLog = e.response?.data?.log || [];
      setRetrainLog([...errLog, `❌ ERROR: ${e.response?.data?.error || "Retraining failed"}`]);
    } finally {
      setRetrainLoading(false);
    }
  };

  if (!authed) return <LoginScreen onLogin={handleLogin} />;

  return (
    <div style={{ minHeight: "100vh", background: "#0f1117", color: "#e0e0e0", fontFamily: "sans-serif", fontSize: 13 }}>

      {/* navbar */}
      <div style={{
        background: "#12151f", padding: "0 32px",
        display: "flex", alignItems: "center", gap: 20,
        height: 56, borderBottom: "1px solid #1e2130",
        position: "sticky", top: 0, zIndex: 100,
      }}>
        <div style={{ fontSize: 17, fontWeight: 700, color: "#4fc3f7", letterSpacing: 1 }}>
          Aegis Flow
        </div>
        <div style={{ fontSize: 12, color: "#555" }}>/ Admin Dashboard</div>
        <div style={{ flex: 1 }} />
        <div style={{ fontSize: 12, color: "#555", marginRight: 8 }}>
          Signed in as <span style={{ color: "#4fc3f7" }}>{username}</span>
        </div>
        <button
          onClick={() => navigate("/")}
          style={{
            background: "#1e2130", border: "1px solid #2a2d3a",
            color: "#aaa", borderRadius: 8, padding: "7px 14px",
            fontSize: 12, cursor: "pointer", fontWeight: 600, marginRight: 8,
          }}
        >
          ← Back to Map
        </button>
        <button
          onClick={handleLogout}
          style={{
            background: "#e74c3c22", border: "1px solid #e74c3c44",
            color: "#e74c3c", borderRadius: 8, padding: "7px 14px",
            fontSize: 12, cursor: "pointer", fontWeight: 600,
          }}
        >
          Logout
        </button>
      </div>

      <div style={{ maxWidth: 1100, margin: "0 auto", padding: "28px 24px" }}>

        {/* model status */}
        <div style={card}>
          <div style={label}>Current Model Status</div>
          {modelLoading && <div style={{ color: "#555" }}>Loading model info...</div>}
          {!modelLoading && modelError && <div style={{ color: "#e74c3c" }}>{modelError}</div>}
          {!modelLoading && !modelError && modelInfo && (
            <>
              <div style={{ display: "flex", gap: 12, flexWrap: "wrap", marginBottom: 16 }}>
                <StatBox title="Model Type"    value={modelInfo.model_type} />
                <StatBox title="Last Trained"  value={modelInfo.last_trained} />
                <StatBox title="Training Rows" value={modelInfo.training_rows?.toLocaleString()} />
                <StatBox title="Features Used" value={modelInfo.feature_count} />
                <StatBox title="Model Size"    value={`${modelInfo.model_size_kb} KB`} />
              </div>
              {modelInfo.features?.length > 0 && (
                <div>
                  <div style={{ fontSize: 11, color: "#555", marginBottom: 8 }}>Features used:</div>
                  <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
                    {modelInfo.features.map(f => (
                      <span key={f} style={{
                        fontSize: 11, padding: "3px 10px", borderRadius: 20,
                        background: "#252840", color: "#4fc3f7",
                        border: "1px solid #4fc3f733",
                      }}>{f}</span>
                    ))}
                  </div>
                </div>
              )}
            </>
          )}
        </div>

        {/* upload + retrain */}
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 20, marginBottom: 20 }}>

          {/* upload */}
          <div style={{ ...card, marginBottom: 0 }}>
            <div style={label}>Upload New Dataset</div>
            <div style={{ fontSize: 12, color: "#666", marginBottom: 16, lineHeight: 1.7 }}>
              Upload a CSV to replace the current training dataset.
              Must match the original Nigerian traffic data column structure.
            </div>

            <label style={{
              display: "block", border: "2px dashed",
              borderColor: uploadFile ? "#27ae60" : "#2a2d3a",
              borderRadius: 10, padding: "24px 16px",
              textAlign: "center", cursor: "pointer",
              background: uploadFile ? "#27ae6008" : "transparent",
              marginBottom: 14, transition: "all 0.2s",
            }}>
              <input
                type="file" accept=".csv" style={{ display: "none" }}
                onChange={e => {
                  setUploadFile(e.target.files[0] || null);
                  setUploadResult(null);
                }}
              />
              <div style={{ fontSize: 28, marginBottom: 6 }}>📂</div>
              <div style={{ fontSize: 13, fontWeight: 600, color: uploadFile ? "#27ae60" : "#555" }}>
                {uploadFile ? uploadFile.name : "Click to select a CSV file"}
              </div>
              {uploadFile && (
                <div style={{ fontSize: 11, color: "#555", marginTop: 3 }}>
                  {(uploadFile.size / 1024).toFixed(1)} KB
                </div>
              )}
            </label>

            <button
              onClick={handleUpload}
              disabled={!uploadFile || uploadLoading}
              style={{
                width: "100%", padding: "11px 0", borderRadius: 8, border: "none",
                background: !uploadFile || uploadLoading ? "#2a2d3a" : "#4fc3f7",
                color: !uploadFile || uploadLoading ? "#555" : "#000",
                fontWeight: 700, fontSize: 13,
                cursor: !uploadFile || uploadLoading ? "not-allowed" : "pointer",
              }}
            >
              {uploadLoading ? "Uploading..." : "Upload Dataset"}
            </button>

            {uploadResult && (
              <div style={{
                marginTop: 12, padding: "10px 14px", borderRadius: 8, fontSize: 12,
                background: uploadOk ? "#27ae6018" : "#e74c3c18",
                color: uploadOk ? "#27ae60" : "#e74c3c",
                borderLeft: `3px solid ${uploadOk ? "#27ae60" : "#e74c3c"}`,
              }}>
                {uploadOk ? "✓ " : "✕ "}{uploadResult}
              </div>
            )}
          </div>

          {/* retrain */}
          <div style={{ ...card, marginBottom: 0 }}>
            <div style={label}>Retrain Model</div>
            <div style={{ fontSize: 12, color: "#666", marginBottom: 16, lineHeight: 1.7 }}>
              Runs the full ML pipeline: data cleaning → feature engineering → model training.
              This may take up to 2 minutes.
            </div>

            <div style={{ display: "flex", gap: 8, marginBottom: 16, flexWrap: "wrap" }}>
              {["1. Clean data", "2. Engineer features", "3. Train model"].map((step, i) => (
                <div key={i} style={{
                  fontSize: 11, padding: "5px 12px", borderRadius: 8,
                  background: "#252840", color: "#888",
                  border: retrainLoading && retrainLog.length - 1 === i
                    ? "1px solid #4fc3f7" : "1px solid transparent",
                }}>
                  {step}
                </div>
              ))}
            </div>

            <button
              onClick={handleRetrain}
              disabled={retrainLoading}
              style={{
                width: "100%", padding: "11px 0", borderRadius: 8, border: "none",
                background: retrainLoading ? "#2a2d3a" : "#f39c12",
                color: retrainLoading ? "#555" : "#000",
                fontWeight: 700, fontSize: 13,
                cursor: retrainLoading ? "not-allowed" : "pointer",
              }}
            >
              {retrainLoading ? "Training in progress..." : "Retrain Model Now"}
            </button>

            {retrainLog.length > 0 && (
              <div style={{
                marginTop: 12, background: "#0a0c12", borderRadius: 8,
                padding: "12px 16px", fontFamily: "monospace",
                fontSize: 12, maxHeight: 180, overflowY: "auto", lineHeight: 1.9,
              }}>
                {retrainLog.map((line, i) => (
                  <div key={i} style={{
                    color: line.includes("❌") ? "#e74c3c"
                          : line.includes("✅") ? "#27ae60"
                          : line.includes("⏳") ? "#f39c12"
                          : "#4fc3f7",
                  }}>
                    {line}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* live stats */}
        {stats && (
          <div style={card}>
            <div style={label}>Live System Stats</div>
            <div style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
              <StatBox title="Total Predictions"  value={stats.total_predictions}                color="#4fc3f7" />
              <StatBox title="Avg Speed"          value={`${stats.avg_speed_kmh} km/h`} />
              <StatBox title="High Congestion"    value={`${stats.high_congestion_pct}%`}        color="#e74c3c" />
              <StatBox title="Medium Congestion"  value={`${stats.medium_congestion_pct}%`}      color="#f39c12" />
              <StatBox title="Low / Clear"        value={`${stats.low_congestion_pct}%`}         color="#27ae60" />
              <StatBox title="Worst Road"         value={stats.worst_road}                       color="#e74c3c" />
              <StatBox title="Best Road"          value={stats.best_road}                        color="#27ae60" />
            </div>
          </div>
        )}

        {/* prediction log table */}
        <div style={card}>
          <div style={label}>Prediction Log ({history.length} records)</div>
          <div style={{ overflowX: "auto" }}>
            <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 12 }}>
              <thead>
                <tr style={{ borderBottom: "1px solid #252840" }}>
                  {["#", "Location", "Congestion", "Time", "Speed", "Travel Time", "Weather", "Forecast"].map(h => (
                    <th key={h} style={{
                      padding: "8px 12px", textAlign: "left",
                      color: "#555", fontWeight: 600, fontSize: 11,
                    }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {history.length === 0 && (
                  <tr>
                    <td colSpan={8} style={{ padding: "20px 12px", color: "#555", textAlign: "center" }}>
                      No predictions recorded yet. Click the map to generate data.
                    </td>
                  </tr>
                )}
                {history.map((h, i) => (
                  <tr key={h.id} style={{
                    borderBottom: "1px solid #1a1d27",
                    background: i % 2 === 0 ? "transparent" : "#1a1d2788",
                  }}>
                    <td style={{ padding: "8px 12px", color: "#555" }}>{h.id}</td>
                    <td style={{ padding: "8px 12px", fontWeight: 600 }}>{h.location}</td>
                    <td style={{ padding: "8px 12px" }}>
                      <span style={{
                        fontSize: 11, fontWeight: 700, padding: "2px 10px", borderRadius: 20,
                        background: `${congestionColor(h.level)}22`,
                        color: congestionColor(h.level),
                        border: `1px solid ${congestionColor(h.level)}55`,
                      }}>
                        {h.level}
                      </span>
                    </td>
                    <td style={{ padding: "8px 12px", color: "#888" }}>{h.time}</td>
                    <td style={{ padding: "8px 12px", color: "#888" }}>{h.speed} km/h</td>
                    <td style={{ padding: "8px 12px", color: "#888" }}>{h.travel_time} min</td>
                    <td style={{ padding: "8px 12px", color: "#888" }}>{h.weather}</td>
                    <td style={{ padding: "8px 12px", color: "#888" }}>{h.forecast}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

      </div>
    </div>
  );
}