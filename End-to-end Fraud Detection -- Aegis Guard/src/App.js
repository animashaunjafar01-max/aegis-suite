import { useState, useEffect, useCallback } from "react";
import axios from "axios";

const API_BASE = process.env.REACT_APP_API_URL || "http://127.0.0.1:8000";

const api = {
  health:  ()     => axios.get(`${API_BASE}/health`),
  predict: (txn)  => axios.post(`${API_BASE}/predict`, txn),
  history: ()     => axios.get(`${API_BASE}/history`),
  stats:   ()     => axios.get(`${API_BASE}/stats`),
};

const S = {
  app: {
    minHeight: "100vh",
    background: "linear-gradient(135deg, #0f0c29, #302b63, #24243e)",
    fontFamily: "'Segoe UI', sans-serif",
    color: "#e0e0e0",
  },
  nav: {
    background: "rgba(255,255,255,0.05)",
    backdropFilter: "blur(10px)",
    borderBottom: "1px solid rgba(255,255,255,0.1)",
    padding: "0 32px",
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    height: 64,
    position: "sticky",
    top: 0,
    zIndex: 100,
  },
  logo: {
    fontSize: 22,
    fontWeight: 800,
    background: "linear-gradient(90deg, #667eea, #f64f59)",
    WebkitBackgroundClip: "text",
    WebkitTextFillColor: "transparent",
  },
  navLinks: { display: "flex", gap: 8 },
  navBtn: (active) => ({
    padding: "8px 18px",
    borderRadius: 20,
    border: "none",
    cursor: "pointer",
    fontWeight: 600,
    fontSize: 14,
    background: active ? "linear-gradient(135deg,#667eea,#764ba2)" : "transparent",
    color: active ? "#fff" : "#aaa",
    transition: "all 0.2s",
  }),
  page: { padding: 32, maxWidth: 1300, margin: "0 auto" },
  grid: (cols) => ({
    display: "grid",
    gridTemplateColumns: `repeat(${cols}, 1fr)`,
    gap: 24,
    marginBottom: 32,
  }),
  card: {
    background: "rgba(255,255,255,0.07)",
    border: "1px solid rgba(255,255,255,0.1)",
    borderRadius: 16,
    padding: 24,
    backdropFilter: "blur(6px)",
  },
  statCard: (color) => ({
    background: `linear-gradient(135deg, ${color}22, ${color}11)`,
    border: `1px solid ${color}44`,
    borderRadius: 16,
    padding: 24,
    textAlign: "center",
  }),
  statNum: { fontSize: 40, fontWeight: 800, marginBottom: 4 },
  statLabel: { fontSize: 14, color: "#aaa", fontWeight: 500 },
  h2: { fontSize: 22, fontWeight: 700, marginBottom: 20, color: "#fff" },
  h3: { fontSize: 16, fontWeight: 600, marginBottom: 12, color: "#ccc" },
  input: {
    width: "100%",
    padding: "12px 16px",
    borderRadius: 10,
    border: "1px solid rgba(255,255,255,0.15)",
    background: "rgba(255,255,255,0.05)",
    color: "#e0e0e0",
    fontSize: 15,
    outline: "none",
    boxSizing: "border-box",
    marginBottom: 12,
  },
  btn: (color = "#667eea") => ({
    padding: "12px 28px",
    borderRadius: 25,
    border: "none",
    background: `linear-gradient(135deg, ${color}, #764ba2)`,
    color: "#fff",
    fontWeight: 700,
    fontSize: 15,
    cursor: "pointer",
    transition: "all 0.2s",
  }),
  badge: (type) => {
    const colors = {
      fraud:  { bg: "#f64f5922", color: "#f64f59", border: "#f64f5944" },
      safe:   { bg: "#28a74522", color: "#28a745", border: "#28a74544" },
      warn:   { bg: "#ffc10722", color: "#ffc107", border: "#ffc10744" },
    };
    const c = colors[type] || colors.safe;
    return {
      display: "inline-block",
      padding: "4px 12px",
      borderRadius: 12,
      fontSize: 12,
      fontWeight: 700,
      background: c.bg,
      color: c.color,
      border: `1px solid ${c.border}`,
    };
  },
  table: { width: "100%", borderCollapse: "collapse" },
  th: {
    padding: "12px 16px",
    textAlign: "left",
    fontSize: 13,
    fontWeight: 600,
    color: "#888",
    borderBottom: "1px solid rgba(255,255,255,0.08)",
  },
  td: {
    padding: "14px 16px",
    fontSize: 14,
    borderBottom: "1px solid rgba(255,255,255,0.05)",
  },
  alert: (type) => ({
    padding: "14px 20px",
    borderRadius: 10,
    marginBottom: 12,
    background: type === "error" ? "#f64f5920" : type === "success" ? "#28a74520" : "#667eea20",
    border: `1px solid ${type === "error" ? "#f64f5944" : type === "success" ? "#28a74544" : "#667eea44"}`,
    color: type === "error" ? "#f64f59" : type === "success" ? "#28a745" : "#667eea",
    fontSize: 14,
    fontWeight: 500,
  }),
  label: { fontSize: 13, color: "#888", marginBottom: 6, display: "block" },
};

