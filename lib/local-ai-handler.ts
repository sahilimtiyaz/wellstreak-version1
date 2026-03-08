import type { EmployeeRole } from "@/lib/types";
import {
  buildLanguageReplyDirective,
  detectConversationLanguage,
  type ConversationLanguage,
} from "@/lib/conversation-language";

type SupportedRole = EmployeeRole | "custom";
type LocalRuleCategory = "pricing" | "hours" | "plan" | "refund" | "faq" | "policy";

export type LocalRuleResponse = {
  category: LocalRuleCategory;
  response: string;
};

type LocalRuleInput = {
  message: string;
  role: SupportedRole;
  companyName?: string;
};

const RULE_SETS: Array<{ category: LocalRuleCategory; patterns: RegExp[] }> = [
  {
    category: "pricing",
    patterns: [/\bpricing\b/i, /\bprice\b/i, /\bcost\b/i, /\bcharges?\b/i, /\bhow much\b/i, /\bquote\b/i],
  },
  {
    category: "hours",
    patterns: [/\bhours?\b/i, /\b24\/?7\b/i, /\bsupport time\b/i, /\bavailability\b/i, /\bopen now\b/i],
  },
  {
    category: "plan",
    patterns: [/\bplan\b/i, /\bsubscription\b/i, /\btrial\b/i, /\bupgrade\b/i, /\bdowngrade\b/i],
  },
  {
    category: "refund",
    patterns: [/\brefund\b/i, /\bcancel\b/i, /\bchargeback\b/i, /\bmoney back\b/i],
  },
  {
    category: "faq",
    patterns: [/\bfaq\b/i, /\bonboarding\b/i, /\bsetup\b/i, /\bgetting started\b/i, /\bguide\b/i],
  },
  {
    category: "policy",
    patterns: [/\bpolicy\b/i, /\bprivacy\b/i, /\bterms?\b/i, /\bcompliance\b/i, /\blegal\b/i],
  },
];

const COMPLEXITY_ESCAPE_PATTERNS = [
  /\border\b/i,
  /\binvoice\b/i,
  /\berror\b/i,
  /\bnot working\b/i,
  /\bissue\b/i,
  /\bresume\b/i,
  /\bjob\b/i,
  /\bapply\b/i,
  /\bpartner\b/i,
  /\bcomplaint\b/i,
];

function identifyCategory(message: string) {
  const matches = RULE_SETS.filter((rule) => rule.patterns.some((pattern) => pattern.test(message)));
  if (matches.length !== 1) {
    return null;
  }
  return matches[0].category;
}

function shouldUseLocalRule(message: string) {
  const normalized = message.trim();
  if (!normalized || normalized.length > 160) {
    return false;
  }
  if (COMPLEXITY_ESCAPE_PATTERNS.some((pattern) => pattern.test(normalized))) {
    return false;
  }
  const questionCount = (normalized.match(/\?/g) ?? []).length;
  return questionCount <= 2;
}

function roleHint(role: SupportedRole, language: ConversationLanguage) {
  if (role === "sales") {
    return language === "hinglish"
      ? "Main lead ko qualify karke next step close karwa sakta hoon."
      : language === "hindi"
        ? "मैं लीड को qualify करके अगले step तक ले जा सकता हूँ।"
        : language === "spanish"
          ? "Puedo calificar el lead y moverlo al siguiente paso."
          : "I can qualify the lead and move this to the next step.";
  }
  if (role === "hr") {
    return language === "hinglish"
      ? "Main role fit screen karke hiring fast karwa sakta hoon."
      : language === "hindi"
        ? "मैं role fit screen करके hiring fast करवा सकता हूँ।"
        : language === "spanish"
          ? "Puedo filtrar el perfil y acelerar la contratación."
          : "I can screen the fit and speed up hiring.";
  }
  if (role === "support") {
    return language === "hinglish"
      ? "Main issue ko triage karke fast resolution de sakta hoon."
      : language === "hindi"
        ? "मैं issue triage करके fast resolution दे सकता हूँ।"
        : language === "spanish"
          ? "Puedo clasificar el problema y llevarlo a una resolución rápida."
          : "I can triage the issue and move it to a fast resolution.";
  }
  return language === "hinglish"
    ? "Main aapke goal ke hisaab se next step guide karunga."
    : language === "hindi"
      ? "मैं आपके goal के हिसाब से next step guide करूँगा।"
      : language === "spanish"
        ? "Puedo guiar el siguiente paso según su objetivo."
        : "I can guide the next step based on your goal.";
}

function respondByLanguage(params: {
  language: ConversationLanguage;
  english: string;
  hindi: string;
  hinglish: string;
  spanish: string;
}) {
  if (params.language === "hindi") {
    return params.hindi;
  }
  if (params.language === "hinglish") {
    return params.hinglish;
  }
  if (params.language === "spanish") {
    return params.spanish;
  }
  return params.english;
}

