# notification_system_design.md

# Notification System — System Design

## Project Overview

This project implements a structured **Logging Middleware and Notification System** as part of the Frontend Track evaluation. The system demonstrates how a reusable logging layer can be integrated across a React frontend, sending structured log events to an external API with proper authentication and error handling.

---

## Components

### 1. Frontend — `notification_app_fe`

- **Framework**: React 18 + TypeScript, built with Vite
- **Responsibility**: Provides the user interface for triggering log events
- **Key file**: `src/App.tsx`
- **Features**:
  - Three log-level buttons: **Info**, **Warning**, **Error**
  - Live activity feed showing sent log status
  - Payload structure preview panel
  - Reads `VITE_ACCESS_TOKEN` from `.env` via `import.meta.env`

### 2. Backend — `notification_app_be`

- **Framework**: Node.js + Express
- **Responsibility**: Minimal backend service (health check only)
- **Key file**: `server.js`
- **Route**: `GET /` — returns service health status
- **Note**: Logging is intentionally NOT handled here; it goes directly from the frontend middleware to the external API.

### 3. Logging Middleware — `logging_middleware`

- **Language**: TypeScript
- **Responsibility**: Reusable, production-grade logging function
- **Key file**: `logger.ts`
- **Exported function**:

```typescript
Log(stack, level, package, message): Promise<void>
```

---

## Data Flow

```
User clicks button (Info / Warn / Error)
        │
        ▼
   App.tsx calls Log("frontend", level, "ui", message)
        │
        ▼
   logger.ts reads VITE_ACCESS_TOKEN from import.meta.env
        │
        ▼
   HTTP POST → http://20.207.122.201/evaluation-service/logs
   Headers:
     Authorization: Bearer <token>
     Content-Type: application/json
   Body: { stack, level, package, message }
        │
        ▼
   Response handled → UI feedback updated (Sent / Failed)
```

---

## Logging Mechanism

| Field     | Value (Frontend)             | Description                        |
|-----------|------------------------------|------------------------------------|
| `stack`   | `"frontend"`                 | Identifies which layer logged       |
| `level`   | `"info"` / `"warn"` / `"error"` | Severity of the log event        |
| `package` | `"ui"`                       | Module/package generating the log  |
| `message` | Descriptive string           | Human-readable event description   |

### Access Token Security

- Stored in `.env` as `VITE_ACCESS_TOKEN`
- Accessed via `import.meta.env.VITE_ACCESS_TOKEN` — never hardcoded
- `.env` is included in `.gitignore` to prevent accidental exposure
- `.env.example` is committed as a safe template for collaborators

### Error Handling

- Missing token → logs error to console, does not crash app
- Non-2xx response → logs HTTP status details
- Network failure → caught via `try-catch`, logged to console
- UI reflects log status: `Sending…` → `✓ Sent` / `✗ Failed`

---

## Why Logging is Important

1. **Observability** — Understand what users are doing and where failures occur in real time.
2. **Debugging** — Trace issues through structured, searchable log data rather than guessing.
3. **Auditability** — Maintain a verifiable record of events for compliance or analysis.
4. **Reliability** — Early warning signals (via `warn`/`error` levels) allow proactive responses before failures escalate.
5. **Separation of Concerns** — Externalizing logging into a reusable middleware keeps application code clean and consistent.

---

## Running the Project

### Frontend

```bash
cd notification_app_fe
cp .env.example .env        # Add your real token
npm install
npm run dev
```

### Backend

```bash
cd notification_app_be
npm install
npm start
```

---

## Project Structure

```
logging_project/
├── logging_middleware/
│   └── logger.ts                  # Core reusable Log() function
│
├── notification_app_fe/
│   ├── src/
│   │   ├── App.tsx                # Main UI with log buttons + feed
│   │   ├── logger.ts              # Logger (uses import.meta.env)
│   │   ├── main.tsx               # React entry point
│   │   └── index.css              # Full design system
│   ├── index.html
│   ├── vite.config.ts
│   ├── tsconfig.json
│   ├── tsconfig.node.json
│   ├── package.json
│   ├── .env                       # ← gitignored (real token)
│   └── .env.example               # ← committed (safe template)
│
├── notification_app_be/
│   ├── server.js                  # Express server (health check)
│   └── package.json
│
├── notification_system_design.md  # This file
└── .gitignore
```
