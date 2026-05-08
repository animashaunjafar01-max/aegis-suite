import { useState, useEffect, useRef, useCallback } from "react";
import './App.css';
import axios from "axios";
import {
  LineChart, Line, BarChart, Bar, AreaChart, Area,
  XAxis, YAxis, Tooltip, ResponsiveContainer,
  RadialBarChart, RadialBar, PieChart, Pie, Cell
} from "recharts";

const API = "http://127.0.0.1:8000";

function genFeatures() {
  const f = {};
  for (let i = 1; i <= 28; i++)
    f[`V${i}`] = parseFloat((Math.random() * 6 - 3).toFixed(4));
  return f;
}

function fmtTime(s) {
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  return `${String(h).padStart(2,"0")}:${String(m).padStart(2,"0")}`;
}

const TT = {
  background: "#0a0f1e",
  border: "1px solid rgba(56,189,248,0.2)",
  borderRadius: 8,
  fontSize: 12,
  color: "#e2e8f0"
};

// ── Particles ─────────────────────────────────────────────────────────────────
function Particles() {
  const ref = useRef(null);
  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas.getContext("2d");
    let W = canvas.width = window.innerWidth;
    let H = canvas.height = window.innerHeight;
    const pts = Array.from({ length: 50 }, () => ({
      x: Math.random() * W, y: Math.random() * H,
      vx: (Math.random() - 0.5) * 0.25,
      vy: (Math.random() - 0.5) * 0.25,
      r: Math.random() * 1.2 + 0.4,
    }));
    let raf;
    function draw() {
      ctx.clearRect(0, 0, W, H);
      pts.forEach(p => {
        p.x += p.vx; p.y += p.vy;
        if (p.x < 0 || p.x > W) p.vx *= -1;
        if (p.y < 0 || p.y > H) p.vy *= -1;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fillStyle = "rgba(56,189,248,0.18)";
        ctx.fill();
      });
      pts.forEach((a, i) => pts.slice(i + 1).forEach(b => {
        const d = Math.hypot(a.x - b.x, a.y - b.y);
        if (d < 100) {
          ctx.beginPath();
          ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y);
          ctx.strokeStyle = `rgba(56,189,248,${0.08 * (1 - d / 100)})`;
          ctx.lineWidth = 0.5; ctx.stroke();
        }
      }));
      raf = requestAnimationFrame(draw);
    }
    draw();
    const onResize = () => { W = canvas.width = window.innerWidth; H = canvas.height = window.innerHeight; };
    window.addEventListener("resize", onResize);
    return () => { cancelAnimationFrame(raf); window.removeEventListener("resize", onResize); };
  }, []);
  return <canvas ref={ref} style={{ position:"fixed", top:0, left:0, zIndex:0, pointerEvents:"none" }} />;
}

// ── Sidebar ───────────────────────────────────────────────────────────────────
const NAV = [
  { id:"dashboard", label:"Dashboard",    emoji:"📊" },
  { id:"checker",   label:"Tx Checker",   emoji:"🔍" },
  { id:"analytics", label:"Analytics",    emoji:"📈" },
  { id:"chatbot",   label:"AI Assistant", emoji:"🤖" },
  { id:"settings",  label:"Settings",     emoji:"⚙️"  },
];

function Sidebar({ page, setPage, collapsed, setCollapsed }) {
  return (
    <aside className={`sidebar${collapsed ? " collapsed" : ""}`}>
      {/* Logo */}
      <div className="sidebar-logo" onClick={() => setCollapsed(!collapsed)}>
        <div className="logo-shield">AG</div>
        {!collapsed && (
          <div className="logo-text-wrap">
            <span className="logo-main">AEGIS</span>
            <span className="logo-sub">GUARD</span>
          </div>
        )}
        {!collapsed && (
          <div className="logo-collapse">{collapsed ? "›" : "‹"}</div>
        )}
      </div>

      {/* Section label */}
      {!collapsed && <div className="nav-section-label">NAVIGATION</div>}

      {/* Nav items */}
      <nav>
        {NAV.map(n => (
          <button
            key={n.id}
            className={`nav-btn${page === n.id ? " active" : ""}`}
            onClick={() => setPage(n.id)}
          >
            <span className="nav-emoji">{n.emoji}</span>
            {!collapsed && <span className="nav-label">{n.label}</span>}
            {page === n.id && <span className="nav-active-bar" />}
          </button>
        ))}
      </nav>

      {/* Bottom status */}
      <div className="sidebar-footer">
        <div className="api-status-pill">
          <span className="pulse-dot" />
          {!collapsed && <span>API ONLINE</span>}
        </div>
        {!collapsed && (
          <div className="sidebar-version">v1.0.0</div>
        )}
      </div>
    </aside>
  );
}