function responseForCategory(input: LocalRuleInput, category: LocalRuleCategory) {
  const language = detectConversationLanguage({ message: input.message });
  const companyName = input.companyName || "Well Streak AI";
  const hint = roleHint(input.role, language);

  if (category === "pricing" || category === "plan") {
    return respondByLanguage({
      language,
      english: `${companyName} offers single-employee and full-team plans with monthly or yearly billing. ${hint} Which option are you evaluating: one employee or a full team?`,
      hindi: `${companyName} में single-employee और full-team plans हैं, monthly और yearly billing के साथ। ${hint} आप किस option को evaluate कर रहे हैं: एक employee या full team?`,
      hinglish: `${companyName} mein single-employee aur full-team plans hain, monthly aur yearly billing ke saath. ${hint} Aap kis option ko evaluate kar rahe ho: ek employee ya full team?`,
      spanish: `${companyName} ofrece planes para un solo empleado o para un equipo completo, con pago mensual o anual. ${hint} ¿Está evaluando un solo empleado o un equipo completo?`,
    });
  }

  if (category === "hours") {
    return respondByLanguage({
      language,
      english: `${companyName} AI employees can stay active 24/7 on connected channels. ${hint} Which channel should we prioritize first: website chat, WhatsApp, or Instagram?`,
      hindi: `${companyName} के AI employees connected channels पर 24/7 active रह सकते हैं। ${hint} हमें पहले किस channel को prioritize करना चाहिए: website chat, WhatsApp, या Instagram?`,
      hinglish: `${companyName} ke AI employees connected channels par 24/7 active reh sakte hain. ${hint} Humein pehle kis channel ko prioritize karna chahiye: website chat, WhatsApp, ya Instagram?`,
      spanish: `Los empleados de IA de ${companyName} pueden estar activos 24/7 en los canales conectados. ${hint} ¿Qué canal quiere priorizar primero: chat web, WhatsApp o Instagram?`,
    });
  }

  if (category === "refund") {
    return respondByLanguage({
      language,
      english: `I can help check refund or cancellation eligibility. Please share the invoice or order reference so I can verify the next step.`,
      hindi: `मैं refund या cancellation eligibility check करने में मदद कर सकता हूँ। कृपया invoice या order reference share करें, ताकि मैं next step verify कर सकूँ।`,
      hinglish: `Main refund ya cancellation eligibility check karne mein help kar sakta hoon. Please invoice ya order reference share karo, taaki main next step verify kar sakun.`,
      spanish: `Puedo ayudarle a revisar la elegibilidad de reembolso o cancelación. Comparta la referencia de la factura o del pedido para verificar el siguiente paso.`,
    });
  }

  if (category === "policy") {
    return respondByLanguage({
      language,
      english: `I can summarize the relevant policy and the next action for your case. Which policy area do you need first: privacy, terms, or refunds?`,
      hindi: `मैं आपकी situation के लिए relevant policy और next action summarize कर सकता हूँ। आपको पहले किस policy area की ज़रूरत है: privacy, terms, या refunds?`,
      hinglish: `Main aapki situation ke liye relevant policy aur next action summarize kar sakta hoon. Aapko pehle kis policy area ki zarurat hai: privacy, terms, ya refunds?`,
      spanish: `Puedo resumir la política relevante y el siguiente paso para su caso. ¿Qué área necesita primero: privacidad, términos o reembolsos?`,
    });
  }

  return respondByLanguage({
    language,
    english: `I can help with onboarding, training, integrations, or billing. ${hint} What do you want to solve first?`,
    hindi: `मैं onboarding, training, integrations, या billing में मदद कर सकता हूँ। ${hint} आप पहले क्या solve करना चाहते हैं?`,
    hinglish: `Main onboarding, training, integrations, ya billing mein help kar sakta hoon. ${hint} Aap pehle kya solve karna chahte ho?`,
    spanish: `Puedo ayudar con onboarding, entrenamiento, integraciones o facturación. ${hint} ¿Qué quiere resolver primero?`,
  });
}

export function resolveLocalRuleResponse(input: LocalRuleInput): LocalRuleResponse | null {
  const message = input.message.trim();
  if (!shouldUseLocalRule(message)) {
    return null;
  }
  const category = identifyCategory(message);
  if (!category) {
    return null;
  }
  const response = responseForCategory(input, category);

  if (!response || response.includes("[") || response.includes("]")) {
    return null;
  }

  const directive = buildLanguageReplyDirective(detectConversationLanguage({ message }));
  if (!directive) {
    return null;
  }

  return {
    category,
    response,
  };
}
