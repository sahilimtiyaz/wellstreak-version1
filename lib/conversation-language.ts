export type ConversationLanguage =
  | "english"
  | "hindi"
  | "hinglish"
  | "spanish"
  | "portuguese"
  | "french"
  | "german"
  | "arabic"
  | "other";

type ConversationHistoryMessage = {
  sender: "user" | "ai";
  message: string;
};

const HINGLISH_HINTS = [
  "bhai",
  "bhaiya",
  "mera",
  "meri",
  "mujhe",
  "main",
  "mai",
  "hai",
  "hu",
  "hoon",
  "raha",
  "rahi",
  "karna",
  "krna",
  "chahiye",
  "batao",
  "btao",
  "kya",
  "kya",
  "kaise",
  "kab",
  "kitna",
  "kitne",
  "nahi",
  "nhi",
  "haan",
  "han",
];

const LANGUAGE_MARKERS: Record<
  Exclude<ConversationLanguage, "english" | "hindi" | "hinglish" | "other">,
  string[]
> = {
  spanish: ["hola", "precio", "producto", "servicio", "necesito", "quiero", "problema", "pedido", "ayuda"],
  portuguese: ["olá", "preço", "produto", "serviço", "preciso", "quero", "problema", "pedido", "ajuda", "voces"],
  french: ["bonjour", "prix", "produit", "service", "besoin", "problème", "commande", "aide", "merci"],
  german: ["hallo", "preis", "produkt", "dienstleistung", "hilfe", "problem", "bestellung", "danke"],
  arabic: [],
};

function normalizeText(value: string) {
  return value.toLowerCase().replace(/\s+/g, " ").trim();
}

function getRecentUserMessages(history: ConversationHistoryMessage[] | undefined) {
  return (history ?? [])
    .filter((item) => item.sender === "user")
    .slice(-3)
    .map((item) => item.message)
    .filter(Boolean);
}

function countMatches(text: string, words: string[]) {
  return words.reduce((count, word) => count + (text.includes(word) ? 1 : 0), 0);
}

export function detectConversationLanguage(params: {
  message: string;
  history?: ConversationHistoryMessage[];
  fallbackText?: string;
}): ConversationLanguage {
  const recentUserText = getRecentUserMessages(params.history).join(" ");
  const source = normalizeText([recentUserText, params.message, params.fallbackText ?? ""].filter(Boolean).join(" "));
  const current = normalizeText(params.message);

  if (/[\u0600-\u06FF]/.test(source)) {
    return "arabic";
  }
  if (/[\u0900-\u097F]/.test(source)) {
    return "hindi";
  }
  if (/[¿¡]/.test(source) || countMatches(source, LANGUAGE_MARKERS.spanish) >= 2) {
    return "spanish";
  }
  if (countMatches(source, LANGUAGE_MARKERS.portuguese) >= 2) {
    return "portuguese";
  }
  if (countMatches(source, LANGUAGE_MARKERS.french) >= 2) {
    return "french";
  }
  if (countMatches(source, LANGUAGE_MARKERS.german) >= 2) {
    return "german";
  }

  const hinglishHits = countMatches(source, HINGLISH_HINTS);
  if (!/[\u0900-\u097F]/.test(source) && hinglishHits >= 2) {
    return "hinglish";
  }

  if (/[a-z]/i.test(current || source)) {
    return "english";
  }

  return "other";
}

export function buildLanguageReplyDirective(language: ConversationLanguage) {
  if (language === "hindi") {
    return "Reply in Hindi using Devanagari script unless the customer switches language.";
  }
  if (language === "hinglish") {
    return "Reply in natural Hinglish using Roman script. Do not switch to pure English or Devanagari unless the customer switches.";
  }
  if (language === "spanish") {
    return "Reply in Spanish and stay in Spanish unless the customer switches language.";
  }
  if (language === "portuguese") {
    return "Reply in Portuguese and stay in Portuguese unless the customer switches language.";
  }
  if (language === "french") {
    return "Reply in French and stay in French unless the customer switches language.";
  }
  if (language === "german") {
    return "Reply in German and stay in German unless the customer switches language.";
  }
  if (language === "arabic") {
    return "Reply in Arabic and stay in Arabic unless the customer switches language.";
  }
  if (language === "other") {
    return "Reply in the same language and script used by the customer.";
  }
  return "Reply in English unless the customer switches language.";
}

export function isHindiFamily(language: ConversationLanguage) {
  return language === "hindi" || language === "hinglish";
}