// ── Stat Card ─────────────────────────────────────────────────────────────────
function StatCard({ label, value, sub, accent, icon }) {
  return (
    <div className="stat-card" style={accent ? { borderTopColor: accent } : {}}>
      <div className="stat-top">
        {icon && <span style={{ fontSize:20 }}>{icon}</span>}
        <p className="stat-label">{label}</p>
      </div>
      <p className="stat-value" style={accent ? { color: accent } : {}}>{value}</p>
      {sub && <p className="stat-sub">{sub}</p>}
    </div>
  );
}

// ── Risk Gauge ────────────────────────────────────────────────────────────────
function RiskGauge({ score }) {
  const pct   = Math.round(score * 100);
  const color = pct > 70 ? "#ef4444" : pct > 40 ? "#f59e0b" : "#10b981";
  const data  = [
    { value: pct,       fill: color },
    { value: 100 - pct, fill: "rgba(255,255,255,0.04)" },
  ];
  return (
    <div style={{ position:"relative", width:170, height:95, margin:"0 auto" }}>
      <RadialBarChart
        width={170} height={170} cx={85} cy={105}
        innerRadius={58} outerRadius={82}
        startAngle={180} endAngle={0} data={data}
      >
        <RadialBar dataKey="value" cornerRadius={5} background={false} />
      </RadialBarChart>
      <div style={{ position:"absolute", bottom:6, left:0, right:0, textAlign:"center" }}>
        <div style={{ fontSize:28, fontWeight:700, color, fontFamily:"'Space Mono',monospace", lineHeight:1 }}>
          {pct}%
        </div>
        <div style={{ fontSize:9, color:"rgba(255,255,255,0.3)", letterSpacing:2, marginTop:3 }}>
          RISK SCORE
        </div>
      </div>
    </div>
  );
}

