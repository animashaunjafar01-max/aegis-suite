import React, { useState, useEffect } from "react";
import {
  MapContainer, TileLayer, Marker, Popup,
  useMapEvents, Polyline, Circle, useMap
} from "react-leaflet";
import "leaflet/dist/leaflet.css";
import "leaflet.heat";
import L from "leaflet";
import axios from "axios";
import { useNavigate } from "react-router-dom";

delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png",
  iconUrl:       "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png",
  shadowUrl:     "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png",
});

const API = process.env.REACT_APP_API_URL || "http://127.0.0.1:8000";

const congestionColor = (level = "") => {
  if (level.includes("High"))   return "#e74c3c";
  if (level.includes("Medium")) return "#f39c12";
  if (level.includes("Low"))    return "#27ae60";
  return "#888";
};

const makeIcon = (color) => new L.Icon({
  iconUrl: `https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-${color}.png`,
  shadowUrl: "https://cdnjs.cloudflare.com/ajax/libs/leaflet/0.7.7/images/marker-shadow.png",
  iconSize: [25, 41], iconAnchor: [12, 41],
  popupAnchor: [1, -34], shadowSize: [41, 41],
});

const levelIcon = (level = "") =>
  makeIcon(level.includes("High") ? "red" : level.includes("Medium") ? "orange" : "green");

const SUITABILITY = {
  Low:    { ok: true,  msg: "Road is clear — suitable for all vehicles including heavy trucks." },
  Medium: { ok: true,  msg: "Moderate congestion — allow extra time for heavy vehicles." },
  High:   { ok: false, msg: "Severe congestion — unsuitable for heavy vehicles. Seek alternative route." },
};

const LAGOS_HEAT = [
  { lat: 6.5244, lng: 3.3792, intensity: 0.9 },
  { lat: 6.5355, lng: 3.3087, intensity: 0.8 },
  { lat: 6.6018, lng: 3.3515, intensity: 0.6 },
  { lat: 6.4698, lng: 3.5852, intensity: 0.4 },
  { lat: 6.4281, lng: 3.4219, intensity: 0.7 },
  { lat: 6.6400, lng: 3.3600, intensity: 0.5 },
  { lat: 6.5833, lng: 3.3458, intensity: 0.9 },
  { lat: 6.5100, lng: 3.3600, intensity: 0.8 },
  { lat: 6.4550, lng: 3.3900, intensity: 0.3 },
  { lat: 6.6050, lng: 3.2950, intensity: 0.6 },
  { lat: 6.5720, lng: 3.2890, intensity: 0.7 },
  { lat: 6.4900, lng: 3.4800, intensity: 0.4 },
  { lat: 6.5950, lng: 3.3400, intensity: 0.8 },
  { lat: 6.6300, lng: 3.3900, intensity: 0.5 },
  { lat: 6.5180, lng: 3.3670, intensity: 0.9 },
];

const CITIES = {
  "Lagos Island":    [6.4550, 3.3900],
  "Ikeja":           [6.6018, 3.3515],
  "Victoria Island": [6.4281, 3.4219],
  "Lekki":           [6.4698, 3.5852],
  "Ikorodu":         [6.6200, 3.5100],
  "Surulere":        [6.5050, 3.3530],
  "Yaba":            [6.5100, 3.3750],
  "Apapa":           [6.4500, 3.3600],
};

const FORECAST_HOURS = [
  "Now", "1 hr", "2 hrs", "3 hrs",
  "6 hrs", "12 hrs", "Tomorrow 8AM", "Tomorrow 5PM",
];

const HOUR_PROFILES = [
  { speed: 45, time: 35 },
  { speed: 40, time: 40 },
  { speed: 35, time: 50 },
  { speed: 30, time: 60 },
  { speed: 55, time: 25 },
  { speed: 50, time: 30 },
  { speed: 20, time: 80 },
  { speed: 15, time: 95 },
];

const ROUTE_DIRECTIONS = [
  [
    "Head north on Lagos-Ibadan Expressway",
    "Merge onto Third Mainland Bridge",
    "Take exit toward Adeola Odeku Street",
    "Turn right onto Ahmadu Bello Way",
    "Continue straight — destination on left",
  ],
  [
    "Head east on Broad Street",
    "Turn left onto Carter Bridge",
    "Continue on Apapa-Oshodi Expressway",
    "Turn right onto Ikorodu Road",
    "Destination on your right",
  ],
  [
    "Take Borno Way heading north",
    "Turn left onto Western Avenue",
    "Continue through Surulere",
    "Turn right onto Eric Moore Road",
    "Destination ahead on the left",
  ],
];

