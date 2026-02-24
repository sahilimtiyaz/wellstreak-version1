export function toNumber(value: string) {
  const parsed = Number.parseFloat(value);
  return Number.isFinite(parsed) ? parsed : 0;
}

export function clamp(value: number, min: number, max: number) {
  return Math.min(Math.max(value, min), max);
}

export function asCurrency(value: number) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(Number.isFinite(value) ? value : 0);
}

export function asNumber(value: number, digits = 2) {
  if (!Number.isFinite(value)) {
    return "0";
  }
  return value.toLocaleString("en-IN", { maximumFractionDigits: digits });
}

export function asPercent(value: number, digits = 1) {
  if (!Number.isFinite(value)) {
    return "0%";
  }
  return `${value.toFixed(digits)}%`;
}

export function efficiencyBand(score: number) {
  if (score < 40) return "High Risk";
  if (score < 70) return "Moderate";
  if (score < 85) return "Healthy";
  return "High Efficiency";
}