// ══════════════════════════════════════════════════════════════════════════════
// PAGE — DASHBOARD
// ══════════════════════════════════════════════════════════════════════════════
function PageDashboard({ history, stats, apiOk }) {
  const chartData = history.slice(-20).map((t, i) => ({
    n:    `#${i + 1}`,
    risk: Math.round(t.risk_score * 100),
    amt:  Math.round(t.amount),
  }));

  const hourData = Array.from({ length: 8 }, (_, i) => ({
    h:     `${String(i * 3).padStart(2,"0")}h`,
    fraud: history.filter(t => Math.floor(t.time / 3600) === i * 3 && t.fraud).length,
  }));

  const pieData = [
    { name:"Legit", value: Math.max(0, stats.total - stats.fraud_count), color:"#10b981" },
    { name:"Fraud", value: stats.fraud_count || 0,                        color:"#ef4444" },
  ];

  return (
    <div className="page-content">
      <div className="page-header">
        <div>
          <h1 className="page-title">Command Center</h1>
          <p className="page-subtitle">Real-time fraud detection overview</p>
        </div>
        <div style={{ display:"flex", gap:10, alignItems:"center" }}>
          <span className={`status-badge ${apiOk ? "status-ok" : "status-err"}`}>
            {apiOk ? "● API ONLINE" : "● API OFFLINE"}
          </span>
          <span className="page-badge">LIVE</span>
        </div>
      </div>

      {!apiOk && (
        <div className="api-warning">
          ⚠ FastAPI is not running. Start it with:
          <code> $env:PYTHONPATH="."; & "C:\Users\Bae\AppData\Local\Programs\Python\Python310\python.exe" -m uvicorn api.app:app --reload</code>
        </div>
      )}

      <div className="stats-row">
        <StatCard icon="📋" label="Total Analyzed" value={stats.total}            sub="transactions"             />
        <StatCard icon="🚨" label="Fraud Detected" value={stats.fraud_count}      sub="flagged"      accent="#ef4444" />
        <StatCard icon="📊" label="Fraud Rate"     value={`${stats.fraud_rate}%`} sub="of all tx"    accent="#f59e0b" />
        <StatCard icon="✅" label="System Uptime"  value="99.9%"                  sub="last 30d"     accent="#10b981" />
      </div>

      {history.length === 0 ? (
        <div className="empty-state">
          <div style={{ fontSize:48, marginBottom:16 }}>📭</div>
          <h3>No transaction data yet</h3>
          <p>Go to <strong>Tx Checker</strong> and run your first transaction to see charts populate here.</p>
        </div>
      ) : (
        <>
          <div className="grid-2">
            <div className="glass-card">
              <p className="card-title">Risk Score Trend</p>
              <ResponsiveContainer width="100%" height={200}>
                <AreaChart data={chartData}>
                  <defs>
                    <linearGradient id="rg" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%"  stopColor="#38bdf8" stopOpacity={0.3} />
                      <stop offset="95%" stopColor="#38bdf8" stopOpacity={0}   />
                    </linearGradient>
                  </defs>
                  <XAxis dataKey="n" stroke="rgba(255,255,255,0.1)" tick={{ fontSize:10, fill:"rgba(255,255,255,0.4)" }} />
                  <YAxis domain={[0,100]} stroke="rgba(255,255,255,0.1)" tick={{ fontSize:10, fill:"rgba(255,255,255,0.4)" }} />
                  <Tooltip contentStyle={TT} />
                  <Area type="monotone" dataKey="risk" stroke="#38bdf8" strokeWidth={2} fill="url(#rg)" />
                </AreaChart>
              </ResponsiveContainer>
            </div>

            <div className="glass-card">
              <p className="card-title">Fraud by Hour</p>
              <ResponsiveContainer width="100%" height={200}>
                <BarChart data={hourData}>
                  <XAxis dataKey="h" stroke="rgba(255,255,255,0.1)" tick={{ fontSize:10, fill:"rgba(255,255,255,0.4)" }} />
                  <YAxis stroke="rgba(255,255,255,0.1)" tick={{ fontSize:10, fill:"rgba(255,255,255,0.4)" }} />
                  <Tooltip contentStyle={TT} />
                  <Bar dataKey="fraud" fill="#ef4444" radius={[4,4,0,0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="grid-3">
            <div className="glass-card">
              <p className="card-title">Transaction Amounts</p>
              <ResponsiveContainer width="100%" height={170}>
                <BarChart data={chartData}>
                  <XAxis dataKey="n" stroke="rgba(255,255,255,0.1)" tick={{ fontSize:10, fill:"rgba(255,255,255,0.4)" }} />
                  <YAxis stroke="rgba(255,255,255,0.1)" tick={{ fontSize:10, fill:"rgba(255,255,255,0.4)" }} />
                  <Tooltip contentStyle={TT} />
                  <Bar dataKey="amt" fill="#6366f1" radius={[4,4,0,0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>

            <div className="glass-card center-content">
              <p className="card-title">Fraud Split</p>
              <PieChart width={150} height={150}>
                <Pie data={pieData} cx={70} cy={70} innerRadius={42} outerRadius={65} dataKey="value" strokeWidth={0}>
                  {pieData.map((e, i) => <Cell key={i} fill={e.color} />)}
                </Pie>
                <Tooltip contentStyle={TT} />
              </PieChart>
              <div style={{ display:"flex", gap:16, marginTop:6 }}>
                {pieData.map(e => (
                  <div key={e.name} style={{ display:"flex", alignItems:"center", gap:6, fontSize:11, color:"rgba(255,255,255,0.5)" }}>
                    <span style={{ width:8, height:8, borderRadius:"50%", background:e.color, display:"inline-block" }} />
                    {e.name}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}

// ══════════════════════════════════════════════════════════════════════════════
// PAGE — TX CHECKER
// ══════════════════════════════════════════════════════════════════════════════
function PageChecker({ onNewTx, apiOk }) {
  const [amount,  setAmount]  = useState("");
  const [time,    setTime]    = useState(43200);
  const [result,  setResult]  = useState(null);
  const [loading, setLoading] = useState(false);
  const [history, setHistory] = useState([]);
  const [error,   setError]   = useState("");

  const runAnalysis = async (amt, t) => {
    setLoading(true);
    setError("");
    try {
      const payload = { Time: parseFloat(t), Amount: parseFloat(amt), ...genFeatures() };
      const res = await axios.post(`${API}/predict`, payload, { timeout: 8000 });
      const entry = { ...res.data, amount: parseFloat(amt), time: t, id: Date.now() };
      setResult(entry);
      setHistory(h => [entry, ...h.slice(0, 29)]);
      onNewTx(entry);
    } catch (e) {
      setError(e.response?.data?.detail || "Cannot reach FastAPI. Make sure it is running on port 8000.");
    }
    setLoading(false);
  };

  const analyze  = () => { if (amount) runAnalysis(amount, time); };
  const simulate = () => {
    const a = (Math.random() * 2000 + 1).toFixed(2);
    const t = Math.floor(Math.random() * 86400);
    setAmount(a); setTime(t);
    runAnalysis(a, t);
  };

  return (
    <div className="page-content">
      <div className="page-header">
        <div>
          <h1 className="page-title">Transaction Checker</h1>
          <p className="page-subtitle">Analyze individual transactions for fraud</p>
        </div>
        <span className="page-badge">REAL-TIME</span>
      </div>

      <div className="grid-checker">
        {/* ── Form ── */}
        <div className="glass-card">
          <p className="card-title">New Transaction</p>

          {error && <div className="error-box">{error}</div>}

          <label className="field-label">Amount (USD)</label>
          <div className="input-wrap">
            <span className="input-prefix">$</span>
            <input
              className="field-input"
              type="number"
              placeholder="0.00"
              value={amount}
              onChange={e => setAmount(e.target.value)}
              onKeyDown={e => e.key === "Enter" && analyze()}
            />
          </div>

          <label className="field-label">Time of Day — {fmtTime(time)}</label>
          <input
            className="range-input"
            type="range" min={0} max={86399}
            value={time}
            onChange={e => setTime(Number(e.target.value))}
          />
          <div style={{ display:"flex", justifyContent:"space-between",
            fontSize:10, color:"rgba(255,255,255,0.22)", marginBottom:24 }}>
            <span>00:00</span><span>12:00</span><span>23:59</span>
          </div>

          <div style={{ display:"flex", gap:10 }}>
            <button className="btn-primary" onClick={analyze} disabled={loading || !amount} style={{ flex:2 }}>
              {loading ? "Analyzing…" : "🔍 Analyze Transaction"}
            </button>
            <button className="btn-secondary" onClick={simulate} disabled={loading} style={{ flex:1 }}>
              ⚡ Random
            </button>
          </div>

          {result && !error && (
            <div className={`result-panel ${result.fraud ? "result-fraud" : "result-safe"}`}>
              <div className="result-icon">{result.fraud ? "⚠️" : "✅"}</div>
              <div className="result-verdict">
                {result.fraud ? "FRAUD DETECTED" : "TRANSACTION SECURE"}
              </div>
              <RiskGauge score={result.risk_score} />
              <div className="risk-bar-track">
                <div className="risk-bar-fill" style={{
                  width: `${result.risk_score * 100}%`,
                  background: result.fraud ? "#ef4444" : "#10b981",
                }} />
              </div>
              <div style={{ fontSize:11, color:"rgba(255,255,255,0.38)", marginTop:10 }}>
                ${result.amount?.toFixed(2)} · {fmtTime(result.time)}
              </div>
            </div>
          )}
        </div>

        {/* ── History ── */}
        <div className="glass-card">
          <p className="card-title">Session History ({history.length})</p>
          {history.length === 0 ? (
            <div className="empty-small">Run a transaction to see history</div>
          ) : (
            <div className="tx-feed">
              {history.map(t => (
                <div key={t.id} className={`tx-row ${t.fraud ? "tx-fraud" : "tx-safe"}`}>
                  <span className={`tx-badge ${t.fraud ? "tx-badge-fraud" : "tx-badge-safe"}`}>
                    {t.fraud ? "FRAUD" : "SAFE"}
                  </span>
                  <span style={{ flex:1, fontSize:13, fontFamily:"'Space Mono',monospace" }}>
                    ${t.amount.toFixed(2)}
                  </span>
                  <span style={{ fontSize:11, color:"rgba(255,255,255,0.32)" }}>
                    {fmtTime(t.time)}
                  </span>
                  <span style={{
                    fontSize:12, fontFamily:"'Space Mono',monospace",
                    color: t.risk_score > 0.7 ? "#ef4444" : t.risk_score > 0.4 ? "#f59e0b" : "#10b981"
                  }}>
                    {Math.round(t.risk_score * 100)}%
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

// ══════════════════════════════════════════════════════════════════════════════
// PAGE — ANALYTICS
// ══════════════════════════════════════════════════════════════════════════════
function PageAnalytics({ history }) {
  const buckets = [
    { label:"0-20%",   color:"#10b981", count: history.filter(t => t.risk_score < 0.2).length },
    { label:"20-40%",  color:"#3b82f6", count: history.filter(t => t.risk_score >= 0.2 && t.risk_score < 0.4).length },
    { label:"40-60%",  color:"#f59e0b", count: history.filter(t => t.risk_score >= 0.4 && t.risk_score < 0.6).length },
    { label:"60-80%",  color:"#f97316", count: history.filter(t => t.risk_score >= 0.6 && t.risk_score < 0.8).length },
    { label:"80-100%", color:"#ef4444", count: history.filter(t => t.risk_score >= 0.8).length },
  ];

  const avgRisk  = history.length
    ? (history.reduce((s, t) => s + t.risk_score, 0) / history.length * 100).toFixed(1) : 0;
  const maxAmt   = history.length ? Math.max(...history.map(t => t.amount)).toFixed(0) : "—";
  const safeRate = history.length
    ? (100 - history.filter(t => t.fraud).length / history.length * 100).toFixed(1) : "—";

  const running = history.map((_, i) => {
    const sl = history.slice(0, i + 1);
    return { n:`#${i+1}`, rate: parseFloat((sl.filter(t=>t.fraud).length / sl.length * 100).toFixed(1)) };
  });

  const top5 = [...history].sort((a, b) => b.amount - a.amount).slice(0, 5);

  return (
    <div className="page-content">
      <div className="page-header">
        <div>
          <h1 className="page-title">Analytics</h1>
          <p className="page-subtitle">Deep dive into fraud patterns</p>
        </div>
        <span className="page-badge">{history.length} RECORDS</span>
      </div>

      {history.length === 0 ? (
        <div className="empty-state">
          <div style={{ fontSize:48, marginBottom:16 }}>📊</div>
          <h3>No analytics data yet</h3>
          <p>Run some transactions in <strong>Tx Checker</strong> first.</p>
        </div>
      ) : (
        <>
          <div className="stats-row">
            <StatCard icon="📉" label="Avg Risk Score"    value={`${avgRisk}%`}   accent="#38bdf8" />
            <StatCard icon="🚨" label="High Risk (>70%)"  value={history.filter(t => t.risk_score > 0.7).length} accent="#ef4444" />
            <StatCard icon="💰" label="Largest Tx"        value={`$${maxAmt}`} />
            <StatCard icon="🛡" label="Safe Rate"         value={`${safeRate}%`}  accent="#10b981" />
          </div>

          <div className="grid-2">
            <div className="glass-card">
              <p className="card-title">Risk Distribution</p>
              <ResponsiveContainer width="100%" height={220}>
                <BarChart data={buckets}>
                  <XAxis dataKey="label" stroke="rgba(255,255,255,0.1)" tick={{ fontSize:11, fill:"rgba(255,255,255,0.4)" }} />
                  <YAxis stroke="rgba(255,255,255,0.1)" tick={{ fontSize:10, fill:"rgba(255,255,255,0.4)" }} />
                  <Tooltip contentStyle={TT} />
                  <Bar dataKey="count" radius={[6,6,0,0]}>
                    {buckets.map((e, i) => <Cell key={i} fill={e.color} />)}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>

            <div className="glass-card">
              <p className="card-title">Running Fraud Rate</p>
              <ResponsiveContainer width="100%" height={220}>
                <LineChart data={running.slice(-30)}>
                  <XAxis dataKey="n" stroke="rgba(255,255,255,0.1)" tick={{ fontSize:10, fill:"rgba(255,255,255,0.4)" }} />
                  <YAxis domain={[0,100]} stroke="rgba(255,255,255,0.1)" tick={{ fontSize:10, fill:"rgba(255,255,255,0.4)" }} />
                  <Tooltip contentStyle={TT} />
                  <Line type="monotone" dataKey="rate" stroke="#f59e0b" strokeWidth={2} dot={false} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="glass-card" style={{ marginTop:14 }}>
            <p className="card-title">Top 5 Highest-Value Transactions</p>
            <table className="analytics-table">
              <thead>
                <tr><th>#</th><th>Amount</th><th>Time</th><th>Risk</th><th>Verdict</th></tr>
              </thead>
              <tbody>
                {top5.map((t, i) => (
                  <tr key={i}>
                    <td style={{ color:"rgba(255,255,255,0.22)" }}>{i+1}</td>
                    <td style={{ fontFamily:"'Space Mono',monospace" }}>${t.amount.toFixed(2)}</td>
                    <td>{fmtTime(t.time)}</td>
                    <td>
                      <span style={{
                        background: t.risk_score > 0.5 ? "rgba(239,68,68,0.15)" : "rgba(16,185,129,0.15)",
                        color:      t.risk_score > 0.5 ? "#f87171" : "#34d399",
                        padding:"3px 10px", borderRadius:20,
                        fontSize:12, fontFamily:"'Space Mono',monospace"
                      }}>
                        {Math.round(t.risk_score * 100)}%
                      </span>
                    </td>
                    <td>
                      <span className={`tx-badge ${t.fraud ? "tx-badge-fraud" : "tx-badge-safe"}`}>
                        {t.fraud ? "FRAUD" : "SAFE"}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  );
}

// ══════════════════════════════════════════════════════════════════════════════
// PAGE — CHATBOT
// ══════════════════════════════════════════════════════════════════════════════
function PageChatbot({ history, stats }) {
  const [msgs,    setMsgs]    = useState([{
    role:"assistant",
    content:"Hello! I'm Aegis AI, your fraud intelligence assistant. I can see your live session data and help you understand fraud patterns, risk scores, and how the detection model works. What would you like to know?"
  }]);
  const [input,   setInput]   = useState("");
  const [loading, setLoading] = useState(false);
  const bottomRef = useRef(null);

  useEffect(() => { bottomRef.current?.scrollIntoView({ behavior:"smooth" }); }, [msgs]);

  const systemPrompt = `You are Aegis AI, an expert fraud detection assistant inside Aegis Guard.

Live session data:
- Total transactions analyzed: ${stats.total}
- Fraud detected: ${stats.fraud_count}
- Current fraud rate: ${stats.fraud_rate}%
- Recent transactions: ${JSON.stringify(history.slice(0, 5))}

You help users understand:
1. Their live fraud statistics and what they mean
2. How to interpret risk scores (0-100%)
3. What PCA features V1-V28 represent in credit card data
4. Why SMOTE is used for imbalanced datasets
5. ROC-AUC vs accuracy for fraud detection
6. Threshold tuning and its business impact
7. Random Forest vs XGBoost for fraud detection

Keep responses concise, professional, and always reference actual session stats when relevant.`;

  const send = async () => {
    if (!input.trim() || loading) return;
    const userMsg = { role:"user", content: input.trim() };
    const newMsgs = [...msgs, userMsg];
    setMsgs(newMsgs);
    setInput("");
    setLoading(true);
    try {
      const res = await fetch("https://api.anthropic.com/v1/messages", {
        method:"POST",
        headers:{ "Content-Type":"application/json" },
        body: JSON.stringify({
          model:"claude-sonnet-4-20250514",
          max_tokens:1000,
          system: systemPrompt,
          messages: newMsgs.map(m => ({ role:m.role, content:m.content })),
        }),
      });
      const data  = await res.json();
      const reply = data.content?.[0]?.text || "Sorry, I could not process that request.";
      setMsgs(m => [...m, { role:"assistant", content:reply }]);
    } catch {
      setMsgs(m => [...m, { role:"assistant", content:"Connection error. Please check your network." }]);
    }
    setLoading(false);
  };

  const QUICK = [
    "What is my fraud rate?",
    "Explain risk scores",
    "What does SMOTE do?",
    "Why use ROC-AUC?",
  ];

  return (
    <div className="page-content chat-page">
      <div className="page-header">
        <div>
          <h1 className="page-title">Aegis AI Assistant</h1>
          <p className="page-subtitle">Powered by Claude — knows your live session data</p>
        </div>
        <span className="page-badge">CLAUDE</span>
      </div>

      <div style={{ display:"flex", gap:8, flexWrap:"wrap", marginBottom:14 }}>
        {QUICK.map(q => (
          <button key={q} className="quick-btn" onClick={() => setInput(q)}>{q}</button>
        ))}
      </div>

      <div className="glass-card chat-window">
        {msgs.map((m, i) => (
          <div key={i} className={`chat-msg ${m.role === "user" ? "chat-user" : ""}`}>
            {m.role === "assistant" && (
              <div className="chat-avatar">🤖</div>
            )}
            <div className="chat-bubble">
              {m.content.split("\n").map((line, j) => (
                <p key={j} style={{ margin: j === 0 ? 0 : "6px 0 0", lineHeight:1.65 }}>{line}</p>
              ))}
            </div>
            {m.role === "user" && (
              <div className="chat-avatar user-avatar">U</div>
            )}
          </div>
        ))}
        {loading && (
          <div className="chat-msg">
            <div className="chat-avatar">🤖</div>
            <div className="chat-bubble typing">
              <span /><span /><span />
            </div>
          </div>
        )}
        <div ref={bottomRef} />
      </div>

      <div className="chat-input-row glass-card">
        <input
          className="chat-input"
          placeholder="Ask about fraud patterns, risk scores, model behavior…"
          value={input}
          onChange={e => setInput(e.target.value)}
          onKeyDown={e => e.key === "Enter" && send()}
        />
        <button className="btn-primary" onClick={send} disabled={loading}>
          {loading ? "…" : "Send →"}
        </button>
      </div>
    </div>
  );
}

// ══════════════════════════════════════════════════════════════════════════════
// PAGE — SETTINGS
// ══════════════════════════════════════════════════════════════════════════════
function PageSettings({ theme, setTheme }) {
  const [threshold, setThreshold] = useState(50);
  const [notif,     setNotif]     = useState(true);
  const [sound,     setSound]     = useState(true);

  return (
    <div className="page-content">
      <div className="page-header">
        <div>
          <h1 className="page-title">Settings</h1>
          <p className="page-subtitle">Configure detection and appearance</p>
        </div>
      </div>

      <div className="settings-grid">
        <div className="glass-card">
          <p className="card-title">Detection</p>
          <div className="setting-row">
            <div>
              <p className="setting-name">Fraud Threshold</p>
              <p className="setting-desc">Flag above this risk score</p>
            </div>
            <div style={{ textAlign:"right" }}>
              <div style={{ fontSize:22, fontWeight:700, color:"#38bdf8",
                fontFamily:"'Space Mono',monospace", marginBottom:6 }}>
                {threshold}%
              </div>
              <input type="range" min={10} max={90} value={threshold}
                onChange={e => setThreshold(Number(e.target.value))}
                style={{ width:110, accentColor:"#38bdf8" }} />
            </div>
          </div>
          <div className="setting-row">
            <div>
              <p className="setting-name">Visual Alerts</p>
              <p className="setting-desc">Highlight fraud detections</p>
            </div>
            <div className={`toggle${notif ? " on" : ""}`} onClick={() => setNotif(!notif)}>
              <div className="toggle-thumb" />
            </div>
          </div>
          <div className="setting-row">
            <div>
              <p className="setting-name">Sound Alerts</p>
              <p className="setting-desc">Play sound on detection</p>
            </div>
            <div className={`toggle${sound ? " on" : ""}`} onClick={() => setSound(!sound)}>
              <div className="toggle-thumb" />
            </div>
          </div>
        </div>

        <div className="glass-card">
          <p className="card-title">Appearance</p>
          <div style={{ display:"flex", gap:10, marginBottom:24, flexWrap:"wrap" }}>
            {["dark","midnight","slate"].map(t => (
              <button key={t} className={`theme-btn${theme === t ? " theme-active" : ""}`}
                onClick={() => setTheme(t)}>
                <div className="theme-swatch" style={{
                  background: t==="dark"?"#060b16":t==="midnight"?"#0d0d1a":"#0d1117"
                }} />
                {t}
              </button>
            ))}
          </div>

          <p className="card-title">Backend URL</p>
          <input className="field-input" defaultValue="http://127.0.0.1:8000" />
          <button className="btn-primary" style={{ marginTop:14, width:"100%" }}>
            Save Changes
          </button>
        </div>

        <div className="glass-card">
          <p className="card-title">System Info</p>
          {[
            ["Model",     "RandomForest + XGBoost"],
            ["Dataset",   "Kaggle CC Fraud"],
            ["Features",  "30 (V1-V28, Time, Amount)"],
            ["Balancing", "SMOTE"],
            ["Metric",    "ROC-AUC optimized"],
            ["Threshold", `${threshold}%`],
            ["Version",   "Aegis Guard v1.0"],
          ].map(([k, v]) => (
            <div key={k} className="info-row">
              <span className="info-key">{k}</span>
              <span className="info-val">{v}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

// ══════════════════════════════════════════════════════════════════════════════
// ROOT APP
// ══════════════════════════════════════════════════════════════════════════════
export default function App() {
  const [page,      setPage]      = useState("dashboard");
  const [collapsed, setCollapsed] = useState(false);
  const [theme,     setTheme]     = useState("dark");
  const [history,   setHistory]   = useState([]);
  const [stats,     setStats]     = useState({ total:0, fraud_count:0, fraud_rate:0 });
  const [apiOk,     setApiOk]     = useState(false);

  useEffect(() => {
    const poll = async () => {
      try {
        const [h, s] = await Promise.all([
          axios.get(`${API}/history`, { timeout:3000 }),
          axios.get(`${API}/stats`,   { timeout:3000 }),
        ]);
        setHistory(h.data.transactions.slice().reverse());
        setStats(s.data);
        setApiOk(true);
      } catch {
        setApiOk(false);
      }
    };
    poll();
    const id = setInterval(poll, 4000);
    return () => clearInterval(id);
  }, []);

  const onNewTx = useCallback(tx => {
    setHistory(h => [tx, ...h].slice(0, 100));
    setStats(s => {
      const fc = s.fraud_count + (tx.fraud || 0);
      const tt = s.total + 1;
      return { total:tt, fraud_count:fc, fraud_rate: parseFloat((fc/tt*100).toFixed(2)) };
    });
    setApiOk(true);
  }, []);

  const pages = {
    dashboard: <PageDashboard history={history} stats={stats} apiOk={apiOk} />,
    checker:   <PageChecker   onNewTx={onNewTx} apiOk={apiOk} />,
    analytics: <PageAnalytics history={history} />,
    chatbot:   <PageChatbot   history={history} stats={stats} />,
    settings:  <PageSettings  theme={theme} setTheme={setTheme} />,
  };

  return (
    <div className={`app-root theme-${theme}`}>
      <Particles />
      <Sidebar page={page} setPage={setPage} collapsed={collapsed} setCollapsed={setCollapsed} />
      <main className={`main${collapsed ? " main-expanded" : ""}`}>
        <div className="page-anim" key={page}>
          {pages[page]}
        </div>
      </main>
    </div>
  );
}