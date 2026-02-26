function normalizeText(value: string) {
  return value.toLowerCase().replace(/\s+/g, " ").trim();
}

function hasAny(text: string, patterns: RegExp[]) {
  return patterns.some((pattern) => pattern.test(text));
}

function toStringArray(value: unknown) {
  if (!Array.isArray(value)) {
    return [] as string[];
  }
  return value.map((item) => String(item).trim()).filter(Boolean);
}

export function extractManagerDirectivePatch(message: string) {
  const normalized = normalizeText(message);
  if (!normalized) {
    return null;
  }

  const patch: Record<string, unknown> = {};

  if (hasAny(normalized, [/high budget/, /premium lead/, /big budget/, /enterprise lead/])) {
    patch.lead_priority_strategy = "high_budget_first";
    patch.qualification_strictness = "high";
  }

  if (hasAny(normalized, [/fast close/, /quick close/, /close fast/, /urgent close/])) {
    patch.lead_priority_strategy = "fast_closure";
  }

  if (hasAny(normalized, [/book meeting/, /schedule call/, /book call/, /demo call/, /calendar/])) {
    patch.meeting_booking_enabled = true;
  }

  if (hasAny(normalized, [/ask email/, /collect email/, /email first/])) {
    patch.mandatory_fields = ["email"];
  }

  if (hasAny(normalized, [/ask phone/, /collect phone/, /phone first/, /mobile number/])) {
    patch.mandatory_fields = Array.from(new Set([...(patch.mandatory_fields as string[] | undefined ?? []), "phone"]));
  }

  if (hasAny(normalized, [/ask budget/, /collect budget/, /budget first/])) {
    patch.mandatory_fields = Array.from(new Set([...(patch.mandatory_fields as string[] | undefined ?? []), "budget"]));
  }

  if (hasAny(normalized, [/short reply/, /concise/, /brief reply/, /keep it short/])) {
    patch.response_style = "concise";
  } else if (hasAny(normalized, [/detailed reply/, /explain deeply/, /long response/])) {
    patch.response_style = "detailed";
  }

  if (hasAny(normalized, [/hindi/, /hinglish/])) {
    patch.language_preference = "hindi";
  } else if (hasAny(normalized, [/english only/, /use english/])) {
    patch.language_preference = "english";
  }

  if (Object.keys(patch).length === 0) {
    return null;
  }

  patch.last_manager_command = message.trim().slice(0, 400);
  patch.last_manager_command_at = new Date().toISOString();
  return patch;
}

export function mergeManagerDirectivePatch(
  existing: Record<string, unknown>,
  patch: Record<string, unknown> | null,
) {
  if (!patch) {
    return existing;
  }

  const next = { ...existing };
  Object.entries(patch).forEach(([key, value]) => {
    if (key === "mandatory_fields") {
      const prior = toStringArray(next.mandatory_fields);
      const merged = Array.from(new Set([...prior, ...toStringArray(value)]));
      next.mandatory_fields = merged;
      return;
    }
    next[key] = value;
  });

  const commandHistory = toStringArray(next.manager_command_history);
  const latest = typeof patch.last_manager_command === "string" ? patch.last_manager_command : "";
  if (latest) {
    commandHistory.push(latest);
    next.manager_command_history = Array.from(new Set(commandHistory)).slice(-40);
  }

  return next;
}

export function buildManagerDirectiveRuntimeBrief(rules: Record<string, unknown>) {
  const lines: string[] = [];

  const priority = typeof rules.lead_priority_strategy === "string" ? rules.lead_priority_strategy : "";
  if (priority) {
    lines.push(`- Lead priority strategy: ${priority}`);
  }

  const strictness = typeof rules.qualification_strictness === "string" ? rules.qualification_strictness : "";
  if (strictness) {
    lines.push(`- Qualification strictness: ${strictness}`);
  }

  const style = typeof rules.response_style === "string" ? rules.response_style : "";
  if (style) {
    lines.push(`- Response style: ${style}`);
  }

  const language = typeof rules.language_preference === "string" ? rules.language_preference : "";
  if (language) {
    lines.push(`- Language preference: ${language}`);
  }

  const mandatoryFields = toStringArray(rules.mandatory_fields);
  if (mandatoryFields.length > 0) {
    lines.push(`- Mandatory fields before progression: ${mandatoryFields.join(", ")}`);
  }

  const meetingBookingEnabled = rules.meeting_booking_enabled === true;
  if (meetingBookingEnabled) {
    lines.push("- Meeting booking workflow: enabled");
  }

  if (lines.length === 0) {
    return "";
  }

  return ["MANAGER DIRECTIVE RUNTIME", ...lines].join("\n");
}

