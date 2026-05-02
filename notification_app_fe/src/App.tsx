import { useState } from "react";
import { Log } from "./logger";
import "./index.css";

type LogLevel = "info" | "warn" | "error";

interface LogEntry {
  id: number;
  level: LogLevel;
  message: string;
  timestamp: string;
  status: "sending" | "success" | "error";
}

const LOG_CONFIG: {
  level: LogLevel;
  label: string;
  description: string;
  icon: string;
}[] = [
  {
    level: "info",
    label: "Info Log",
    description: "User viewed the notification dashboard",
    icon: "ℹ",
  },
  {
    level: "warn",
    label: "Warning Log",
    description: "Notification delivery delayed — retrying",
    icon: "⚠",
  },
  {
    level: "error",
    label: "Error Log",
    description: "Failed to fetch notifications from server",
    icon: "✕",
  },
];

export default function App() {
  const [logs, setLogs] = useState<LogEntry[]>([]);
  const [loading, setLoading] = useState<LogLevel | null>(null);

  const handleLog = async (level: LogLevel, message: string) => {
    const id = Date.now();
    const timestamp = new Date().toLocaleTimeString();

    // Add entry as "sending"
    setLogs((prev) => [
      { id, level, message, timestamp, status: "sending" },
      ...prev,
    ]);
    setLoading(level);

    try {
      await Log("frontend", level, "ui", message);
      setLogs((prev) =>
        prev.map((entry) =>
          entry.id === id ? { ...entry, status: "success" } : entry
        )
      );
    } catch {
      setLogs((prev) =>
        prev.map((entry) =>
          entry.id === id ? { ...entry, status: "error" } : entry
        )
      );
    } finally {
      setLoading(null);
    }
  };

  return (
    <div className="app">
      {/* Header */}
      <header className="header">
        <div className="header-inner">
          <div className="logo">
            <span className="logo-icon">⬡</span>
            <span className="logo-text">LogMiddleware</span>
          </div>
          <div className="header-badge">v1.0.0</div>
        </div>
      </header>

      {/* Hero */}
      <main className="main">
        <section className="hero">
          <div className="hero-tag">Logging Middleware System</div>
          <h1 className="hero-title">
            Structured Log
            <span className="gradient-text"> Events</span>
          </h1>
          <p className="hero-subtitle">
            Click any button below to send a structured log to the external API.
            Each event includes stack, level, package, and message.
          </p>
        </section>

        {/* Log Buttons */}
        <section className="button-grid">
          {LOG_CONFIG.map(({ level, label, description, icon }) => (
            <button
              key={level}
              id={`btn-${level}`}
              className={`log-btn log-btn--${level}`}
              onClick={() => handleLog(level, description)}
              disabled={loading !== null}
            >
              <span className="btn-icon">{icon}</span>
              <span className="btn-label">{label}</span>
              <span className="btn-desc">{description}</span>
              {loading === level && <span className="btn-spinner" />}
            </button>
          ))}
        </section>

        {/* Payload Preview */}
        <section className="payload-section">
          <h2 className="section-title">Payload Structure</h2>
          <pre className="payload-preview">{`POST /evaluation-service/logs
Authorization: Bearer <VITE_ACCESS_TOKEN>
Content-Type: application/json

{
  "stack":   "frontend",
  "level":   "info" | "warn" | "error",
  "package": "ui",
  "message": "<descriptive message>"
}`}</pre>
        </section>

        {/* Log Feed */}
        {logs.length > 0 && (
          <section className="log-feed">
            <h2 className="section-title">Activity Feed</h2>
            <ul className="log-list">
              {logs.map((entry) => (
                <li key={entry.id} className={`log-item log-item--${entry.level}`}>
                  <span className={`log-dot log-dot--${entry.level}`} />
                  <span className="log-time">{entry.timestamp}</span>
                  <span className={`log-level-badge log-level-badge--${entry.level}`}>
                    {entry.level.toUpperCase()}
                  </span>
                  <span className="log-msg">{entry.message}</span>
                  <span className={`log-status log-status--${entry.status}`}>
                    {entry.status === "sending"
                      ? "Sending…"
                      : entry.status === "success"
                      ? "✓ Sent"
                      : "✗ Failed"}
                  </span>
                </li>
              ))}
            </ul>
          </section>
        )}
      </main>

      <footer className="footer">
        <p>Logging Middleware · Frontend Track · Stack: <strong>frontend</strong> · Package: <strong>ui</strong></p>
      </footer>
    </div>
  );
}
