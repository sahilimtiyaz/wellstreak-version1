export type IndustryProfile = {
  label: string;
  slug: string;
  workflow: string;
  benefit: string;
  scenario: string;
};

export type TaskProfile = {
  label: string;
  slug: string;
  objective: string;
  workflow: string;
  outcome: string;
};

export type ChannelProfile = {
  label: string;
  slug: string;
  useCase: string;
};

export type CompetitorProfile = {
  label: string;
  slug: string;
  gap: string;
};

export type ProblemProfile = {
  label: string;
  slug: string;
  pain: string;
  fix: string;
};

export type IntegrationProfile = {
  label: string;
  slug: string;
  workflow: string;
};

function slugify(value: string) {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, "")
    .trim()
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .replace(/(^-|-$)/g, "");
}

function unique<T>(items: T[]) {
  return Array.from(new Set(items));
}

function fillToTarget(seed: string[], target: number, builders: Array<(value: string) => string[]>) {
  const results: string[] = [];
  const seen = new Set<string>();
  const push = (value: string) => {
    const normalized = value.trim().replace(/\s+/g, " ");
    if (!normalized || seen.has(normalized.toLowerCase())) {
      return;
    }
    seen.add(normalized.toLowerCase());
    results.push(normalized);
  };

  seed.forEach(push);

  for (const source of seed) {
    if (results.length >= target) {
      break;
    }
    builders.forEach((builder) => builder(source).forEach(push));
  }

  return results.slice(0, target);
}

const INDUSTRY_SEEDS = unique([
  "real estate",
  "property management",
  "real estate brokerage",
  "commercial real estate",
  "residential real estate",
  "salon",
  "beauty salon",
  "spa",
  "med spa",
  "barbershop",
  "fitness studio",
  "gym",
  "yoga studio",
  "pilates studio",
  "coaching",
  "business coaching",
  "career coaching",
  "life coaching",
  "education",
  "edtech",
  "online course business",
  "tutoring center",
  "school",
  "college",
  "university",
  "hospital",
  "healthcare clinic",
  "dental clinic",
  "skin clinic",
  "diagnostic center",
  "travel agency",
  "tour operator",
  "visa consultancy",
  "insurance agency",
  "insurance brokerage",
  "law firm",
  "legal consultancy",
  "accounting firm",
  "tax consultancy",
  "bookkeeping service",
  "restaurant",
  "cafe",
  "cloud kitchen",
  "hotel",
  "resort",
  "homestay business",
  "construction company",
  "interior design firm",
  "architectural practice",
  "home services business",
  "plumbing service",
  "electrical service",
  "hvac company",
  "cleaning service",
  "pest control company",
  "marketing agency",
  "performance marketing agency",
  "creative agency",
  "seo agency",
  "social media agency",
  "consulting firm",
  "management consulting firm",
  "it services company",
  "software development agency",
  "saas company",
  "ecommerce brand",
  "d2c brand",
  "online store",
  "retail store",
  "fashion brand",
  "jewelry brand",
  "furniture store",
  "electronics retailer",
  "automotive dealership",
  "auto repair shop",
  "car rental business",
  "logistics company",
  "freight forwarding company",
  "courier service",
  "warehouse operation",
  "recruitment agency",
  "staffing company",
  "hr consultancy",
  "outsourcing company",
  "bpo",
  "call center",
  "event management company",
  "wedding planning business",
  "photography studio",
  "videography agency",
  "media production company",
  "manufacturing company",
  "industrial supplier",
  "wholesaler",
  "distributor",
  "import export business",
  "nonprofit organization",
  "charity organization",
  "association",
  "religious organization",
  "coworking space",
  "shared office business",
  "franchise business",
  "property developer",
  "loan consultancy",
  "mortgage brokerage",
  "wealth management firm",
  "financial advisory",
  "cybersecurity firm",
  "managed service provider",
  "telecom business",
  "agriculture supplier",
  "farm services company",
  "veterinary clinic",
  "pet care business",
  "childcare center",
  "elder care service",
]);

const INDUSTRY_QUALIFIERS = [
  "company",
  "agency",
  "business",
  "services",
  "team",
  "firm",
  "operators",
  "workflows",
];

