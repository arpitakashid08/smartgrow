

import { useEffect, useState } from "react";
import {
  LayoutDashboard, Sprout, Droplets, ChartNoAxesCombined,
  Settings, Bell, RefreshCw, Power, Leaf, Sun, Activity,
  ChevronRight, CheckCircle2, AlertTriangle, X, LoaderCircle, Menu
} from "lucide-react";

import {
  ResponsiveContainer, AreaChart, Area, XAxis, YAxis,
  CartesianGrid, Tooltip, BarChart, Bar
} from "recharts";

import "./App.css";

const API = "http://127.0.0.1:5000";

const navigation = [
  { id: "overview", label: "Overview", icon: LayoutDashboard },
  { id: "plants", label: "My Plants", icon: Sprout },
  { id: "irrigation", label: "Irrigation", icon: Droplets },
  { id: "analytics", label: "Analytics", icon: ChartNoAxesCombined },
  { id: "settings", label: "Settings", icon: Settings },
];

function App() {
  const [page, setPage] = useState("overview");
  const [plants, setPlants] = useState([]);
  const [dashboard, setDashboard] = useState({});
  const [readings, setReadings] = useState([]);

  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [notice, setNotice] = useState("");

  async function request(path, options = {}) {
    const response = await fetch(`${API}${path}`, {
      ...options,
      headers: {
        "Content-Type": "application/json",
        ...options.headers,
      },
    });

    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
      throw new Error(
        data.message || data.error || `Request failed: ${response.status}`
      );
    }

    return data;
  }

  function getArray(data, keys) {
    if (Array.isArray(data)) return data;

    for (const key of keys) {
      if (Array.isArray(data?.[key])) {
        return data[key];
      }
    }

    return [];
  }

  async function loadData() {
    const results = await Promise.allSettled([
      request("/api/plants/"),
      request("/api/analytics/dashboard"),
      request("/api/analytics/readings"),
    ]);

    const errors = [];

    if (results[0].status === "fulfilled") {
      const plantData = getArray(results[0].value, [
        "plants", "data", "results"
      ]);

      setPlants(plantData);
    } else {
      errors.push(`Plants: ${results[0].reason?.message || "Unknown error"}`);
      console.error("Plants API error:", results[0].reason);
    }

    if (results[1].status === "fulfilled") {
      setDashboard(results[1].value || {});
    } else {
      errors.push(`Dashboard: ${results[1].reason?.message || "Unknown error"}`);
      console.error("Dashboard API error:", results[1].reason);
    }

    if (results[2].status === "fulfilled") {
      const readingData = getArray(results[2].value, [
        "readings", "data", "results"
      ]);

      setReadings(readingData);
    } else {
      errors.push(`Readings: ${results[2].reason?.message || "Unknown error"}`);
      console.error("Readings API error:", results[2].reason);
    }

    setError(errors.join(" | "));
    setLoading(false);
  }

  useEffect(() => {
    loadData();

    const timer = setInterval(loadData, 15000);

    return () => clearInterval(timer);
  }, []);

  function showNotice(message) {
    setNotice(message);
    setTimeout(() => setNotice(""), 3000);
  }

  // Manual irrigation control
  async function controlIrrigation(plant, action) {
    try {
      setBusy(true);

      await request(`/api/irrigation/control/${plant.id}`, {
        method: "POST",
        body: JSON.stringify({ action }),
      });

      await loadData();
      showNotice(`${plant.name} irrigation turned ${action.toLowerCase()}.`);
    } catch (err) {
      showNotice(`Control failed: ${err.message}`);
    } finally {
      setBusy(false);
    }
  }

  // Automatic irrigation mode - FIXED
  async function toggleAutomatic(plant) {
    try {
      setBusy(true);

      const isAuto =
        String(
          plant.mode || plant.irrigation_mode || "AUTO"
        ).toUpperCase() === "AUTO";

      const enabled = !isAuto;

      await request(`/api/irrigation/auto/${plant.id}`, {
        method: "POST",
        body: JSON.stringify({ enabled }),
      });

      await loadData();

      showNotice(
        enabled
          ? `Automatic mode enabled for ${plant.name}.`
          : `Automatic mode disabled for ${plant.name}.`
      );
    } catch (err) {
      showNotice(`Mode update failed: ${err.message}`);
    } finally {
      setBusy(false);
    }
  }

  // Sensor simulation
  async function simulate() {
    try {
      setBusy(true);

      await request("/api/irrigation/simulate", {
        method: "POST",
      });

      await loadData();
      showNotice("Sensor readings simulated successfully.");
    } catch (err) {
      showNotice(`Simulation failed: ${err.message}`);
    } finally {
      setBusy(false);
    }
  }

  // Save plant thresholds
  async function saveSettings(plant, min, target) {
    try {
      setBusy(true);

      await request(`/api/settings/${plant.id}`, {
        method: "PUT",
        body: JSON.stringify({
          min_moisture: Number(min),
          target_moisture: Number(target),
        }),
      });

      await loadData();
      showNotice(`${plant.name} settings saved.`);
    } catch (err) {
      showNotice(`Save failed: ${err.message}`);
    } finally {
      setBusy(false);
    }
  }

  const average = Number(dashboard.average_moisture || 0);
  const active = Number(dashboard.active_irrigation || 0);

  return (
    <div className="app-shell">

      {/* SIDEBAR */}
      <aside className={`sidebar ${sidebarOpen ? "sidebar-open" : ""}`}>
        <div className="brand">
          <div className="brand-icon">
            <Sprout size={24} />
          </div>

          <div>
            <h2>smart<span>grow</span></h2>
            <small>INTELLIGENT AGRICULTURE</small>
          </div>

          <button
            className="mobile-close"
            onClick={() => setSidebarOpen(false)}
          >
            <X size={20} />
          </button>
        </div>

        <div className="side-label">WORKSPACE</div>

        <nav>
          {navigation.map((item) => {
            const Icon = item.icon;

            return (
              <button
                key={item.id}
                className={`nav-item ${page === item.id ? "active" : ""}`}
                onClick={() => {
                  setPage(item.id);
                  setSidebarOpen(false);
                }}
              >
                <Icon size={19} />
                <span>{item.label}</span>

                {page === item.id && (
                  <ChevronRight size={16} className="nav-arrow" />
                )}
              </button>
            );
          })}
        </nav>

        <div className="sidebar-bottom">
          <div className="environment-card">
            <div className="environment-icon">
              <Sun size={20} />
            </div>

            <div>
              <strong>Growing smarter</strong>
              <p>Every drop counts.</p>
            </div>
          </div>

          <div className="profile">
            <div className="avatar">SG</div>

            <div className="profile-text">
              <strong>SmartGrow Admin</strong>
              <small>Plant manager</small>
            </div>

            <Settings size={17} />
          </div>
        </div>
      </aside>

      {sidebarOpen && (
        <div
          className="mobile-overlay"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* MAIN CONTENT */}
      <main className="main-area">

        {/* TOP BAR */}
        <header className="topbar">
          <div className="topbar-left">
            <button
              className="menu-button"
              onClick={() => setSidebarOpen(true)}
            >
              <Menu size={22} />
            </button>

            <div className="breadcrumb">
              Workspace <span>/</span>
              <strong>
                {navigation.find(n => n.id === page)?.label}
              </strong>
            </div>
          </div>

          <div className="topbar-right">
            <div className="system-status">
              <span /> System operational
            </div>

            <button
              className="icon-button"
              onClick={loadData}
              title="Refresh data"
            >
              <RefreshCw size={18} />
            </button>

            <button className="icon-button notification">
              <Bell size={18} />
              <i />
            </button>
          </div>
        </header>

        <div className="content">

          {error && (
            <div className="error-banner">
              <AlertTriangle size={18} />
              <span>{error}</span>
              <button onClick={loadData}>Retry</button>
            </div>
          )}

          {loading ? (
            <div className="loading-screen">
              <LoaderCircle className="spin" size={32} />
              <p>Preparing your garden dashboard...</p>
            </div>
          ) : (
            <>
              {page === "overview" && (
                <Overview
                  plants={plants}
                  dashboard={dashboard}
                  average={average}
                  active={active}
                  readings={readings}
                  busy={busy}
                  onSimulate={simulate}
                  onNavigate={setPage}
                />
              )}

              {page === "plants" && (
                <PlantsPage
                  plants={plants}
                  onNavigate={setPage}
                />
              )}

              {page === "irrigation" && (
                <IrrigationPage
                  plants={plants}
                  busy={busy}
                  onControl={controlIrrigation}
                  onAutomatic={toggleAutomatic}
                />
              )}

              {page === "analytics" && (
                <AnalyticsPage
                  readings={readings}
                  plants={plants}
                />
              )}

              {page === "settings" && (
                <SettingsPage
                  plants={plants}
                  busy={busy}
                  onSave={saveSettings}
                />
              )}
            </>
          )}

          <footer className="footer">
            <span>
              © 2026 SmartGrow. Smart irrigation, sustainable future.
            </span>

            <span>
              <span className="footer-dot" />
              Sensor data is simulated
            </span>
          </footer>
        </div>
      </main>

      {notice && (
        <div className="toast">
          <CheckCircle2 size={19} />
          {notice}
        </div>
      )}
    </div>
  );
}


