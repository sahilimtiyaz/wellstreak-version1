import { ok } from "@/lib/api";

function parseBooleanFlag(value: string | undefined, defaultValue: boolean) {
  if (typeof value !== "string") {
    return defaultValue;
  }
  const normalized = value.trim().toLowerCase();
  if (["true", "1", "yes", "on"].includes(normalized)) {
    return true;
  }
  if (["false", "0", "no", "off"].includes(normalized)) {
    return false;
  }
  return defaultValue;
}

export async function GET() {
  // Revert command keyword: "fixIP" => set both flags to false.
  const integrationTempMode = parseBooleanFlag(process.env.INTEGRATION_TEMP_MODE, false);
  const paymentTempMode = parseBooleanFlag(process.env.PAYMENT_TEMP_MODE, false);

  return ok({
    integrationTempMode,
    paymentTempMode,
  });
}