function buildIndustryContext(label: string) {
  const lower = label.toLowerCase();
  if (/(real estate|property|broker|mortgage|loan)/.test(lower)) {
    return {
      workflow: "lead qualification, site-visit scheduling, broker follow-ups, and inquiry routing",
      benefit: "faster lead response, cleaner follow-up discipline, and more booked visits",
      scenario: "qualifying a buyer on website chat, pushing hot leads to agents, and sending visit reminders on WhatsApp",
    };
  }
  if (/(salon|spa|beauty|barber|fitness|gym|yoga|pilates)/.test(lower)) {
    return {
      workflow: "appointment booking, reminder automation, package follow-ups, and missed-call recovery",
      benefit: "higher booking utilization and lower no-show rates",
      scenario: "capturing a booking request from Instagram and confirming the slot with automated reminders",
    };
  }
  if (/(hospital|clinic|dental|diagnostic|healthcare|veterinary|elder care|childcare)/.test(lower)) {
    return {
      workflow: "patient inquiry triage, appointment coordination, pre-visit reminders, and intake follow-ups",
      benefit: "reduced front-desk load and faster patient communication",
      scenario: "answering treatment questions, collecting visit details, and routing urgent cases correctly",
    };
  }
  if (/(coaching|education|edtech|school|college|university|course|tutoring)/.test(lower)) {
    return {
      workflow: "lead capture, demo scheduling, enrollment follow-ups, and student support responses",
      benefit: "better enrollment conversion and lower response lag",
      scenario: "handling course inquiries, qualifying prospects, and nudging undecided leads back into the funnel",
    };
  }
  if (/(restaurant|cafe|kitchen|hotel|resort|homestay|travel|tour|visa)/.test(lower)) {
    return {
      workflow: "booking requests, availability checks, guest support, and post-visit follow-ups",
      benefit: "better occupancy and fewer missed inquiries across messaging channels",
      scenario: "replying to stay or travel questions instantly and confirming bookings without manual back-and-forth",
    };
  }
  if (/(ecommerce|d2c|store|retail|fashion|jewelry|furniture|electronics)/.test(lower)) {
    return {
      workflow: "product inquiries, order support, abandoned-cart follow-ups, and customer retention messaging",
      benefit: "more recovered demand and lower support burden",
      scenario: "answering product questions on Instagram, sharing offers, and driving checkout follow-ups",
    };
  }
  if (/(agency|consulting|it services|software development|saas|managed service|cybersecurity|telecom)/.test(lower)) {
    return {
      workflow: "inbound lead qualification, proposal follow-ups, onboarding coordination, and support routing",
      benefit: "more qualified pipeline without increasing payroll",
      scenario: "screening inbound leads, routing high-intent prospects, and automating service onboarding steps",
    };
  }
  if (/(recruitment|staffing|hr|bpo|call center|outsourcing)/.test(lower)) {
    return {
      workflow: "candidate screening, interview scheduling, role matching, and employer follow-ups",
      benefit: "faster shortlist creation and cleaner communication across hiring stages",
      scenario: "capturing applicant information, screening experience, and handing qualified profiles to recruiters",
    };
  }
  if (/(construction|interior|architect|home services|plumbing|electrical|hvac|cleaning|pest control)/.test(lower)) {
    return {
      workflow: "estimate requests, project inquiry routing, appointment scheduling, and service reminders",
      benefit: "fewer missed leads and higher booking consistency",
      scenario: "collecting service details, assigning the right team, and confirming site visits automatically",
    };
  }
  return {
    workflow: "lead response, customer support, appointment handling, and workflow follow-ups",
    benefit: "faster communication and more predictable operating performance",
    scenario: "capturing inquiries, qualifying intent, and moving conversations toward a clear business next step",
  };
}

export const INDUSTRIES: IndustryProfile[] = fillToTarget(INDUSTRY_SEEDS, 200, [
  (value) => INDUSTRY_QUALIFIERS.map((qualifier) => `${value} ${qualifier}`),
  (value) => [`${value} teams`, `${value} operations`, `${value} business owners`],
]).map((label) => ({
  label,
  slug: slugify(label),
  ...buildIndustryContext(label),
}));