// ── map sub-components ────────────────────────────────────────────────────────

function ZoomGuard() {
  const map = useMap();
  useEffect(() => { map.setMaxZoom(18); }, [map]);
  return null;
}

function Heatmap({ points }) {
  const map = useMap();
  useEffect(() => {
    if (!map) return;
    const layer = L.heatLayer(
      points.map(p => [p.lat, p.lng, p.intensity]),
      {
        radius: 35, blur: 25, maxZoom: 16,
        gradient: { 0.3: "#27ae60", 0.6: "#f39c12", 0.85: "#e74c3c" },
      }
    );
    map.addLayer(layer);
    return () => map.removeLayer(layer);
  }, [map, points]);
  return null;
}

function MapClickHandler({ activeTab, clickMode, onSingleClick, onOriginSet, onDestSet }) {
  useMapEvents({
    click(e) {
      const coords = [e.latlng.lat, e.latlng.lng];
      if (activeTab === "single") { onSingleClick(coords); return; }
      if (activeTab === "routes") {
        if (clickMode === "origin") onOriginSet(coords);
        else if (clickMode === "dest") onDestSet(coords);
      }
    },
  });
  return null;
}

// ── styles ────────────────────────────────────────────────────────────────────

const s = {
  card: { background: "#1e2130", borderRadius: 10, padding: "12px 14px" },
  btn: (active, accent = "#4fc3f7") => ({
    padding: "8px 0", borderRadius: 7, border: "none", cursor: "pointer",
    background: active ? accent : "#2a2d3a",
    color: active ? "#000" : "#aaa",
    fontWeight: 600, fontSize: 12, flex: 1,
    opacity: active ? 1 : 0.8,
  }),
  tag: (level) => ({
    fontSize: 11, fontWeight: 700, padding: "2px 10px", borderRadius: 20,
    background: `${congestionColor(level)}22`,
    color: congestionColor(level),
    border: `1px solid ${congestionColor(level)}55`,
  }),
  select: {
    width: "100%", padding: "7px 10px", background: "#2a2d3a",
    border: "1px solid #3a3d4a", color: "#eee",
    borderRadius: 7, fontSize: 12, marginTop: 4,
  },
  toggle: (on) => ({
    width: 36, height: 20, borderRadius: 10, border: "none",
    cursor: "pointer", position: "relative",
    background: on ? "#4fc3f7" : "#3a3d4a",
    transition: "background 0.2s", flexShrink: 0,
  }),
  sectionLabel: {
    fontSize: 11, color: "#555", fontWeight: 600,
    textTransform: "uppercase", letterSpacing: 0.5, marginBottom: 8,
  },
  suitBox: (ok) => ({
    padding: "8px 12px", borderRadius: 8, fontSize: 11, marginTop: 6,
    background: ok ? "#27ae6018" : "#e74c3c18",
    color: ok ? "#27ae60" : "#e74c3c",
    borderLeft: `3px solid ${ok ? "#27ae60" : "#e74c3c"}`,
  }),
};

// ── main component ────────────────────────────────────────────────────────────

