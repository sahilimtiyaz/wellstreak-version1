export function inferCurrency(countryCode?: string | null) {
  if (!countryCode) {
    return "USD";
  }
  return countryCode.toUpperCase() === "IN" ? "INR" : "USD";
}

export function formatPrice(params: { amountInInr: number; currency: string }) {
  if (params.currency === "INR") {
    return `INR ${params.amountInInr.toLocaleString("en-IN")}`;
  }

  const usdValue = params.amountInInr / 83;
  return `USD ${usdValue.toFixed(0)}`;
}