const TASK_OBJECTS = [
  "lead",
  "sales lead",
  "customer inquiry",
  "support ticket",
  "appointment",
  "booking",
  "demo request",
  "quote request",
  "follow-up",
  "sales pipeline",
  "customer onboarding",
  "customer retention",
  "renewal",
  "refund request",
  "complaint",
  "candidate screening",
  "interview scheduling",
  "document collection",
  "proposal follow-up",
  "payment reminder",
  "review request",
  "upsell",
  "cross-sell",
  "whatsapp reply",
  "instagram dm",
  "website chat",
  "support escalation",
  "trial activation",
  "subscription renewal",
  "service request",
  "maintenance request",
  "visit scheduling",
  "enrollment follow-up",
  "patient reminder",
  "cart recovery",
  "invoice follow-up",
  "lead nurturing",
  "contact tagging",
  "faq reply",
  "objection handling",
];

const TASK_ACTIONS = [
  "response",
  "follow-up",
  "qualification",
  "routing",
  "booking",
  "confirmation",
  "management",
  "nurturing",
  "reminder",
  "screening",
];

function buildTaskContext(label: string) {
  const lower = label.toLowerCase();
  if (/(candidate|interview|document|recruit)/.test(lower)) {
    return {
      objective: "reduce manual HR effort while improving candidate filtering",
      workflow: "capture role interest, ask one screening question, verify fit, and route qualified candidates",
      outcome: "faster screening with fewer low-fit profiles entering the pipeline",
    };
  }
  if (/(support|ticket|complaint|refund|faq|escalation)/.test(lower)) {
    return {
      objective: "resolve customer issues faster without sounding robotic",
      workflow: "detect the problem, ask for one missing detail, provide the next action, and escalate only when needed",
      outcome: "better resolution speed and lower repetitive support load",
    };
  }
  if (/(appointment|booking|visit|demo|patient|enrollment)/.test(lower)) {
    return {
      objective: "turn inbound interest into confirmed bookings or scheduled next steps",
      workflow: "capture intent, check availability, confirm details, and send reminders automatically",
      outcome: "more conversions from inbound interest and fewer missed follow-ups",
    };
  }
  return {
    objective: "move conversations toward revenue or operational outcomes quickly",
    workflow: "detect intent, ask one qualification question, trigger the next action, and keep the pipeline moving",
    outcome: "higher response efficiency and better conversion control",
  };
}

const EXPLICIT_TASKS = [
  "lead response",
  "sales follow-up",
  "customer support",
  "appointment booking",
  "lead qualification",
  "customer onboarding",
  "sales pipeline management",
  "email follow-up",
  "customer retention",
  "lead nurturing",
  "customer inquiry replies",
  "demo scheduling",
  "quote follow-up",
  "support triage",
  "complaint handling",
  "refund management",
  "candidate screening",
  "interview scheduling",
  "renewal follow-up",
  "upsell messaging",
  "review collection",
  "payment reminder",
  "invoice follow-up",
  "order status replies",
  "cart recovery",
  "whatsapp lead capture",
  "instagram dm handling",
  "website chat qualification",
  "faq response",
  "objection handling",
];

export const TASKS: TaskProfile[] = fillToTarget(EXPLICIT_TASKS, 200, [
  (value) => TASK_ACTIONS.map((action) => `${value} ${action}`),
  () => TASK_OBJECTS.flatMap((object) => TASK_ACTIONS.map((action) => `${object} ${action}`)),
]).map((label) => ({
  label,
  slug: slugify(label),
  ...buildTaskContext(label),
}));

const CHANNEL_SEEDS = unique([
  "whatsapp",
  "whatsapp business",
  "whatsapp api",
  "whatsapp business api",
  "instagram",
  "instagram dm",
  "instagram business chat",
  "facebook messenger",
  "facebook page inbox",
  "telegram",
  "telegram bot",
  "website chat",
  "website live chat",
  "sms",
  "email",
  "linkedin messages",
  "google business messages",
  "web chat widget",
  "contact form inbox",
  "live chat widget",
  "messenger inbox",
  "apple business chat",
  "google chat",
  "microsoft teams chat",
  "slack messages",
]);

const CHANNEL_MODES = [
  "support",
  "sales",
  "lead capture",
  "customer care",
  "follow-up",
  "booking",
];

