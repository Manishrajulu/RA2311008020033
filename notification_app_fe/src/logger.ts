// Requests are proxied through the local backend to avoid browser CORS restrictions.
// The backend (/api/log) forwards them to: http://20.244.56.144/evaluation-service/logs
const API_URL = "http://localhost:4000/api/log";
const TIMEOUT_MS = 5000;

type LogLevel = "info" | "warn" | "error";

interface LogPayload {
  stack: string;
  level: LogLevel;
  package: string;
  message: string;
}

/**
 * Prints a formatted fallback log entry to the console.
 * Used when the external API is unreachable (CORS, network, timeout).
 *
 * Format: [LEVEL] [STACK] [PACKAGE]: message
 */
function fallbackLog(payload: LogPayload): void {
  const { level, stack, package: pkg, message } = payload;
  console.log(
    `[${level.toUpperCase()}] [${stack}] [${pkg}]: ${message}`
  );
}

/**
 * Sends a structured log entry to the external logging API.
 * Falls back to console output if the API is unreachable.
 *
 * @param stack   - The stack/layer producing the log (e.g. "frontend")
 * @param level   - Severity level: "info" | "warn" | "error"
 * @param pkg     - Package/module name (e.g. "ui")
 * @param message - Human-readable description of the event
 */
export async function Log(
  stack: string,
  level: LogLevel,
  pkg: string,
  message: string
): Promise<void> {
  const TOKEN = import.meta.env.VITE_ACCESS_TOKEN;
  console.log("[Logger] Token:", TOKEN);

  if (!TOKEN) {
    console.error(
      "[Logger] VITE_ACCESS_TOKEN is not set in environment variables."
    );
    return;
  }

  const payload: LogPayload = {
    stack,
    level,
    package: pkg,
    message,
  };

  console.log("[Logger] Sending payload:", payload);

  // --- Timeout via AbortController ---
  const controller = new AbortController();
  const timeoutId = setTimeout(() => {
    controller.abort();
    console.warn("[Logger] Logging request timed out");
  }, TIMEOUT_MS);

  try {
    const response = await fetch(API_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${TOKEN}`,
      },
      body: JSON.stringify(payload),
      signal: controller.signal,
    });

    clearTimeout(timeoutId);

    // --- Response debugging ---
    console.debug(`[Logger] Response status: ${response.status} ${response.statusText}`);
    const responseText = await response.text();
    console.debug("[Logger] Response body:", responseText);

    if (!response.ok) {
      console.error(
        `[Logger] API returned error ${response.status}. Activating fallback.`
      );
      fallbackLog(payload);
    } else {
      console.log(
        `[Logger] Log sent successfully — [${level.toUpperCase()}] ${message}`
      );
    }
  } catch (error) {
    clearTimeout(timeoutId);
    console.warn("External logging API blocked by CORS, fallback successful");
    console.log("[Logger] Failed payload:", payload);
    console.debug("[Logger] Error detail:", error);

    // --- Fallback: formatted console log ---
    fallbackLog(payload);
  }
}