// PAGE HEADING
function PageHeading({ eyebrow, title, description, action }) {
  return (
    <div className="page-heading">
      <div>
        <div className="eyebrow">{eyebrow}</div>
        <h1>{title}</h1>
        <p>{description}</p>
      </div>

      {action}
    </div>
  );
}


// OVERVIEW PAGE
function Overview({
  plants,
  dashboard,
  average,
  active,
  readings,
  busy,
  onSimulate,
  onNavigate,
}) {
  const chartData = readings.slice(-12).map((item, index) => ({
    time: item.timestamp
      ? new Date(item.timestamp).toLocaleTimeString([], {
          hour: "2-digit",
          minute: "2-digit",
        })
      : `Reading ${index + 1}`,

    moisture: Number(item.moisture ?? item.moisture_level ?? 0),
  }));

  const lowPlants = plants.filter(
    p => Number(p.moisture) <= Number(p.min_moisture)
  );

  return (
    <>
      <PageHeading
        eyebrow="YOUR GARDEN AT A GLANCE"
        title="Good day, Gardener."
        description="Here's what's happening in your garden today."
        action={
          <button
            className="primary-button"
            onClick={onSimulate}
            disabled={busy}
          >
            <RefreshCw size={17} className={busy ? "spin" : ""} />
            Simulate readings
          </button>
        }
      />

      <section className="welcome-banner">
        <div className="welcome-content">
          <span className="welcome-tag">
            <Leaf size={14} /> GROW WITH INTELLIGENCE
          </span>

          <h2>
            A healthier garden<br />
            starts with <em>every drop.</em>
          </h2>

          <p>
            Monitor moisture, manage irrigation and help your
            plants thrive with SmartGrow.
          </p>

          <button
            className="banner-button"
            onClick={() => onNavigate("plants")}
          >
            Explore your plants <ChevronRight size={16} />
          </button>
        </div>

        <div className="banner-art">
          <div className="sun-circle" />
          <div className="plant-illustration">
            <Sprout size={138} strokeWidth={1.05} />
          </div>
          <div className="floating-drop"><Droplets size={22} /></div>
          <div className="floating-leaf"><Leaf size={23} /></div>
        </div>
      </section>

      <div className="section-heading">
        <div>
          <h2>Garden overview</h2>
          <p>Your garden's current performance</p>
        </div>

        <span className="live-label"><span /> LIVE DATA</span>
      </div>

      <section className="stats-grid">
        <StatCard
          icon={Sprout}
          label="Total plants"
          value={dashboard.total_plants ?? plants.length}
          unit="plants"
          detail="Across your garden"
          tone="green"
        />

        <StatCard
          icon={Droplets}
          label="Average moisture"
          value={average.toFixed(1)}
          unit="%"
          detail="Garden-wide moisture"
          tone="blue"
        />

        <StatCard
          icon={Power}
          label="Active irrigation"
          value={active}
          unit="systems"
          detail="Currently watering"
          tone="orange"
        />

        <StatCard
          icon={Activity}
          label="Need attention"
          value={lowPlants.length}
          unit="plants"
          detail="Below minimum moisture"
          tone="rose"
        />
      </section>

      <div className="dashboard-grid">
        <section className="panel moisture-panel">
          <div className="panel-heading">
            <div>
              <h3>Moisture activity</h3>
              <p>Latest recorded sensor readings</p>
            </div>

            <span className="chart-legend">
              <i /> Moisture %
            </span>
          </div>

          {chartData.length > 0 ? (
            <div className="chart-wrap">
              <ResponsiveContainer width="100%" height={245}>
                <AreaChart data={chartData}>
                  <defs>
                    <linearGradient
                      id="moistureFill"
                      x1="0"
                      y1="0"
                      x2="0"
                      y2="1"
                    >
                      <stop offset="0%" stopColor="#638b68" stopOpacity={0.24} />
                      <stop offset="95%" stopColor="#638b68" stopOpacity={0} />
                    </linearGradient>
                  </defs>

                  <CartesianGrid
                    strokeDasharray="3 5"
                    vertical={false}
                    stroke="#e9ede5"
                  />

                  <XAxis
                    dataKey="time"
                    tick={{ fontSize: 11, fill: "#89938a" }}
                    axisLine={false}
                    tickLine={false}
                  />

                  <YAxis
                    domain={[0, 100]}
                    tick={{ fontSize: 11, fill: "#89938a" }}
                    axisLine={false}
                    tickLine={false}
                  />

                  <Tooltip />

                  <Area
                    type="monotone"
                    dataKey="moisture"
                    stroke="#638b68"
                    strokeWidth={2.5}
                    fill="url(#moistureFill)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <EmptyChart message="No historical readings yet." />
          )}
        </section>

        <section className="panel attention-panel">
          <div className="panel-heading">
            <div>
              <h3>Plant health</h3>
              <p>Moisture status by plant</p>
            </div>

            <button
              className="text-button"
              onClick={() => onNavigate("plants")}
            >
              View all <ChevronRight size={15} />
            </button>
          </div>

          <div className="health-list">
            {plants.map(plant => (
              <PlantMini key={plant.id} plant={plant} />
            ))}

            {plants.length === 0 && (
              <p className="empty-message">No plants registered.</p>
            )}
          </div>
        </section>
      </div>

      <section className="panel plant-table-panel">
        <div className="panel-heading">
          <div>
            <h3>Your plants</h3>
            <p>Quick view of your growing space</p>
          </div>

          <button
            className="text-button"
            onClick={() => onNavigate("plants")}
          >
            All plants <ChevronRight size={15} />
          </button>
        </div>

        <div className="table-scroll">
          <table>
            <thead>
              <tr>
                <th>PLANT</th>
                <th>MOISTURE</th>
                <th>MINIMUM</th>
                <th>TARGET</th>
                <th>IRRIGATION</th>
                <th>HEALTH</th>
              </tr>
            </thead>

            <tbody>
              {plants.map(plant => (
                <PlantRow key={plant.id} plant={plant} />
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </>
  );
}


// STATISTICS CARD
function StatCard({ icon: Icon, label, value, unit, detail, tone }) {
  return (
    <div className="stat-card">
      <div className={`stat-icon ${tone}`}>
        <Icon size={20} />
      </div>

      <div className="stat-label">{label}</div>

      <div className="stat-value">
        {value}
        <small>{unit}</small>
      </div>

      <div className="stat-detail">{detail}</div>
    </div>
  );
}


// PLANT HEALTH
function getHealth(plant) {
  const moisture = Number(plant.moisture);
  const min = Number(plant.min_moisture);
  const target = Number(plant.target_moisture);

  if (moisture <= min) {
    return { label: "Needs water", type: "danger" };
  }

  if (moisture >= target) {
    return { label: "Optimal", type: "good" };
  }

  return { label: "Moderate", type: "warning" };
}


function PlantMini({ plant }) {
  const health = getHealth(plant);

  return (
    <div className="mini-plant">
      <div className="mini-plant-icon">
        <Leaf size={19} />
      </div>

      <div className="mini-plant-info">
        <strong>{plant.name}</strong>
        <small>{health.label}</small>
      </div>

      <div className="mini-moisture">{plant.moisture}%</div>

      <div className="mini-progress">
        <span
          style={{
            width: `${Math.max(0, Math.min(100, Number(plant.moisture)))}%`,
          }}
        />
      </div>
    </div>
  );
}


function PlantRow({ plant }) {
  const health = getHealth(plant);

  return (
    <tr>
      <td>
        <div className="table-plant">
          <span><Leaf size={17} /></span>
          <strong>{plant.name}</strong>
        </div>
      </td>

      <td><strong>{plant.moisture}%</strong></td>
      <td>{plant.min_moisture}%</td>
      <td>{plant.target_moisture}%</td>

      <td>
        <span
          className={`status-pill ${
            String(plant.irrigation_status).toLowerCase() === "on"
              ? "watering"
              : "idle"
          }`}
        >
          <i />
          {plant.irrigation_status || "OFF"}
        </span>
      </td>

      <td>
        <span className={`health-pill ${health.type}`}>
          {health.label}
        </span>
      </td>
    </tr>
  );
}


// PLANTS PAGE
function PlantsPage({ plants, onNavigate }) {
  return (
    <>
      <PageHeading
        eyebrow="YOUR GROWING SPACE"
        title="My Plants"
        description="Get to know how each of your plants is doing."
        action={
          <button
            className="secondary-button"
            onClick={() => onNavigate("settings")}
          >
            <Settings size={16} /> Plant settings
          </button>
        }
      />

      <div className="plant-card-grid">
        {plants.map((plant, index) => {
          const health = getHealth(plant);

          return (
            <article className="plant-card" key={plant.id}>
              <div className={`plant-card-art art-${index % 4}`}>
                <div className="plant-card-circle">
                  <Sprout size={66} strokeWidth={1.15} />
                </div>

                <span className={`health-pill ${health.type}`}>
                  {health.label}
                </span>
              </div>

              <div className="plant-card-body">
                <div className="plant-card-kicker">
                  GARDEN PLANT 0{index + 1}
                </div>

                <h3>{plant.name}</h3>

                <div className="plant-moisture-row">
                  <span>Soil moisture</span>
                  <strong>{plant.moisture}%</strong>
                </div>

                <div className="progress-track">
                  <span
                    style={{
                      width: `${Math.max(0, Math.min(100, Number(plant.moisture)))}%`,
                    }}
                  />
                </div>

                <div className="plant-limits">
                  <span>Minimum <b>{plant.min_moisture}%</b></span>
                  <span>Target <b>{plant.target_moisture}%</b></span>
                </div>

                <div className="plant-card-bottom">
                  <span
                    className={`status-pill ${
                      String(plant.irrigation_status).toLowerCase() === "on"
                        ? "watering"
                        : "idle"
                    }`}
                  >
                    <i />
                    Irrigation {plant.irrigation_status || "OFF"}
                  </span>
                </div>
              </div>
            </article>
          );
        })}

        {plants.length === 0 && (
          <p>No plants found. Check the Plants API.</p>
        )}
      </div>
    </>
  );
}


// IRRIGATION PAGE
function IrrigationPage({ plants, busy, onControl, onAutomatic }) {
  return (
    <>
      <PageHeading
        eyebrow="WATER MANAGEMENT"
        title="Irrigation control"
        description="Manage watering modes and control each plant's irrigation."
      />

      <div className="irrigation-note">
        <Droplets size={21} />

        <div>
          <strong>Smart irrigation system</strong>
          <p>
            Automatic mode uses each plant's moisture thresholds
            to decide when watering should start and stop.
          </p>
        </div>
      </div>

      <div className="irrigation-grid">
        {plants.map(plant => {
          const isOn =
            String(plant.irrigation_status).toUpperCase() === "ON";

          const isAuto =
            String(plant.mode || plant.irrigation_mode || "AUTO").toUpperCase() === "AUTO";

          return (
            <article className="panel irrigation-card" key={plant.id}>
              <div className="irrigation-card-top">
                <div className="irrigation-plant-icon">
                  <Sprout size={23} />
                </div>

                <span className={`status-pill ${isOn ? "watering" : "idle"}`}>
                  <i />
                  {isOn ? "Watering" : "Not watering"}
                </span>
              </div>

              <h3>{plant.name}</h3>
              <p className="muted">Current soil moisture</p>

              <div className="irrigation-reading">
                {plant.moisture}<small>%</small>
              </div>

              <div className="progress-track">
                <span
                  style={{
                    width: `${Math.max(0, Math.min(100, Number(plant.moisture)))}%`,
                  }}
                />
              </div>

              <div className="irrigation-thresholds">
                <span>Min. {plant.min_moisture}%</span>
                <span>Target {plant.target_moisture}%</span>
              </div>

              <div className="mode-row">
                <span>Automatic mode</span>

                <button
                  disabled={busy}
                  className={`switch ${isAuto ? "switch-on" : ""}`}
                  onClick={() => onAutomatic(plant)}
                  aria-label="Toggle automatic mode"
                >
                  <i />
                </button>
              </div>

              <div className="control-buttons">
                <button
                  disabled={busy || isAuto}
                  className="water-on"
                  onClick={() => onControl(plant, "ON")}
                >
                  <Power size={15} /> Turn ON
                </button>

                <button
                  disabled={busy || isAuto}
                  className="water-off"
                  onClick={() => onControl(plant, "OFF")}
                >
                  <Power size={15} /> Turn OFF
                </button>
              </div>

              {isAuto && (
                <small className="auto-hint">
                  Manual controls are disabled in automatic mode.
                </small>
              )}
            </article>
          );
        })}
      </div>
    </>
  );
}


// ANALYTICS PAGE
function AnalyticsPage({ readings, plants }) {
  const chartData = readings.map((item, index) => ({
    time: item.timestamp
      ? new Date(item.timestamp).toLocaleString()
      : `#${index + 1}`,

    moisture: Number(item.moisture ?? item.moisture_level ?? 0),
    plant: item.plant_name || item.name || "Plant",
  }));

  const grouped = plants.map(plant => ({
    name: plant.name,
    moisture: Number(plant.moisture),
    minimum: Number(plant.min_moisture),
    target: Number(plant.target_moisture),
  }));

  return (
    <>
      <PageHeading
        eyebrow="GARDEN INSIGHTS"
        title="Analytics"
        description="Understand moisture levels and monitor your garden's performance."
      />

      <div className="stats-grid analytics-stats">
        <StatCard
          icon={Activity}
          label="Recorded readings"
          value={readings.length}
          unit="records"
          detail="Available sensor records"
          tone="green"
        />

        <StatCard
          icon={Droplets}
          label="Plants monitored"
          value={plants.length}
          unit="plants"
          detail="Connected to dashboard"
          tone="blue"
        />
      </div>

      <section className="panel analytics-panel">
        <div className="panel-heading">
          <div>
            <h3>Moisture history</h3>
            <p>Recorded soil moisture readings</p>
          </div>

          <span className="chart-legend"><i /> Moisture %</span>
        </div>

        {chartData.length ? (
          <div className="large-chart">
            <ResponsiveContainer width="100%" height={330}>
              <AreaChart data={chartData}>
                <defs>
                  <linearGradient
                    id="analyticsFill"
                    x1="0"
                    y1="0"
                    x2="0"
                    y2="1"
                  >
                    <stop offset="0%" stopColor="#638b68" stopOpacity={0.2} />
                    <stop offset="100%" stopColor="#638b68" stopOpacity={0} />
                  </linearGradient>
                </defs>

                <CartesianGrid
                  strokeDasharray="3 5"
                  vertical={false}
                  stroke="#e9ede5"
                />

                <XAxis dataKey="time" hide />

                <YAxis
                  domain={[0, 100]}
                  tick={{ fontSize: 11, fill: "#89938a" }}
                  axisLine={false}
                  tickLine={false}
                />

                <Tooltip />

                <Area
                  type="monotone"
                  dataKey="moisture"
                  stroke="#638b68"
                  strokeWidth={2.5}
                  fill="url(#analyticsFill)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        ) : (
          <EmptyChart message="No readings available yet." />
        )}
      </section>

      <section className="panel analytics-panel">
        <div className="panel-heading">
          <div>
            <h3>Plant moisture comparison</h3>
            <p>Current moisture compared with target levels</p>
          </div>
        </div>

        <div className="large-chart">
          <ResponsiveContainer width="100%" height={280}>
            <BarChart data={grouped} barGap={8}>
              <CartesianGrid
                strokeDasharray="3 5"
                vertical={false}
                stroke="#e9ede5"
              />

              <XAxis
                dataKey="name"
                tick={{ fontSize: 11, fill: "#89938a" }}
                axisLine={false}
                tickLine={false}
              />

              <YAxis
                domain={[0, 100]}
                tick={{ fontSize: 11, fill: "#89938a" }}
                axisLine={false}
                tickLine={false}
              />

              <Tooltip />

              <Bar
                dataKey="moisture"
                name="Current moisture"
                fill="#668d6b"
                radius={[5, 5, 0, 0]}
              />

              <Bar
                dataKey="target"
                name="Target moisture"
                fill="#d7c8a3"
                radius={[5, 5, 0, 0]}
              />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </section>
    </>
  );
}


// SETTINGS PAGE
function SettingsPage({ plants, busy, onSave }) {
  const [values, setValues] = useState({});

  useEffect(() => {
    const initial = {};

    plants.forEach(plant => {
      initial[plant.id] = {
        min: plant.min_moisture,
        target: plant.target_moisture,
      };
    });

    setValues(initial);
  }, [plants]);

  function update(id, field, value) {
    setValues(old => ({
      ...old,
      [id]: {
        ...old[id],
        [field]: value,
      },
    }));
  }

  return (
    <>
      <PageHeading
        eyebrow="PERSONALISE YOUR GARDEN"
        title="Settings"
        description="Set moisture thresholds to match the needs of each plant."
      />

      <div className="settings-intro">
        <Settings size={20} />

        <div>
          <strong>Moisture preferences</strong>
          <p>
            Automatic irrigation starts when moisture falls to or
            below the minimum and stops when it reaches the target.
          </p>
        </div>
      </div>

      <div className="settings-list">
        {plants.map(plant => {
          const value = values[plant.id] || {
            min: plant.min_moisture,
            target: plant.target_moisture,
          };

          return (
            <section className="panel setting-card" key={plant.id}>
              <div className="setting-plant">
                <div className="irrigation-plant-icon">
                  <Leaf size={21} />
                </div>

                <div>
                  <h3>{plant.name}</h3>
                  <p>Individual moisture thresholds</p>
                </div>
              </div>

              <div className="setting-fields">
                <label>
                  Minimum moisture (%)

                  <input
                    type="number"
                    min="0"
                    max="99"
                    value={value.min}
                    onChange={e => update(plant.id, "min", e.target.value)}
                  />
                </label>

                <label>
                  Target moisture (%)

                  <input
                    type="number"
                    min="1"
                    max="100"
                    value={value.target}
                    onChange={e => update(plant.id, "target", e.target.value)}
                  />
                </label>
              </div>

              <div className="setting-footer">
                <span>
                  Current moisture: <strong>{plant.moisture}%</strong>
                </span>

                <button
                  className="primary-button"
                  disabled={
                    busy ||
                    value.min === "" ||
                    value.target === "" ||
                    Number(value.min) < 0 ||
                    Number(value.target) > 100 ||
                    Number(value.min) >= Number(value.target)
                  }
                  onClick={() =>
                    onSave(plant, value.min, value.target)
                  }
                >
                  Save changes
                </button>
              </div>
            </section>
          );
        })}
      </div>
    </>
  );
}


// EMPTY CHART
function EmptyChart({ message }) {
  return (
    <div className="empty-chart">
      <ChartNoAxesCombined size={32} />
      <p>{message}</p>
      <small>Simulate readings to populate this chart.</small>
    </div>
  );
}

export default App;