export const CHANNELS: ChannelProfile[] = fillToTarget(CHANNEL_SEEDS, 100, [
  (value) => CHANNEL_MODES.map((mode) => `${value} ${mode}`),
  (value) => [`${value} automation`, `${value} workflow`, `${value} management`],
]).map((label) => ({
  label,
  slug: slugify(label),
  useCase: `Use ${label} to automate inbound responses, route conversations correctly, and keep customer communication fast and consistent.`,
}));

const COMPETITOR_SEEDS = unique([
  "manychat",
  "intercom",
  "drift",
  "tidio",
  "zendesk",
  "freshdesk",
  "gorgias",
  "hubspot chat",
  "tawk",
  "respond.io",
  "sleekflow",
  "chatfuel",
  "landbot",
  "help scout",
  "front",
  "crisp",
  "zoho desk",
  "livechat",
  "olark",
  "kayako",
  "kustomer",
  "freshchat",
  "comm100",
  "bird",
  "sendbird",
  "podium",
  "salesmsg",
  "wati",
  "trengo",
  "twilio flex",
  "twilio conversations",
  "twilio whatsapp",
  "messagebird",
  "callbell",
  "haptik",
  "yellow.ai",
  "verloop",
  "ada",
  "ultimate.ai",
  "dialogflow",
  "botpress",
  "voiceflow",
  "aircall",
  "ringcentral",
  "genesys cloud",
  "five9",
  "sprinklr",
  "sprout social",
  "buffer reply",
  "socialpilot inbox",
  "salesforce service cloud",
  "salesforce digital engagement",
  "hubspot service hub",
  "service now",
  "interakt",
  "quickreply",
  "chatra",
  "reamaze",
  "nicereply",
  "acquire",
  "happyfox",
  "helpshift",
  "desk365",
  "engati",
  "kore.ai",
  "mindtickle",
  "pipedrive chatbot",
  "activecampaign conversations",
  "brevo conversations",
  "mailchimp inbox",
  "klaviyo support",
  "customerly",
  "jivochat",
  "sendpulse",
  "uipath communications mining",
  "khoros",
  "liveperson",
  "smooch",
  "sirena",
  "kommunicate",
  "amio",
  "miochat",
  "zoko",
  "delightchat",
  "richpanel",
  "helpshift",
  "servicebell",
  "teamwork desk",
  "deskpro",
  "issuetrak",
  "iriscrm",
  "uchat",
  "qiscus",
  "chatwoot",
  "sleekflow social commerce",
  "hiver",
  "missive",
  "bird crm",
  "hubtype",
  "waku",
]);

export const COMPETITORS: CompetitorProfile[] = fillToTarget(COMPETITOR_SEEDS, 100, [
  (value) => [`${value} ai`, `${value} automation`],
]).map((label) => ({
  label,
  slug: slugify(label),
  gap: `${label} often handles one part of the conversation stack, while WellStreak AI is positioned around role-based AI employees, structured workflows, and measurable operational control.`,
}));

const PROBLEM_VERBS = [
  "automate",
  "reduce",
  "improve",
  "handle",
  "manage",
  "speed up",
  "simplify",
  "scale",
  "fix",
  "optimize",
];

const PROBLEM_OBJECTS = [
  "customer replies",
  "response time",
  "instagram dms",
  "whatsapp leads",
  "lead conversion",
  "support workload",
  "high message volume",
  "business communication",
  "lead follow-up",
  "sales qualification",
  "appointment reminders",
  "support ticket routing",
  "candidate screening",
  "booking requests",
  "quote requests",
  "refund requests",
  "complaints",
  "customer onboarding",
  "renewal follow-up",
  "inactive leads",
  "website chat responses",
  "social media inquiries",
  "order status questions",
  "missed sales inquiries",
  "payment reminders",
  "cross-channel support",
  "sales pipeline follow-up",
  "repeat customer questions",
  "inbound demos",
  "support escalations",
];

const EXPLICIT_PROBLEMS = [
  "automate customer replies",
  "reduce response time",
  "handle instagram dms",
  "automate whatsapp leads",
  "improve lead conversion",
  "reduce support workload",
  "handle high message volume",
  "automate business communication",
  "automate follow-up messages",
  "reduce missed leads",
  "automate appointment booking",
  "qualify leads faster",
  "improve support response quality",
  "automate customer onboarding",
  "automate candidate screening",
  "handle support escalations",
  "automate pricing replies",
  "automate demo booking",
  "automate quote requests",
  "reduce no-show appointments",
];

