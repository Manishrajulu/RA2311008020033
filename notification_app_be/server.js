const express = require("express");
const http = require("http");

const app = express();
const PORT = process.env.PORT || 4000;

const EXTERNAL_HOST = "20.244.56.144";
const EXTERNAL_PATH = "/evaluation-service/logs";

app.use(express.json());

// CORS — allow frontend dev server
app.use((req, res, next) => {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type, Authorization");
  if (req.method === "OPTIONS") return res.sendStatus(204);
  next();
});

// Root route — health check
app.get("/", (req, res) => {
  res.json({
    status: "ok",
    service: "notification-app-be",
    message: "Backend is running.",
    timestamp: new Date().toISOString(),
  });
});

// Proxy route — forwards log payloads to the external evaluation API
app.post("/api/log", (req, res) => {
  const authHeader = req.headers["authorization"];
  const payload = JSON.stringify(req.body);

  console.log("[Proxy] Received log payload:", req.body);

  if (!authHeader) {
    return res.status(401).json({ error: "Missing Authorization header" });
  }

  const options = {
    hostname: EXTERNAL_HOST,
    path: EXTERNAL_PATH,
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "Content-Length": Buffer.byteLength(payload),
      Authorization: authHeader,
    },
    timeout: 8000,
  };

  console.log(`[Proxy] Forwarding to: http://${EXTERNAL_HOST}${EXTERNAL_PATH}`);

  const externalReq = http.request(options, (externalRes) => {
    let data = "";
    externalRes.on("data", (chunk) => (data += chunk));
    externalRes.on("end", () => {
      console.log(`[Proxy] External API responded: ${externalRes.statusCode} — ${data}`);
      res.status(externalRes.statusCode).send(data);
    });
  });

  externalReq.on("timeout", () => {
    console.error("[Proxy] Request to external API timed out");
    externalReq.destroy();
    res.status(504).json({ error: "External API timed out" });
  });

  externalReq.on("error", (err) => {
    console.error("[Proxy] Failed to reach external API:", err.message);
    res.status(502).json({ error: "Failed to reach external logging API", detail: err.message });
  });

  externalReq.write(payload);
  externalReq.end();
});

app.listen(PORT, () => {
  console.log(`[Server] notification-app-be running on http://localhost:${PORT}`);
});
