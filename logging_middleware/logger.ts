const API_URL = "http://20.207.122.201/evaluation-service/logs";

type LogLevel = "info" | "warn" | "error";

interface LogPayload {
  stack: string;
  level: LogLevel;
  package: string;
  message: string;
}

/**
 * Sends a structured log entry to the external logging API.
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
  const accessToken = import.meta.env.VITE_ACCESS_TOKEN;

  if (!accessToken) {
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

  try {
    const response = await fetch(API_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${accessToken}`,
      },
      body: JSON.stringify(payload),
    });

    if (!response.ok) {
      console.error(
        `[Logger] Failed to send log. Status: ${response.status} ${response.statusText}`
      );
    } else {
      console.log(
        `[Logger] Log sent successfully — [${level.toUpperCase()}] ${message}`
      );
    }
  } catch (error) {
    console.error("[Logger] Network error while sending log:", error);
  }
}