function buildProblemContext(label: string) {
  return {
    pain: `${label} usually becomes difficult when teams rely on manual response handling across multiple channels and inconsistent follow-up habits.`,
    fix: `WellStreak AI structures the workflow behind ${label}, so the right AI employee can detect intent, ask one focused question, and move the conversation toward the next business action.`,
  };
}

export const PROBLEMS: ProblemProfile[] = fillToTarget(EXPLICIT_PROBLEMS, 200, [
  () => PROBLEM_VERBS.flatMap((verb) => PROBLEM_OBJECTS.map((object) => `${verb} ${object}`)),
]).map((label) => ({
  label,
  slug: slugify(label),
  ...buildProblemContext(label),
}));

const INTEGRATION_SEEDS = unique([
  "shopify",
  "wordpress",
  "hubspot",
  "salesforce",
  "zoho",
  "slack",
  "google sheets",
  "zapier",
  "stripe",
  "woocommerce",
  "wix",
  "webflow",
  "notion",
  "airtable",
  "trello",
  "asana",
  "clickup",
  "monday.com",
  "pipedrive",
  "freshsales",
  "zoho crm",
  "microsoft dynamics",
  "google calendar",
  "calendly",
  "acuity scheduling",
  "jira",
  "confluence",
  "intercom",
  "zendesk",
  "freshdesk",
  "shiprocket",
  "razorpay",
  "paypal",
  "xero",
  "quickbooks",
  "mailchimp",
  "klaviyo",
  "activecampaign",
  "brevo",
  "sendgrid",
  "twilio",
  "meta whatsapp cloud api",
  "instagram business",
  "facebook pages",
  "telegram bot api",
  "google drive",
  "dropbox",
  "onedrive",
  "microsoft teams",
  "zoom",
  "google meet",
  "linkedin lead gen forms",
  "typeform",
  "jotform",
  "tally",
  "gravity forms",
  "hubspot forms",
  "google forms",
  "power bi",
  "tableau",
  "looker studio",
  "segment",
  "mixpanel",
  "amplitude",
  "hotjar",
  "interakt",
  "wati",
  "delightchat",
  "chatwoot",
  "retool",
  "n8n",
  "make",
  "ifttt",
  "firebase",
  "supabase",
  "postgresql",
  "mysql",
  "bigquery",
  "snowflake",
  "aws s3",
  "aws lambda",
  "azure",
  "google cloud",
  "cloudflare",
  "vercel",
  "netlify",
  "shopflo",
  "unicommerce",
  "shipstation",
  "shipbob",
  "easyship",
  "razorpay subscriptions",
  "chargebee",
  "recurly",
  "leadsquared",
  "freshworks",
  "zoho books",
  "zoho desk",
  "zoho flow",
  "sap business one",
  "oracle netsuite",
  "odoo",
  "bitrix24",
  "close crm",
  "insightly",
  "capsule crm",
  "apollo",
  "zoominfo",
  "clearbit",
  "lemlist",
  "instantly",
  "reply.io",
  "hunter",
  "interakt whatsapp",
  "google business profile",
  "meta ads",
  "google ads",
  "linkedin ads",
  "facebook lead ads",
  "instagram lead forms",
  "unbounce",
  "leadpages",
  "bubble",
  "glide",
  "retell ai",
  "elevenlabs",
  "openphone",
  "aircall",
  "ringcentral",
  "justcall",
  "exotel",
  "knowlarity",
  "textlocal",
  "msg91",
  "gupshup",
  "webengage",
  "moengage",
  "clevertap",
]);

export const INTEGRATIONS: IntegrationProfile[] = fillToTarget(INTEGRATION_SEEDS, 150, [
  (value) => [`${value} crm`, `${value} automation`, `${value} workflow`],
]).map((label) => ({
  label,
  slug: slugify(label),
  workflow: `Connect ${label} with WellStreak AI to route conversations, sync operational data, and trigger follow-up actions without manual copy-paste work.`,
}));

export function datasetStats() {
  return {
    industries: INDUSTRIES.length,
    tasks: TASKS.length,
    channels: CHANNELS.length,
    competitors: COMPETITORS.length,
    problems: PROBLEMS.length,
    integrations: INTEGRATIONS.length,
  };
}
