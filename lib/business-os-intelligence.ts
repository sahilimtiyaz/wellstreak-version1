export type PurchaseIntent = "unknown" | "low" | "medium" | "high";

type MessageAnalysisInput = {
  message: string;
  existingLeadScore: number;
};

type LearningCandidate = {
  eventType: string;
  signalStrength: number;
  summary: string;
  suggestionTitle?: string;
  suggestionUpdate?: string;
};

export type MessageAnalysisOutput = {
  tags: string[];
  leadScore: number;
  purchaseIntent: PurchaseIntent;
  shouldEscalate: boolean;
  learningCandidates: LearningCandidate[];
};

function clamp(value: number, min: number, max: number) {
  return Math.min(Math.max(value, min), max);
}

function hasAnyKeyword(text: string, keywords: string[]) {
  return keywords.some((keyword) => text.includes(keyword));
}

function dedupe(values: string[]) {
  return Array.from(new Set(values.filter(Boolean)));
}

export function analyzeInboundMessage(input: MessageAnalysisInput): MessageAnalysisOutput {
  const normalized = input.message.toLowerCase().trim();
  const tags: string[] = [];
  const learningCandidates: LearningCandidate[] = [];
  let delta = 0;
  let shouldEscalate = false;

  const priceKeywords = ["price", "cost", "pricing", "quote", "budget", "discount"];
  const supportKeywords = ["issue", "problem", "error", "not working", "help", "support"];
  const refundKeywords = ["refund", "cancel", "chargeback", "money back"];
  const complaintKeywords = ["angry", "bad service", "worst", "frustrated", "useless", "complaint"];
  const buyingKeywords = ["buy", "purchase", "book", "demo", "interested", "payment"];
  const shippingKeywords = ["shipping", "delivery", "dispatch", "timeline", "eta"];

  if (hasAnyKeyword(normalized, priceKeywords)) {
    tags.push("sales lead");
    delta += 12;
    learningCandidates.push({
      eventType: "pricing_interest",
      signalStrength: 0.7,
      summary: "Customer asked pricing-related questions.",
      suggestionTitle: "Strengthen pricing responses",
      suggestionUpdate: "Add a clear pricing block with value framing and next CTA.",
    });
  }

  if (hasAnyKeyword(normalized, buyingKeywords)) {
    tags.push("interested");
    delta += 16;
    learningCandidates.push({
      eventType: "buying_intent",
      signalStrength: 0.85,
      summary: "Customer showed buying intent signals.",
      suggestionTitle: "Improve conversion close sequence",
      suggestionUpdate: "Use a 2-step close prompt: qualification + booking/payment CTA.",
    });
  }

  if (hasAnyKeyword(normalized, supportKeywords)) {
    tags.push("support request");
    delta += 2;
    learningCandidates.push({
      eventType: "support_request",
      signalStrength: 0.45,
      summary: "Customer requested support or issue handling.",
    });
  }

  if (hasAnyKeyword(normalized, refundKeywords)) {
    tags.push("refund request");
    delta -= 10;
    shouldEscalate = true;
    learningCandidates.push({
      eventType: "refund_risk",
      signalStrength: 0.92,
      summary: "Refund/cancellation keywords detected.",
      suggestionTitle: "Add retention-safe refund path",
      suggestionUpdate: "Create a structured retention playbook before final refund confirmation.",
    });
  }

  if (hasAnyKeyword(normalized, complaintKeywords)) {
    tags.push("complaint");
    delta -= 12;
    shouldEscalate = true;
    learningCandidates.push({
      eventType: "frustration_signal",
      signalStrength: 0.95,
      summary: "High frustration tone detected in customer message.",
      suggestionTitle: "Add calm de-escalation template",
      suggestionUpdate: "Introduce empathy-first response and direct human takeover option.",
    });
  }

  if (hasAnyKeyword(normalized, shippingKeywords)) {
    learningCandidates.push({
      eventType: "delivery_question",
      signalStrength: 0.6,
      summary: "Customer asked delivery/shipping timeline details.",
      suggestionTitle: "Add delivery SLA in training",
      suggestionUpdate: "Always include delivery timeline and expectation setting in replies.",
    });
  }

  if (tags.length === 0) {
    tags.push("general");
    delta += 1;
  }

  const leadScore = clamp(Math.round(input.existingLeadScore + delta), 0, 100);
  const purchaseIntent: PurchaseIntent =
    leadScore >= 75 ? "high" : leadScore >= 45 ? "medium" : leadScore > 0 ? "low" : "unknown";

  return {
    tags: dedupe(tags),
    leadScore,
    purchaseIntent,
    shouldEscalate,
    learningCandidates,
  };
}

export function calculatePerformanceScore(input: {
  conversationsHandled: number;
  resolutionRate: number;
  escalations: number;
  satisfactionScore: number;
  responseTimeMs: number;
}) {
  const convFactor = Math.min(input.conversationsHandled / 100, 1) * 20;
  const resolutionFactor = clamp(input.resolutionRate, 0, 100) * 0.35;
  const satisfactionFactor = clamp(input.satisfactionScore, 0, 100) * 0.30;
  const escalationPenalty = Math.min(input.escalations * 1.8, 20);
  const responsePenalty = input.responseTimeMs > 0 ? Math.min(input.responseTimeMs / 2000, 12) : 0;

  const score = convFactor + resolutionFactor + satisfactionFactor - escalationPenalty - responsePenalty;
  return Number(clamp(score, 0, 100).toFixed(2));
}