const DUMMY_V = { V1:-1.36,V2:0.97,V3:1.21,V4:0.38,V5:-0.39,V6:0.46,V7:0.24,
  V8:0.1,V9:0.36,V10:0.09,V11:-0.55,V12:-0.62,V13:-0.99,V14:-0.31,V15:1.47,
  V16:-0.47,V17:0.21,V18:0.03,V19:0.40,V20:0.25,V21:-0.02,V22:0.28,V23:-0.11,
  V24:0.07,V25:0.13,V26:-0.19,V27:0.13,V28:-0.02 };

function OverviewPage({ stats, history, apiStatus }) {
  const recentFraud = history.filter(t => t.fraud === 1).slice(0, 5);
  const riskBuckets = { low: 0, medium: 0, high: 0 };
  history.forEach(t => {
    if (t.risk_score < 0.3) riskBuckets.low++;
    else if (t.risk_score < 0.7) riskBuckets.medium++;
    else riskBuckets.high++;
  });

  return (
    <div style={S.page}>
      <div style={{ ...S.alert(apiStatus ? "success" : "error"), marginBottom: 24 }}>
        {apiStatus ? "✅ API connected — model loaded and ready" : "⚠️ Cannot reach API. Is FastAPI running on port 8000?"}
      </div>
      <div style={S.grid(4)}>
        {[
          { label: "Total Transactions", value: stats.total, color: "#667eea" },
          { label: "Fraud Detected", value: stats.fraud_count, color: "#f64f59" },
          { label: "Safe Transactions", value: stats.total - stats.fraud_count, color: "#28a745" },
          { label: "Fraud Rate", value: `${stats.fraud_rate ?? 0}%`, color: "#ffc107" },
        ].map(s => (
          <div key={s.label} style={S.statCard(s.color)}>
            <div style={{ ...S.statNum, color: s.color }}>{s.value}</div>
            <div style={S.statLabel}>{s.label}</div>
          </div>
        ))}
      </div>
      <div style={S.grid(2)}>
        <div style={S.card}>
          <div style={S.h3}>Risk Distribution</div>
          {[
            { label: "Low Risk (< 30%)", value: riskBuckets.low, color: "#28a745" },
            { label: "Medium Risk (30–70%)", value: riskBuckets.medium, color: "#ffc107" },
            { label: "High Risk (> 70%)", value: riskBuckets.high, color: "#f64f59" },
          ].map(b => {
            const pct = history.length ? Math.round((b.value / history.length) * 100) : 0;
            return (
              <div key={b.label} style={{ marginBottom: 14 }}>
                <div style={{ display: "flex", justifyContent: "space-between", fontSize: 13, marginBottom: 6 }}>
                  <span style={{ color: "#ccc" }}>{b.label}</span>
                  <span style={{ color: b.color, fontWeight: 700 }}>{b.value} ({pct}%)</span>
                </div>
                <div style={{ height: 8, borderRadius: 4, background: "rgba(255,255,255,0.08)" }}>
                  <div style={{ height: "100%", width: `${pct}%`, borderRadius: 4, background: b.color, transition: "width 0.5s" }} />
                </div>
              </div>
            );
          })}
        </div>
        <div style={S.card}>
          <div style={S.h3}>Recent Fraud Alerts</div>
          {recentFraud.length === 0 ? (
            <div style={{ color: "#888", fontSize: 14 }}>No fraud detected yet.</div>
          ) : (
            recentFraud.map((t, i) => (
              <div key={i} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "10px 0", borderBottom: "1px solid rgba(255,255,255,0.06)" }}>
                <span style={{ fontSize: 14, color: "#ccc" }}>₦{t.amount?.toFixed(2)}</span>
                <span style={{ fontSize: 12, color: "#f64f59", fontWeight: 700 }}>Score: {(t.risk_score * 100).toFixed(1)}%</span>
                <span style={S.badge("fraud")}>FRAUD</span>
              </div>
            ))
          )}
        </div>
      </div>
      <div style={S.card}>
        <div style={S.h2}>Recent Transactions</div>
        <table style={S.table}>
          <thead>
            <tr>{["#","Amount","Risk Score","Result","Time"].map(h => <th key={h} style={S.th}>{h}</th>)}</tr>
          </thead>
          <tbody>
            {history.slice(0, 10).map((t, i) => (
              <tr key={i}>
                <td style={S.td}>{i + 1}</td>
                <td style={S.td}>₦{t.amount?.toFixed(2)}</td>
                <td style={S.td}>
                  <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                    <div style={{ flex: 1, height: 6, borderRadius: 3, background: "rgba(255,255,255,0.08)" }}>
                      <div style={{ height: "100%", width: `${(t.risk_score * 100).toFixed(0)}%`, borderRadius: 3, background: t.risk_score > 0.7 ? "#f64f59" : t.risk_score > 0.3 ? "#ffc107" : "#28a745" }} />
                    </div>
                    <span style={{ fontSize: 12, color: "#aaa", minWidth: 36 }}>{(t.risk_score * 100).toFixed(1)}%</span>
                  </div>
                </td>
                <td style={S.td}><span style={S.badge(t.fraud ? "fraud" : "safe")}>{t.fraud ? "FRAUD" : "SAFE"}</span></td>
                <td style={{ ...S.td, color: "#888", fontSize: 12 }}>{new Date().toLocaleTimeString()}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {history.length === 0 && <div style={{ color: "#888", fontSize: 14, padding: "20px 0" }}>No transactions yet. Use the Checker tab.</div>}
      </div>
    </div>
  );
}

function CheckerPage({ onResult }) {
  const [amount, setAmount]   = useState("");
  const [time, setTime]       = useState("50000");
  const [loading, setLoading] = useState(false);
  const [result, setResult]   = useState(null);
  const [error, setError]     = useState("");

  const check = async () => {
    if (!amount || isNaN(parseFloat(amount))) { setError("Enter a valid amount."); return; }
    setLoading(true); setError(""); setResult(null);
    try {
      const txn = { Time: parseFloat(time), Amount: parseFloat(amount), ...DUMMY_V };
      const res = await api.predict(txn);
      setResult(res.data);
      onResult(res.data, parseFloat(amount));
    } catch (e) {
      setError("API error: " + (e.response?.data?.detail || e.message));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={S.page}>
      <div style={S.h2}>Transaction Fraud Checker</div>
      <div style={S.grid(2)}>
        <div style={S.card}>
          <div style={S.h3}>Transaction Details</div>
          <label style={S.label}>Transaction Amount (₦)</label>
          <input style={S.input} type="number" placeholder="e.g. 250.00" value={amount} onChange={e => setAmount(e.target.value)} />
          <label style={S.label}>Time (seconds from first transaction)</label>
          <input style={S.input} type="number" placeholder="e.g. 50000" value={time} onChange={e => setTime(e.target.value)} />
          {error && <div style={S.alert("error")}>{error}</div>}
          <button style={S.btn()} onClick={check} disabled={loading}>
            {loading ? "Analysing..." : "🔍 Check Transaction"}
          </button>
        </div>
        <div style={{ ...S.card, display: "flex", flexDirection: "column", justifyContent: "center", alignItems: "center", minHeight: 250 }}>
          {!result ? (
            <div style={{ color: "#888", fontSize: 15 }}>Submit a transaction to see the result.</div>
          ) : (
            <>
              <div style={{ fontSize: 64, marginBottom: 16 }}>{result.fraud ? "🚨" : "✅"}</div>
              <div style={{ fontSize: 28, fontWeight: 800, color: result.fraud ? "#f64f59" : "#28a745", marginBottom: 8 }}>
                {result.fraud ? "FRAUD DETECTED" : "TRANSACTION SAFE"}
              </div>
              <div style={{ fontSize: 16, color: "#aaa", marginBottom: 20 }}>
                Risk Score: <strong style={{ color: result.fraud ? "#f64f59" : "#28a745" }}>{(result.risk_score * 100).toFixed(2)}%</strong>
              </div>
              <div style={{ width: "100%", height: 12, borderRadius: 6, background: "rgba(255,255,255,0.08)", overflow: "hidden" }}>
                <div style={{ height: "100%", width: `${(result.risk_score * 100).toFixed(0)}%`, borderRadius: 6, background: result.risk_score > 0.7 ? "#f64f59" : result.risk_score > 0.3 ? "#ffc107" : "#28a745", transition: "width 0.8s" }} />
              </div>
              <div style={{ marginTop: 20, padding: "12px 24px", borderRadius: 12, background: result.fraud ? "#f64f5912" : "#28a74512", border: `1px solid ${result.fraud ? "#f64f5930" : "#28a74530"}`, fontSize: 13, color: "#aaa", textAlign: "center" }}>
                {result.fraud ? "⚠️ This transaction has been flagged. Consider contacting the cardholder." : "✔ This transaction appears legitimate based on the model's analysis."}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

function AnalyticsPage({ history, stats }) {
  const buckets = [0, 10, 20, 30, 40, 50, 60, 70, 80, 90, 100];
  const dist = buckets.slice(0, -1).map((b, i) => ({
    label: `${b}–${buckets[i + 1]}%`,
    count: history.filter(t => t.risk_score * 100 >= b && t.risk_score * 100 < buckets[i + 1]).length,
  }));
  const maxCount = Math.max(...dist.map(d => d.count), 1);

  return (
    <div style={S.page}>
      <div style={S.h2}>Analytics</div>
      <div style={S.grid(3)}>
        {[
          { label: "Avg Risk Score", value: history.length ? (history.reduce((a, t) => a + t.risk_score, 0) / history.length * 100).toFixed(1) + "%" : "—", color: "#667eea" },
          { label: "Highest Risk", value: history.length ? (Math.max(...history.map(t => t.risk_score)) * 100).toFixed(1) + "%" : "—", color: "#f64f59" },
          { label: "Fraud Rate", value: stats.fraud_rate + "%", color: "#ffc107" },
        ].map(s => (
          <div key={s.label} style={S.statCard(s.color)}>
            <div style={{ ...S.statNum, color: s.color, fontSize: 32 }}>{s.value}</div>
            <div style={S.statLabel}>{s.label}</div>
          </div>
        ))}
      </div>
      <div style={S.card}>
        <div style={S.h3}>Risk Score Distribution</div>
        <div style={{ display: "flex", alignItems: "flex-end", gap: 6, height: 180, padding: "10px 0" }}>
          {dist.map(d => (
            <div key={d.label} style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", gap: 4 }}>
              <span style={{ fontSize: 10, color: "#888" }}>{d.count}</span>
              <div style={{ width: "100%", height: `${(d.count / maxCount) * 140}px`, minHeight: 4, borderRadius: "4px 4px 0 0", background: "linear-gradient(180deg, #667eea, #764ba2)", transition: "height 0.5s" }} />
              <span style={{ fontSize: 9, color: "#888", writingMode: "vertical-rl", transform: "rotate(180deg)" }}>{d.label}</span>
            </div>
          ))}
        </div>
        {history.length === 0 && <div style={{ color: "#888", fontSize: 13 }}>Run some transactions to see distribution.</div>}
      </div>
      <div style={S.card}>
        <div style={S.h3}>Full Transaction Log</div>
        <table style={S.table}>
          <thead>
            <tr>{["#","Amount","Risk Score","Verdict"].map(h => <th key={h} style={S.th}>{h}</th>)}</tr>
          </thead>
          <tbody>
            {history.map((t, i) => (
              <tr key={i}>
                <td style={{ ...S.td, color: "#888" }}>{i + 1}</td>
                <td style={S.td}>₦{t.amount?.toFixed(2)}</td>
                <td style={{ ...S.td, color: t.risk_score > 0.7 ? "#f64f59" : t.risk_score > 0.3 ? "#ffc107" : "#28a745", fontWeight: 600 }}>{(t.risk_score * 100).toFixed(2)}%</td>
                <td style={S.td}><span style={S.badge(t.fraud ? "fraud" : "safe")}>{t.fraud ? "FRAUD" : "SAFE"}</span></td>
              </tr>
            ))}
          </tbody>
        </table>
        {history.length === 0 && <div style={{ color: "#888", fontSize: 14, padding: "16px 0" }}>No data yet.</div>}
      </div>
    </div>
  );
}

function AIAssistantPage({ stats, history }) {
  const [messages, setMessages] = useState([
    { role: "assistant", text: "Hi! I'm the Aegis Guard AI assistant. Ask me anything about fraud patterns, risk analysis, or how the system works." }
  ]);
  const [input, setInput]     = useState("");
  const [loading, setLoading] = useState(false);

  const context = `You are Aegis Guard, an AI fraud detection assistant. Current stats: ${stats.total} transactions analysed, ${stats.fraud_count} fraud cases, ${stats.fraud_rate}% fraud rate. Answer questions about fraud detection, the current stats, and financial security. Be concise and helpful.`;

  const send = async () => {
    if (!input.trim()) return;
    const userMsg = input.trim();
    setInput("");
    setMessages(m => [...m, { role: "user", text: userMsg }]);
    setLoading(true);
    try {
      const res = await fetch("https://api.anthropic.com/v1/messages", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          model: "claude-sonnet-4-20250514",
          max_tokens: 1000,
          system: context,
          messages: [{ role: "user", content: userMsg }],
        }),
      });
      const data = await res.json();
      const reply = data.content?.[0]?.text || "Sorry, I couldn't get a response.";
      setMessages(m => [...m, { role: "assistant", text: reply }]);
    } catch {
      setMessages(m => [...m, { role: "assistant", text: "Error connecting to AI. Check your connection." }]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={S.page}>
      <div style={S.h2}>AI Assistant</div>
      <div style={{ ...S.card, display: "flex", flexDirection: "column", height: 520 }}>
        <div style={{ flex: 1, overflowY: "auto", marginBottom: 16, display: "flex", flexDirection: "column", gap: 12 }}>
          {messages.map((m, i) => (
            <div key={i} style={{ display: "flex", justifyContent: m.role === "user" ? "flex-end" : "flex-start" }}>
              <div style={{
                maxWidth: "75%", padding: "12px 16px",
                borderRadius: m.role === "user" ? "16px 16px 4px 16px" : "16px 16px 16px 4px",
                background: m.role === "user" ? "linear-gradient(135deg,#667eea,#764ba2)" : "rgba(255,255,255,0.07)",
                fontSize: 14, lineHeight: 1.6, color: "#e0e0e0",
              }}>
                {m.text}
              </div>
            </div>
          ))}
          {loading && (
            <div style={{ display: "flex", justifyContent: "flex-start" }}>
              <div style={{ padding: "12px 16px", borderRadius: "16px 16px 16px 4px", background: "rgba(255,255,255,0.07)", fontSize: 14, color: "#888" }}>
                Thinking...
              </div>
            </div>
          )}
        </div>
        <div style={{ display: "flex", gap: 10 }}>
          <input
            style={{ ...S.input, marginBottom: 0, flex: 1 }}
            placeholder="Ask about fraud patterns, risk scores, how the model works..."
            value={input}
            onChange={e => setInput(e.target.value)}
            onKeyDown={e => e.key === "Enter" && send()}
          />
          <button style={S.btn()} onClick={send} disabled={loading}>Send</button>
        </div>
      </div>
    </div>
  );
}

function SettingsPage({ apiStatus }) {
  const [apiUrl, setApiUrl] = useState(localStorage.getItem("ag_api") || API_BASE);
  const [saved, setSaved]   = useState(false);

  const save = () => {
    localStorage.setItem("ag_api", apiUrl);
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  return (
    <div style={S.page}>
      <div style={S.h2}>Settings</div>
      <div style={S.grid(2)}>
        <div style={S.card}>
          <div style={S.h3}>API Configuration</div>
          <label style={S.label}>API Base URL</label>
          <input style={S.input} value={apiUrl} onChange={e => setApiUrl(e.target.value)} />
          <div style={{ ...S.alert(apiStatus ? "success" : "error"), marginBottom: 16 }}>
            Status: {apiStatus ? "✅ Connected" : "❌ Disconnected"}
          </div>
          <button style={S.btn()} onClick={save}>{saved ? "✅ Saved!" : "Save Settings"}</button>
        </div>
        <div style={S.card}>
          <div style={S.h3}>About Aegis Guard</div>
          <p style={{ fontSize: 14, color: "#aaa", lineHeight: 1.7 }}>
            Aegis Guard is an AI-powered fraud detection system built on a Random Forest / XGBoost ensemble trained on real credit card transaction data. It provides real-time fraud scoring with a calibrated probability threshold.
          </p>
          <div style={{ marginTop: 16 }}>
            {[["Model","Random Forest + XGBoost"],["Dataset","Credit Card Fraud (10k)"],["Backend","FastAPI"],["Frontend","React"]].map(([k,v]) => (
              <div key={k} style={{ display: "flex", justifyContent: "space-between", padding: "8px 0", borderBottom: "1px solid rgba(255,255,255,0.06)", fontSize: 13 }}>
                <span style={{ color: "#888" }}>{k}</span>
                <span style={{ color: "#ccc", fontWeight: 600 }}>{v}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

export default function App() {
  const [page, setPage]           = useState("overview");
  const [stats, setStats]         = useState({ total: 0, fraud_count: 0, fraud_rate: 0 });
  const [history, setHistory]     = useState([]);
  const [apiStatus, setApiStatus] = useState(false);

  const refresh = useCallback(async () => {
    try {
      const [h, s] = await Promise.all([api.history(), api.stats()]);
      setHistory(h.data.transactions || []);
      setStats(s.data);
      setApiStatus(true);
    } catch {
      setApiStatus(false);
    }
  }, []);

  useEffect(() => {
    refresh();
    const t = setInterval(refresh, 15000);
    return () => clearInterval(t);
  }, [refresh]);

  const handleResult = (result, amount) => {
    setHistory(prev => [{ ...result, amount }, ...prev].slice(0, 50));
    setStats(prev => {
      const total = prev.total + 1;
      const fraud_count = prev.fraud_count + result.fraud;
      return { total, fraud_count, fraud_rate: ((fraud_count / total) * 100).toFixed(2) };
    });
  };

  const pages  = ["overview", "checker", "analytics", "assistant", "settings"];
  const labels = { overview: "📊 Overview", checker: "🔍 Checker", analytics: "📈 Analytics", assistant: "🤖 AI Assistant", settings: "⚙️ Settings" };

  return (
    <div style={S.app}>
      <nav style={S.nav}>
        <div style={S.logo}>🛡 Aegis Guard</div>
        <div style={S.navLinks}>
          {pages.map(p => (
            <button key={p} style={S.navBtn(page === p)} onClick={() => setPage(p)}>{labels[p]}</button>
          ))}
        </div>
        <div style={{ fontSize: 12, color: apiStatus ? "#28a745" : "#f64f59", fontWeight: 600 }}>
          {apiStatus ? "● LIVE" : "● OFFLINE"}
        </div>
      </nav>
      {page === "overview"   && <OverviewPage stats={stats} history={history} apiStatus={apiStatus} />}
      {page === "checker"    && <CheckerPage onResult={handleResult} />}
      {page === "analytics"  && <AnalyticsPage history={history} stats={stats} />}
      {page === "assistant"  && <AIAssistantPage stats={stats} history={history} />}
      {page === "settings"   && <SettingsPage apiStatus={apiStatus} />}
    </div>
  );
}