export default function App() {
  const navigate = useNavigate();

  const [activeTab, setActiveTab]                 = useState("single");
  const [weather, setWeather]                     = useState("cloudy");
  const [weatherAuto, setWeatherAuto]             = useState(null);
  const [weatherLoading, setWeatherLoading]       = useState(true);
  const [forecastIdx, setForecastIdx]             = useState(0);
  const [showHeatmap, setShowHeatmap]             = useState(false);
  const [showWeatherImpact, setShowWeatherImpact] = useState(false);

  const [singlePred, setSinglePred]       = useState("");
  const [singlePos, setSinglePos]         = useState(null);
  const [singleLoading, setSingleLoading] = useState(false);

  const [clickMode, setClickMode]       = useState(null);
  const [origin, setOrigin]             = useState(null);
  const [dest, setDest]                 = useState(null);
  const [routes, setRoutes]             = useState([]);
  const [routeLoading, setRouteLoading] = useState(false);
  const [activeRoute, setActiveRoute]   = useState(null);
  const [navMode, setNavMode]           = useState(false);
  const [navStep, setNavStep]           = useState(0);

  const [stats, setStats]     = useState(null);
  const [history, setHistory] = useState([]);

  // ── effects ───────────────────────────────────────────────────────────────

  useEffect(() => {
    const fetchWeather = async () => {
      try {
        const res = await axios.get(
          "https://api.open-meteo.com/v1/forecast?latitude=6.5244&longitude=3.3792&current=weathercode&timezone=Africa%2FLagos"
        );
        const code = res.data.current.weathercode;
        let detected = "clear";
        if (code >= 51 && code <= 67) detected = "rainy";
        else if (code >= 71 && code <= 77) detected = "rainy";
        else if (code >= 80 && code <= 82) detected = "rainy";
        else if (code >= 1  && code <= 3)  detected = "cloudy";
        else if (code >= 45 && code <= 48) detected = "foggy";
        setWeatherAuto(detected);
        setWeather(detected);
      } catch {
        setWeatherAuto(null);
      } finally {
        setWeatherLoading(false);
      }
    };

    const fetchDashboard = async () => {
      try {
        const [sRes, hRes] = await Promise.all([
          axios.get(`${API}/stats/`),
          axios.get(`${API}/history/`),
        ]);
        setStats(sRes.data);
        setHistory(hRes.data.history || []);
      } catch { /* silent */ }
    };

    fetchWeather();
    fetchDashboard();

    const weatherTimer   = setInterval(fetchWeather,   10 * 60 * 1000);
    const dashboardTimer = setInterval(fetchDashboard, 4000);

    return () => {
      clearInterval(weatherTimer);
      clearInterval(dashboardTimer);
    };
  }, []);

  // ── predict ───────────────────────────────────────────────────────────────

  const predict = async (overrides = {}) => {
    const profile = HOUR_PROFILES[forecastIdx];
    const w = showWeatherImpact && weather === "rainy" ? "rainy" : weather;
    const res = await axios.post(`${API}/predict/`, {
      length:  (Math.random() * 15 + 2).toFixed(2),
      speed:   (profile.speed + (Math.random() * 20 - 10)).toFixed(2),
      time:    (profile.time  + (Math.random() * 20 - 10)).toFixed(2),
      routes:  Math.floor(Math.random() * 4),
      score:   (Math.random() * 10).toFixed(2),
      weather: w,
      source:  "Lagos",
      ...overrides,
    });
    return res.data.result?.replace("RESULT:", "").trim() || "Medium";
  };

  const handleSingleClick = async (coords) => {
    setSinglePos(coords);
    setSingleLoading(true);
    setSinglePred("Analyzing...");
    try {
      setSinglePred(await predict());
    } catch { setSinglePred("Error"); }
    finally  { setSingleLoading(false); }
  };

  const compareRoutes = async () => {
    if (!origin || !dest) return;
    setRouteLoading(true);
    setRoutes([]);
    setNavMode(false);
    setActiveRoute(null);

    const profiles = [
      { name: "Route A", label: "Via Expressway",  speed: 85, time: 25, length: 18, score: 8.5 },
      { name: "Route B", label: "Via City Roads",   speed: 35, time: 65, length: 12, score: 5.2 },
      { name: "Route C", label: "Via Inner Roads",  speed: 20, time: 90, length: 9,  score: 3.1 },
    ];

    const results = await Promise.all(profiles.map(async (p, i) => {
      try {
        const level = await predict({
          speed: p.speed, time: p.time, length: p.length, score: p.score,
        });
        const offset = (i - 1) * 0.005;
        const mid = [
          (origin[0] + dest[0]) / 2 + offset + 0.01,
          (origin[1] + dest[1]) / 2 + offset,
        ];
        return { ...p, level, line: [origin, mid, dest], directions: ROUTE_DIRECTIONS[i] };
      } catch {
        return { ...p, level: "Error", line: [origin, dest], directions: [] };
      }
    }));

    setRoutes(results);
    setRouteLoading(false);
  };

  const bestRoute = routes.length
    ? routes.reduce((b, r) =>
        r.level === "Low" ? r
        : b.level === "Low" ? b
        : r.level === "Medium" && b.level === "High" ? r : b)
    : null;

  const heatPoints = LAGOS_HEAT.map(p => ({
    ...p,
    intensity: showWeatherImpact && weather === "rainy"
      ? Math.min(p.intensity + 0.25, 1.0)
      : p.intensity,
  }));

  const currentRoute = activeRoute !== null ? routes[activeRoute] : bestRoute;

  // ── render ────────────────────────────────────────────────────────────────

  return (
    <div style={{
      display: "flex", height: "100vh",
      background: "#0f1117", fontFamily: "sans-serif",
      fontSize: 13, color: "#e0e0e0",
    }}>

      {/* ══ SIDEBAR ══════════════════════════════════════════════════════════ */}
      <div style={{
        width: 310, background: "#12151f",
        display: "flex", flexDirection: "column",
        padding: "14px 12px", gap: 10,
        overflowY: "auto", zIndex: 1000,
      }}>

        {/* logo + admin button */}
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
          <div>
            <div style={{ fontSize: 19, fontWeight: 700, color: "#4fc3f7", letterSpacing: 1 }}>
              Aegis Flow
            </div>
            <div style={{ fontSize: 11, color: "#444", marginTop: 2 }}>
              AI Traffic Intelligence · Lagos, Nigeria
            </div>
          </div>
          <button
            onClick={() => navigate("/admin")}
            style={{
              background: "#1e2130", border: "1px solid #2a2d3a",
              color: "#aaa", borderRadius: 7, padding: "5px 10px",
              fontSize: 10, cursor: "pointer", fontWeight: 600,
            }}
          >
            Admin ⚙
          </button>
        </div>

        {/* tabs */}
        <div style={{ display: "flex", gap: 5 }}>
          {["single", "routes", "stats", "history"].map(t => (
            <button
              key={t}
              onClick={() => setActiveTab(t)}
              style={{ ...s.btn(activeTab === t), fontSize: 10, padding: "7px 4px", flex: 1 }}
            >
              {t === "single" ? "Predict" : t === "routes" ? "Routes"
                : t === "stats" ? "Stats" : "History"}
            </button>
          ))}
        </div>

        {/* ── layer controls ── */}
        <div style={s.card}>
          <div style={s.sectionLabel}>Map Layers</div>

          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
            <span>Congestion heatmap</span>
            <button style={s.toggle(showHeatmap)} onClick={() => setShowHeatmap(v => !v)}>
              <div style={{
                width: 16, height: 16, borderRadius: "50%", background: "#fff",
                position: "absolute", top: 2,
                left: showHeatmap ? 18 : 2, transition: "left 0.2s",
              }}/>
            </button>
          </div>

          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <span>Weather impact</span>
            <button style={s.toggle(showWeatherImpact)} onClick={() => setShowWeatherImpact(v => !v)}>
              <div style={{
                width: 16, height: 16, borderRadius: "50%", background: "#fff",
                position: "absolute", top: 2,
                left: showWeatherImpact ? 18 : 2, transition: "left 0.2s",
              }}/>
            </button>
          </div>

          {showWeatherImpact && (
            <div style={{ marginTop: 8, fontSize: 11, color: "#f39c12", background: "#f39c1222", padding: "6px 10px", borderRadius: 6 }}>
              {weather === "rainy"
                ? "Rain active — heatmap intensity raised. Expect +20–30% longer travel times."
                : "Switch to Rainy weather to see full congestion impact."}
            </div>
          )}
        </div>

        {/* ── weather auto-detected ── */}
        <div style={s.card}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 6 }}>
            <div style={s.sectionLabel}>Lagos Weather</div>
            {weatherLoading
              ? <span style={{ fontSize: 10, color: "#555" }}>Detecting...</span>
              : weatherAuto
                ? <span style={{ fontSize: 10, color: "#27ae60" }}>● Live</span>
                : <span style={{ fontSize: 10, color: "#e74c3c" }}>● Offline</span>}
          </div>

          <div style={{
            padding: "8px 12px", borderRadius: 8, marginBottom: 8,
            background: "#252840", display: "flex", alignItems: "center", gap: 10,
          }}>
            <span style={{ fontSize: 22 }}>
              {weather === "rainy" ? "🌧" : weather === "foggy" ? "🌫" : weather === "cloudy" ? "☁️" : "☀️"}
            </span>
            <div>
              <div style={{ fontWeight: 700, fontSize: 13, color: "#eee", textTransform: "capitalize" }}>
                {weatherLoading ? "Fetching..." : weather}
              </div>
              <div style={{ fontSize: 10, color: "#555" }}>
                {weatherAuto ? "Auto-detected · Lagos, Nigeria" : "Could not fetch — using default"}
              </div>
            </div>
          </div>

          <div style={{ fontSize: 10, color: "#444", marginBottom: 2 }}>Manual override for testing:</div>
          <select value={weather} onChange={e => setWeather(e.target.value)} style={{ ...s.select, marginTop: 2 }}>
            <option value="clear">Clear</option>
            <option value="cloudy">Cloudy</option>
            <option value="rainy">Rainy</option>
            <option value="foggy">Foggy</option>
          </select>
        </div>

        {/* ── forecast slider ── */}
        <div style={s.card}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 6 }}>
            <div style={s.sectionLabel}>Traffic Forecast</div>
            <span style={{ fontSize: 12, color: "#4fc3f7", fontWeight: 700 }}>
              {FORECAST_HOURS[forecastIdx]}
            </span>
          </div>
          <input
            type="range" min={0} max={7} step={1} value={forecastIdx}
            onChange={e => setForecastIdx(Number(e.target.value))}
            style={{ width: "100%", accentColor: "#4fc3f7" }}
          />
          <div style={{ display: "flex", justifyContent: "space-between", fontSize: 10, color: "#444", marginTop: 4 }}>
            <span>Now</span><span>+6h</span><span>Tomorrow</span>
          </div>
          {forecastIdx >= 6 && (
            <div style={{ marginTop: 8, fontSize: 11, color: "#e74c3c", background: "#e74c3c18", padding: "6px 10px", borderRadius: 6 }}>
              Rush hour predicted — expect High congestion on major corridors.
            </div>
          )}
        </div>

        {/* ══ TAB: SINGLE PREDICT ══════════════════════════════════════════ */}
        {activeTab === "single" && (
          <div style={s.card}>
            <div style={{ fontSize: 11, color: "#555", marginBottom: 8 }}>
              Click anywhere on the map to predict traffic at that point.
            </div>

            {singleLoading && (
              <div style={{ color: "#4fc3f7", fontSize: 12, textAlign: "center", padding: 8 }}>
                Analyzing traffic...
              </div>
            )}

            {singlePred && singlePred !== "Analyzing..." && !singleLoading && (
              <>
                <div style={{
                  padding: "10px 14px", borderRadius: 8, marginBottom: 6,
                  background: `${congestionColor(singlePred)}18`,
                  borderLeft: `3px solid ${congestionColor(singlePred)}`,
                }}>
                  <div style={{ fontSize: 16, fontWeight: 700, color: congestionColor(singlePred) }}>
                    {singlePred} congestion
                  </div>
                  <div style={{ fontSize: 11, color: "#555", marginTop: 3 }}>
                    Forecast: {FORECAST_HOURS[forecastIdx]} · {weather}
                  </div>
                </div>

                {SUITABILITY[singlePred] && (
                  <div style={s.suitBox(SUITABILITY[singlePred].ok)}>
                    <strong>
                      {singlePred === "Low"    && "🟢 Road is clear"}
                      {singlePred === "Medium" && "🟡 Moderate traffic"}
                      {singlePred === "High"   && "🔴 Heavy congestion ahead"}
                    </strong>
                    <div style={{ marginTop: 3, opacity: 0.85 }}>
                      {SUITABILITY[singlePred].msg}
                    </div>
                  </div>
                )}
              </>
            )}
          </div>
        )}

        {/* ══ TAB: ROUTE COMPARE ═══════════════════════════════════════════ */}
        {activeTab === "routes" && !navMode && (
          <>
            <div style={s.card}>
              <div style={{ fontSize: 11, color: "#555", marginBottom: 8 }}>
                Set origin and destination, then compare routes.
              </div>

              <div style={{ display: "flex", gap: 6, marginBottom: 8 }}>
                <button style={s.btn(clickMode === "origin", "#4fc3f7")} onClick={() => setClickMode("origin")}>
                  {origin ? "Origin ✓" : "Set Origin"}
                </button>
                <button style={s.btn(clickMode === "dest", "#f39c12")} onClick={() => setClickMode("dest")}>
                  {dest ? "Dest ✓" : "Set Destination"}
                </button>
              </div>

              <select
                style={{ ...s.select, marginBottom: 6 }}
                onChange={e => { if (CITIES[e.target.value]) setOrigin(CITIES[e.target.value]); }}
              >
                <option value="">Quick pick: origin city...</option>
                {Object.keys(CITIES).map(c => <option key={c} value={c}>{c}</option>)}
              </select>

              <select
                style={s.select}
                onChange={e => { if (CITIES[e.target.value]) setDest(CITIES[e.target.value]); }}
              >
                <option value="">Quick pick: destination city...</option>
                {Object.keys(CITIES).map(c => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>

            <button
              onClick={compareRoutes}
              disabled={!origin || !dest || routeLoading}
              style={{
                ...s.btn(origin && dest && !routeLoading, "#4fc3f7"),
                padding: "12px 0", fontSize: 13, width: "100%",
              }}
            >
              {routeLoading ? "Comparing routes..." : "Compare Routes"}
            </button>

            {routes.map((r, i) => (
              <div
                key={i}
                onClick={() => setActiveRoute(i)}
                style={{
                  ...s.card,
                  borderLeft: `4px solid ${congestionColor(r.level)}`,
                  cursor: "pointer",
                  outline: activeRoute === i ? `1px solid ${congestionColor(r.level)}` : "none",
                  background: activeRoute === i ? "#252840" : "#1e2130",
                }}
              >
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <div>
                    <span style={{ fontWeight: 700 }}>{r.name}</span>
                    <span style={{ color: "#555", fontSize: 11, marginLeft: 6 }}>{r.label}</span>
                    {r === bestRoute && (
                      <span style={{ marginLeft: 6, fontSize: 10, color: "#27ae60", background: "#27ae6022", padding: "2px 6px", borderRadius: 10 }}>
                        Best route
                      </span>
                    )}
                  </div>
                  <span style={s.tag(r.level)}>{r.level}</span>
                </div>

                <div style={{ marginTop: 6, display: "flex", gap: 12, fontSize: 11, color: "#666" }}>
                  <span>🕒 ~{r.time} min</span>
                  <span>📍 {r.length} km</span>
                  <span>⚡ {r.speed} km/h</span>
                </div>

                {SUITABILITY[r.level] && (
                  <div style={{
                    marginTop: 6, fontSize: 11, padding: "4px 8px", borderRadius: 6,
                    background: SUITABILITY[r.level].ok ? "#27ae6015" : "#e74c3c15",
                    color: SUITABILITY[r.level].ok ? "#27ae60" : "#e74c3c",
                  }}>
                    🚛 {SUITABILITY[r.level].ok ? "Suitable for trucks" : "No heavy vehicles"}
                  </div>
                )}

                {activeRoute === i && (
                  <button
                    onClick={e => { e.stopPropagation(); setNavMode(true); setNavStep(0); }}
                    style={{
                      marginTop: 8, width: "100%", padding: "9px 0",
                      background: "#4fc3f7", color: "#000",
                      border: "none", borderRadius: 7,
                      fontWeight: 700, fontSize: 12, cursor: "pointer",
                    }}
                  >
                    Start Navigation →
                  </button>
                )}
              </div>
            ))}
          </>
        )}

        {/* ══ NAVIGATION MODE ══════════════════════════════════════════════ */}
        {activeTab === "routes" && navMode && currentRoute && (
          <div style={s.card}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10 }}>
              <span style={{ fontWeight: 700, color: "#4fc3f7" }}>Navigation</span>
              <button
                onClick={() => setNavMode(false)}
                style={{ background: "none", border: "none", color: "#555", cursor: "pointer", fontSize: 12 }}
              >
                ✕ Exit
              </button>
            </div>

            <div style={{
              padding: "8px 12px", borderRadius: 8, marginBottom: 10,
              background: `${congestionColor(currentRoute.level)}18`,
              borderLeft: `3px solid ${congestionColor(currentRoute.level)}`,
            }}>
              <div style={{ fontWeight: 700, color: congestionColor(currentRoute.level) }}>
                {currentRoute.level} congestion
              </div>
              <div style={{ fontSize: 11, color: "#555", marginTop: 2 }}>
                {currentRoute.name} · ~{currentRoute.time} min · {currentRoute.length} km
              </div>
            </div>

            <div style={{ fontSize: 11, color: "#555", marginBottom: 6 }}>
              Step {navStep + 1} of {currentRoute.directions.length}
            </div>

            <div style={{
              padding: "12px 14px", borderRadius: 8, background: "#252840",
              fontSize: 13, fontWeight: 600, color: "#eee",
              lineHeight: 1.5, marginBottom: 10,
            }}>
              {currentRoute.directions[navStep]}
            </div>

            <div style={{ display: "flex", flexDirection: "column", gap: 3, marginBottom: 12 }}>
              {currentRoute.directions.map((d, i) => (
                <div key={i} style={{
                  fontSize: 11, padding: "6px 10px", borderRadius: 6,
                  background: i === navStep ? "#4fc3f722" : "transparent",
                  color: i === navStep ? "#4fc3f7" : i < navStep ? "#333" : "#666",
                  borderLeft: i === navStep ? "2px solid #4fc3f7" : "2px solid transparent",
                }}>
                  {i + 1}. {d}
                </div>
              ))}
            </div>

            <div style={{ display: "flex", gap: 6 }}>
              <button
                disabled={navStep === 0}
                onClick={() => setNavStep(v => v - 1)}
                style={{ ...s.btn(navStep > 0), padding: "10px 0" }}
              >
                ← Prev
              </button>
              <button
                disabled={navStep === currentRoute.directions.length - 1}
                onClick={() => setNavStep(v => v + 1)}
                style={{ ...s.btn(navStep < currentRoute.directions.length - 1, "#27ae60"), padding: "10px 0" }}
              >
                Next →
              </button>
            </div>

            {navStep === currentRoute.directions.length - 1 && (
              <div style={{
                marginTop: 8, padding: 10, borderRadius: 8,
                background: "#27ae6022", color: "#27ae60",
                fontSize: 12, fontWeight: 600, textAlign: "center",
              }}>
                ✓ You have arrived at your destination
              </div>
            )}
          </div>
        )}

        {/* ══ TAB: STATS ═══════════════════════════════════════════════════ */}
        {activeTab === "stats" && (
          <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
            {stats ? (
              <>
                <div style={s.card}>
                  <div style={s.sectionLabel}>Live Traffic Summary</div>
                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
                    {[
                      { label: "Total Predictions", value: stats.total_predictions },
                      { label: "Avg Speed",          value: `${stats.avg_speed_kmh} km/h` },
                      { label: "High Congestion",    value: `${stats.high_congestion_pct}%`,   color: "#e74c3c" },
                      { label: "Medium Congestion",  value: `${stats.medium_congestion_pct}%`, color: "#f39c12" },
                      { label: "Low / Clear",        value: `${stats.low_congestion_pct}%`,    color: "#27ae60" },
                    ].map(item => (
                      <div key={item.label} style={{ background: "#252840", borderRadius: 8, padding: "10px 12px" }}>
                        <div style={{ fontSize: 10, color: "#555", marginBottom: 4 }}>{item.label}</div>
                        <div style={{ fontSize: 16, fontWeight: 700, color: item.color || "#eee" }}>
                          {item.value}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <div style={s.card}>
                  <div style={s.sectionLabel}>Road Intelligence</div>
                  <div style={{ fontSize: 11, color: "#555", marginBottom: 3 }}>Worst road right now</div>
                  <div style={{ fontWeight: 700, color: "#e74c3c", marginBottom: 10 }}>{stats.worst_road}</div>
                  <div style={{ fontSize: 11, color: "#555", marginBottom: 3 }}>Best road right now</div>
                  <div style={{ fontWeight: 700, color: "#27ae60" }}>{stats.best_road}</div>
                </div>

                <div style={s.card}>
                  <div style={s.sectionLabel}>Congestion Breakdown</div>
                  {[
                    { label: "High",   pct: stats.high_congestion_pct,   color: "#e74c3c" },
                    { label: "Medium", pct: stats.medium_congestion_pct, color: "#f39c12" },
                    { label: "Low",    pct: stats.low_congestion_pct,    color: "#27ae60" },
                  ].map(b => (
                    <div key={b.label} style={{ marginBottom: 8 }}>
                      <div style={{ display: "flex", justifyContent: "space-between", fontSize: 11, marginBottom: 3 }}>
                        <span style={{ color: b.color }}>{b.label}</span>
                        <span style={{ color: "#555" }}>{b.pct}%</span>
                      </div>
                      <div style={{ height: 6, borderRadius: 3, background: "#2a2d3a" }}>
                        <div style={{
                          height: 6, borderRadius: 3, background: b.color,
                          width: `${b.pct}%`, transition: "width 0.5s",
                        }}/>
                      </div>
                    </div>
                  ))}
                </div>
              </>
            ) : (
              <div style={{ ...s.card, color: "#555", textAlign: "center" }}>
                Loading stats...
              </div>
            )}
          </div>
        )}

        {/* ══ TAB: HISTORY ═════════════════════════════════════════════════ */}
        {activeTab === "history" && (
          <div style={s.card}>
            <div style={s.sectionLabel}>Recent Predictions</div>
            {history.length === 0 ? (
              <div style={{ color: "#555", fontSize: 12 }}>Loading history...</div>
            ) : (
              <div style={{ display: "flex", flexDirection: "column", gap: 6, maxHeight: 500, overflowY: "auto" }}>
                {history.map(h => (
                  <div key={h.id} style={{
                    padding: "8px 10px", borderRadius: 7, background: "#252840",
                    borderLeft: `3px solid ${congestionColor(h.level)}`,
                    display: "flex", justifyContent: "space-between", alignItems: "center",
                  }}>
                    <div>
                      <div style={{ fontWeight: 600, fontSize: 12 }}>{h.location}</div>
                      <div style={{ fontSize: 10, color: "#555", marginTop: 2 }}>
                        {h.time} · {h.speed} km/h · {h.travel_time} min
                      </div>
                    </div>
                    <span style={s.tag(h.level)}>{h.level}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

      </div>

      {/* ══ MAP ══════════════════════════════════════════════════════════════ */}
      <div style={{ flex: 1 }}>
        <MapContainer
          center={[6.5244, 3.3792]}
          zoom={12}
          maxZoom={18}
          style={{ height: "100%", width: "100%" }}
          scrollWheelZoom={true}
        >
          <ZoomGuard />

          <TileLayer
            url="https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png"
            attribution="© OpenStreetMap contributors © CARTO"
            maxZoom={18}
            minZoom={8}
          />

          {showHeatmap && <Heatmap points={heatPoints} />}

          <MapClickHandler
            activeTab={activeTab}
            clickMode={clickMode}
            onSingleClick={handleSingleClick}
            onOriginSet={coords => { setOrigin(coords); setClickMode(null); }}
            onDestSet={coords => { setDest(coords); setClickMode(null); }}
          />

          {singlePos && singlePred && singlePred !== "Analyzing..." && (
            <Marker position={singlePos} icon={levelIcon(singlePred)}>
              <Popup>
                <strong>{singlePred} congestion</strong><br/>
                {weather} · {FORECAST_HOURS[forecastIdx]}<br/>
                {SUITABILITY[singlePred]?.msg}
              </Popup>
            </Marker>
          )}

          {routes.map((r, i) => (
            <Polyline
              key={i}
              positions={r.line}
              eventHandlers={{ click: () => setActiveRoute(i) }}
              pathOptions={{
                color: congestionColor(r.level),
                weight: activeRoute === i || r === bestRoute ? 7 : 3,
                opacity: activeRoute === i ? 1 : 0.6,
                dashArray: r === bestRoute ? null : "8 5",
              }}
            />
          ))}

          {origin && <Marker position={origin} icon={makeIcon("blue")}><Popup>Origin</Popup></Marker>}
          {dest   && <Marker position={dest}   icon={makeIcon("red")}><Popup>Destination</Popup></Marker>}

          {showHeatmap && LAGOS_HEAT.slice(0, 6).map((p, i) => (
            <Circle
              key={i}
              center={[p.lat, p.lng]}
              radius={400}
              pathOptions={{
                color: p.intensity > 0.7 ? "#e74c3c" : p.intensity > 0.4 ? "#f39c12" : "#27ae60",
                fillOpacity: 0.07, weight: 0.5,
              }}
            />
          ))}

        </MapContainer>
      </div>
    </div>
  );
}