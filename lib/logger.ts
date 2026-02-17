type LogLevel = "info" | "warn" | "error";

type ClientLogPayload = {
  level: LogLevel;
  area: string;
  message: string;
  metadata?: Record<string, unknown>;
};

function normalizeMessage(input: unknown) {
  if (input instanceof Error) {
    return `${input.name}: ${input.message}`;
  }
  if (typeof input === "string") {
    return input;
  }
  return "Unknown error";
}

export async function reportClientLog(payload: ClientLogPayload) {
  try {
    await fetch("/api/logs/client", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
  } catch {
    // no-op by design
  }
}

export async function reportClientError(error: unknown, area: string, metadata?: Record<string, unknown>) {
  return reportClientLog({
    level: "error",
    area,
    message: normalizeMessage(error),
    metadata,
  });
}
