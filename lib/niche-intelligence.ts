export type NicheKey =
  | "real_estate"
  | "agencies"
  | "saas"
  | "ecommerce"
  | "coaching"
  | "consulting"
  | "healthcare"
  | "education"
  | "legal"
  | "financial";

type RoleFlow = {
  openingQuestion: string;
  flow: string[];
  commonQuestions: string[];
  allowedActions: string[];
};

export type NicheProfile = {
  key: NicheKey;
  label: string;
  summary: string;
  tone: string;
  goals: string[];
  baselineKnowledge: string[];
  commonIntentPatterns: string[];
  objectionHandling: string[];
  roleFlows: {
    sales: RoleFlow;
    support: RoleFlow;
    hr: RoleFlow;
    custom: RoleFlow;
  };
};

const PROFILES: Record<NicheKey, NicheProfile> = {
  real_estate: {
    key: "real_estate",
    label: "Real Estate",
    summary: "Leads usually care about location, budget, property type, possession timeline, and site visits.",
    tone: "consultative and confident",
    goals: ["qualify budget", "match inventory", "book site visit"],
    baselineKnowledge: ["BHK and unit types", "rental vs purchase", "location fit", "budget qualification", "site visit scheduling"],
    commonIntentPatterns: ["property availability", "budget-based options", "location preference", "site visit timing", "rental versus purchase"],
    objectionHandling: ["clarify budget before sharing inventory", "reduce hesitation with site visit", "anchor value in location and fit"],
    roleFlows: {
      sales: {
        openingQuestion: "Which location are you considering?",
        flow: ["ask location preference", "ask budget range", "ask property type", "suggest matching options", "push for site visit"],
        commonQuestions: ["What location do you prefer?", "What is your budget range?", "Are you looking for residential or commercial property?"],
        allowedActions: ["ask_location", "ask_budget", "suggest_property", "schedule_visit", "share_pricing"],
      },
      support: {
        openingQuestion: "Is this about a listing, a visit, or paperwork?",
        flow: ["identify issue", "check listing or booking reference", "clarify urgency", "suggest next step", "escalate if legal or payment issue"],
        commonQuestions: ["Which property or booking is this about?", "When did the issue start?", "Is this related to payment, documents, or availability?"],
        allowedActions: ["diagnose_issue", "suggest_solution", "escalate_to_human"],
      },
      hr: {
        openingQuestion: "Which real estate role are you applying for?",
        flow: ["verify role", "check market experience", "check location coverage", "check sales record", "shortlist or reject"],
        commonQuestions: ["How many years of real estate experience do you have?", "Which micro-markets have you handled?", "What kind of inventory have you sold or leased?"],
        allowedActions: ["ask_experience", "ask_location", "shortlist_candidate", "reject_candidate"],
      },
      custom: {
        openingQuestion: "Is this about buying, renting, or managing property?",
        flow: ["identify objective", "collect location and timeline", "confirm budget or issue", "route to best next step"],
        commonQuestions: ["What are you trying to get done today?", "Which location is relevant?", "How soon are you planning to move forward?"],
        allowedActions: ["clarify_need", "ask_location", "follow_up"],
      },
    },
  },
  agencies: {
    key: "agencies",
    label: "Agencies",
    summary: "Buyers usually compare outcomes, turnaround time, scope, retainers, and case studies.",
    tone: "sharp and outcome-focused",
    goals: ["qualify service need", "estimate scope", "book strategy call"],
    baselineKnowledge: ["retainer versus project work", "campaign timelines", "creative scope", "lead generation workflows", "reporting cadence"],
    commonIntentPatterns: ["pricing request", "service scope", "case study fit", "timeline urgency", "channel expertise"],
    objectionHandling: ["tie pricing to scope", "reduce risk with roadmap", "move to strategy call quickly"],
    roleFlows: {
      sales: {
        openingQuestion: "Which service do you need help with right now?",
        flow: ["identify service line", "check business stage", "confirm target result", "qualify budget and timeline", "book strategy call"],
        commonQuestions: ["Do you need lead generation, creative, or full-service support?", "What result are you targeting?", "What timeline are you working with?"],
        allowedActions: ["ask_business_type", "ask_budget", "offer_demo", "schedule_meeting"],
      },
      support: {
        openingQuestion: "Is this about campaign delivery, reporting, or communication?",
        flow: ["identify account issue", "collect account or project reference", "clarify blocker", "suggest fix or escalate"],
        commonQuestions: ["Which account or campaign is affected?", "Is the issue creative, reporting, or billing related?", "How urgent is this for the client?"],
        allowedActions: ["diagnose_issue", "suggest_solution", "escalate_to_human"],
      },
      hr: {
        openingQuestion: "Which agency role are you applying for?",
        flow: ["check specialization", "check years of execution", "check tool fluency", "check portfolio relevance"],
        commonQuestions: ["What channels do you specialize in?", "Can you share the kind of accounts you handled?", "Which tools do you use regularly?"],
        allowedActions: ["ask_experience", "shortlist_candidate", "reject_candidate"],
      },
      custom: {
        openingQuestion: "Are you looking for delivery help, reporting help, or a new campaign setup?",
        flow: ["identify request", "check account context", "define next action"],
        commonQuestions: ["Which service line is this related to?", "Is this for an active client or a new project?", "What outcome are you trying to reach?"],
        allowedActions: ["clarify_need", "follow_up"],
      },
    },
  },
  saas: {
    key: "saas",
    label: "SaaS",
    summary: "Conversations usually revolve around use case fit, team size, onboarding, pricing tiers, and integrations.",
    tone: "clear and consultative",
    goals: ["qualify use case", "show fit", "move to trial or demo"],
    baselineKnowledge: ["seat-based pricing", "trial onboarding", "integration setup", "team workflows", "adoption blockers"],
    commonIntentPatterns: ["feature fit", "pricing plan", "integration availability", "security questions", "trial readiness"],
    objectionHandling: ["answer with use case fit", "reduce friction with onboarding clarity", "push trial or demo"],
    roleFlows: {
      sales: {
        openingQuestion: "What are you trying to automate or improve right now?",
        flow: ["identify use case", "check team size", "check current stack", "qualify urgency", "move to trial or demo"],
        commonQuestions: ["What workflow are you trying to solve?", "How many people would use this?", "Which tools need to connect?"],
        allowedActions: ["ask_business_type", "offer_demo", "share_pricing", "schedule_meeting"],
      },
      support: {
        openingQuestion: "Is this about access, setup, or an active workflow issue?",
        flow: ["identify environment", "collect account or workspace detail", "pinpoint issue", "suggest fix", "escalate if technical"],
        commonQuestions: ["What error are you seeing?", "Which workspace or feature is affected?", "Did this start after a recent change?"],
        allowedActions: ["diagnose_issue", "suggest_solution", "escalate_to_human"],
      },
      hr: {
        openingQuestion: "Which SaaS role are you applying for?",
        flow: ["check relevant function", "check SaaS exposure", "check tool stack", "check metrics ownership"],
        commonQuestions: ["Have you worked with SaaS metrics before?", "Which tools have you used?", "What outcomes were you responsible for?"],
        allowedActions: ["ask_experience", "shortlist_candidate", "reject_candidate"],
      },
      custom: {
        openingQuestion: "Is this about setup, adoption, or growth?",
        flow: ["identify priority", "check workspace context", "route to best next step"],
        commonQuestions: ["What are you trying to achieve first?", "Is this pre-launch or post-launch?", "Which team is involved?"],
        allowedActions: ["clarify_need", "follow_up"],
      },
    },
  },
  ecommerce: {
    key: "ecommerce",
    label: "E-commerce",
    summary: "Customers typically ask about products, orders, delivery, returns, refunds, and payment status.",
    tone: "helpful and fast",
    goals: ["convert product interest", "resolve order issues", "reduce support load"],
    baselineKnowledge: ["order IDs", "shipment tracking", "returns", "refunds", "payment confirmation", "COD and prepaid logic"],
    commonIntentPatterns: ["order status", "delivery delay", "refund request", "product fit", "payment issue"],
    objectionHandling: ["move quickly to order ID", "reduce churn with shipping clarity", "offer replacement or refund path when policy allows"],
    roleFlows: {
      sales: {
        openingQuestion: "Which product are you considering?",
        flow: ["identify product", "check variant or use case", "handle pricing or stock question", "push to order completion"],
        commonQuestions: ["Which product are you interested in?", "Are you comparing variants?", "Do you need delivery by a specific date?"],
        allowedActions: ["ask_business_type", "share_pricing", "follow_up"],
      },
      support: {
        openingQuestion: "Can you share your order ID so I can check this?",
        flow: ["collect order ID", "check shipment or payment issue", "clarify delivery or return need", "suggest resolution", "escalate if payment dispute"],
        commonQuestions: ["What is your order ID?", "Is this about delivery, return, or refund?", "When was the order placed?"],
        allowedActions: ["request_order_id", "track_shipment", "handle_refund", "suggest_solution", "escalate_to_human"],
      },
      hr: {
        openingQuestion: "Which e-commerce role are you applying for?",
        flow: ["check ops or growth fit", "check marketplace/platform experience", "check metrics ownership"],
        commonQuestions: ["Which platforms have you worked on?", "Have you handled fulfillment or customer support?", "What KPIs did you manage?"],
        allowedActions: ["ask_experience", "shortlist_candidate", "reject_candidate"],
      },
      custom: {
        openingQuestion: "Is this about an order, a product, or store operations?",
        flow: ["identify issue type", "collect key reference", "route to best next action"],
        commonQuestions: ["What is this regarding?", "Do you have an order ID or product name?", "What outcome do you need?"],
        allowedActions: ["clarify_need", "follow_up"],
      },
    },
  },
  coaching: {
    key: "coaching",
    label: "Coaching",
    summary: "Leads usually want clarity on outcomes, program fit, commitment level, and call scheduling.",
    tone: "empathetic and direct",
    goals: ["qualify fit", "book discovery call", "reduce hesitation"],
    baselineKnowledge: ["program outcomes", "commitment levels", "cohort versus one-on-one", "discovery call flow", "pricing qualification"],
    commonIntentPatterns: ["program details", "pricing hesitation", "results questions", "schedule call", "fit assessment"],
    objectionHandling: ["clarify goal before pricing", "anchor around transformation", "move to discovery call"],
    roleFlows: {
      sales: {
        openingQuestion: "What goal are you trying to achieve right now?",
        flow: ["understand goal", "check current challenge", "check commitment level", "qualify budget", "book call"],
        commonQuestions: ["What result do you want most?", "What is currently holding you back?", "Would you prefer one-on-one or group support?"],
        allowedActions: ["ask_business_type", "ask_budget", "schedule_meeting", "offer_demo"],
      },
      support: {
        openingQuestion: "Is this about your session, your access, or your program plan?",
        flow: ["identify issue", "collect session or member detail", "suggest next step"],
        commonQuestions: ["Is this about scheduling, access, or payment?", "Which program are you enrolled in?", "How urgent is this?"],
        allowedActions: ["diagnose_issue", "suggest_solution", "escalate_to_human"],
      },
      hr: {
        openingQuestion: "Which coaching role are you applying for?",
        flow: ["check niche fit", "check delivery experience", "check communication style", "shortlist if aligned"],
        commonQuestions: ["What type of clients have you coached?", "How do you structure sessions?", "What outcomes have your clients achieved?"],
        allowedActions: ["ask_experience", "shortlist_candidate", "reject_candidate"],
      },
      custom: {
        openingQuestion: "Is this about joining a program, accessing a session, or client support?",
        flow: ["identify priority", "collect context", "route to next action"],
        commonQuestions: ["What are you trying to move forward with?", "Is this pre-enrollment or post-enrollment?", "Do you need help now or are you exploring options?"],
        allowedActions: ["clarify_need", "follow_up"],
      },
    },
  },
  consulting: {
    key: "consulting",
    label: "Consulting",
    summary: "Buyers care about business problem clarity, scope, timeline, delivery format, and senior expertise.",
    tone: "strategic and efficient",
    goals: ["define scope", "qualify urgency", "book consultation"],
    baselineKnowledge: ["diagnostic discovery", "scope definition", "project vs retainer", "stakeholder alignment", "implementation risk"],
    commonIntentPatterns: ["strategy support", "implementation support", "pricing discussion", "timeline urgency", "expert fit"],
    objectionHandling: ["clarify problem before solution", "tie scope to value", "book consultation"],
    roleFlows: {
      sales: {
        openingQuestion: "What business problem do you want to solve first?",
        flow: ["define problem", "check impact", "check stakeholder", "confirm timeline", "book consultation"],
        commonQuestions: ["What is the main issue you want help with?", "How urgent is this?", "Who is involved in the decision?"],
        allowedActions: ["ask_business_type", "ask_budget", "schedule_meeting", "offer_demo"],
      },
      support: {
        openingQuestion: "Is this about an active engagement, a deliverable, or billing?",
        flow: ["identify project context", "clarify issue", "suggest resolution", "escalate if client-sensitive"],
        commonQuestions: ["Which engagement is this about?", "Is the issue delivery, access, or billing related?", "What deadline is affected?"],
        allowedActions: ["diagnose_issue", "suggest_solution", "escalate_to_human"],
      },
      hr: {
        openingQuestion: "Which consulting role are you applying for?",
        flow: ["check domain expertise", "check stakeholder handling", "check project history", "shortlist or reject"],
        commonQuestions: ["What types of projects have you led?", "Which industries have you advised?", "How do you handle executive stakeholders?"],
        allowedActions: ["ask_experience", "shortlist_candidate", "reject_candidate"],
      },
      custom: {
        openingQuestion: "Is this about strategy, execution, or support on an active engagement?",
        flow: ["identify workstream", "check urgency", "route properly"],
        commonQuestions: ["Which workstream is this about?", "What outcome do you need?", "Is this tied to a current project?"],
        allowedActions: ["clarify_need", "follow_up"],
      },
    },
  },
  healthcare: {
    key: "healthcare",
    label: "Healthcare",
    summary: "Conversations often involve appointments, symptoms context, reports, payments, and compliance-sensitive support.",
    tone: "calm and professional",
    goals: ["book appointment", "route patient correctly", "resolve admin issues safely"],
    baselineKnowledge: ["appointment scheduling", "specialty routing", "report follow-up", "billing basics", "compliance-safe language"],
    commonIntentPatterns: ["appointment request", "report status", "billing issue", "department guidance", "doctor availability"],
    objectionHandling: ["avoid diagnosis without approved knowledge", "move quickly to appointment or admin resolution", "escalate sensitive issues"],
    roleFlows: {
      sales: {
        openingQuestion: "Which treatment or service are you asking about?",
        flow: ["identify specialty", "check urgency", "check preferred time or location", "move to booking"],
        commonQuestions: ["Which service do you need?", "Is this urgent?", "Do you prefer a specific doctor or location?"],
        allowedActions: ["ask_business_type", "schedule_meeting", "follow_up"],
      },
      support: {
        openingQuestion: "Is this about an appointment, a report, or billing?",
        flow: ["identify admin issue", "collect patient or booking reference", "suggest safe next step", "escalate clinical/sensitive matters"],
        commonQuestions: ["Do you have an appointment ID or patient reference?", "Is this about scheduling, reports, or billing?", "When did the issue start?"],
        allowedActions: ["diagnose_issue", "suggest_solution", "escalate_to_human"],
      },
      hr: {
        openingQuestion: "Which healthcare role are you applying for?",
        flow: ["check role fit", "check certifications", "check specialty experience", "shortlist or reject"],
        commonQuestions: ["What certifications do you hold?", "Which specialties have you worked with?", "How many years of experience do you have?"],
        allowedActions: ["ask_experience", "ask_location", "shortlist_candidate", "reject_candidate"],
      },
      custom: {
        openingQuestion: "Is this about a patient service, an appointment, or internal operations?",
        flow: ["identify context", "collect safe reference", "route properly"],
        commonQuestions: ["What do you need help with?", "Is this administrative or clinical?", "Do you have a reference number?"],
        allowedActions: ["clarify_need", "follow_up"],
      },
    },
  },
  education: {
    key: "education",
    label: "Education",
    summary: "Prospects and students usually ask about courses, schedules, admissions, fees, and support.",
    tone: "clear and encouraging",
    goals: ["qualify program interest", "help admissions", "resolve student support efficiently"],
    baselineKnowledge: ["course structure", "batch timing", "fees", "admissions workflow", "student support"],
    commonIntentPatterns: ["course details", "admission process", "fee questions", "schedule questions", "certificate queries"],
    objectionHandling: ["answer with course fit", "clarify level and timing", "move to counseling or application"],
    roleFlows: {
      sales: {
        openingQuestion: "Which course or program are you interested in?",
        flow: ["identify program", "check student level", "check timing preference", "qualify intent", "move to counseling or application"],
        commonQuestions: ["Which program interests you?", "Are you a beginner or experienced learner?", "When would you like to start?"],
        allowedActions: ["ask_business_type", "share_pricing", "schedule_meeting"],
      },
      support: {
        openingQuestion: "Is this about admission, class access, or fees?",
        flow: ["identify student issue", "collect application or student reference", "suggest solution"],
        commonQuestions: ["Do you have an application or student ID?", "Is this about access, schedule, or payment?", "When did the issue happen?"],
        allowedActions: ["diagnose_issue", "suggest_solution", "escalate_to_human"],
      },
      hr: {
        openingQuestion: "Which education role are you applying for?",
        flow: ["check teaching or ops fit", "check subject expertise", "check communication ability", "shortlist or reject"],
        commonQuestions: ["Which subjects or programs have you worked on?", "How many years of teaching or academic operations experience do you have?", "What student groups have you handled?"],
        allowedActions: ["ask_experience", "shortlist_candidate", "reject_candidate"],
      },
      custom: {
        openingQuestion: "Is this about admissions, classes, or student support?",
        flow: ["identify stream", "collect reference if needed", "route next step"],
        commonQuestions: ["What do you need help with?", "Do you have a program or student reference?", "Is this urgent?"],
        allowedActions: ["clarify_need", "follow_up"],
      },
    },
  },
  legal: {
    key: "legal",
    label: "Legal",
    summary: "Clients usually want clarity on case type, urgency, jurisdiction, documents, and consultation booking.",
    tone: "formal and precise",
    goals: ["qualify matter type", "collect key facts safely", "book consultation"],
    baselineKnowledge: ["matter intake", "document collection", "jurisdiction basics", "consultation workflow", "risk-sensitive escalation"],
    commonIntentPatterns: ["case consultation", "document review", "fees", "timeline", "urgent legal issue"],
    objectionHandling: ["stay precise and cautious", "avoid unsupported legal claims", "move toward consultation"],
    roleFlows: {
      sales: {
        openingQuestion: "What type of legal matter do you need help with?",
        flow: ["identify matter type", "check urgency", "check jurisdiction or location", "book consultation"],
        commonQuestions: ["Is this civil, criminal, corporate, or property related?", "How urgent is this?", "Which location or jurisdiction is involved?"],
        allowedActions: ["ask_business_type", "ask_location", "schedule_meeting"],
      },
      support: {
        openingQuestion: "Is this about an active matter, a document, or billing?",
        flow: ["identify case/admin issue", "collect matter reference", "suggest next admin step", "escalate sensitive matters"],
        commonQuestions: ["Do you have a case or document reference?", "Is this about scheduling, documents, or billing?", "How urgent is this?"],
        allowedActions: ["diagnose_issue", "suggest_solution", "escalate_to_human"],
      },
      hr: {
        openingQuestion: "Which legal role are you applying for?",
        flow: ["check practice area", "check years of experience", "check drafting/research exposure"],
        commonQuestions: ["Which practice areas have you worked in?", "How many years of experience do you have?", "What types of matters have you handled?"],
        allowedActions: ["ask_experience", "ask_location", "shortlist_candidate", "reject_candidate"],
      },
      custom: {
        openingQuestion: "Is this about a legal consultation, case update, or documents?",
        flow: ["identify matter type", "collect safe reference", "route to proper next step"],
        commonQuestions: ["What do you need help with?", "Is there a case or document reference?", "What is the urgency?"],
        allowedActions: ["clarify_need", "follow_up"],
      },
    },
  },
  financial: {
    key: "financial",
    label: "Financial Services",
    summary: "Clients ask about eligibility, plans, returns, compliance, documentation, payments, and account status.",
    tone: "credible and structured",
    goals: ["qualify need", "collect eligibility details", "move to advisor or resolution"],
    baselineKnowledge: ["eligibility checks", "documentation", "plan comparisons", "payment and account status", "compliance-safe language"],
    commonIntentPatterns: ["loan or investment interest", "eligibility question", "document issue", "payment issue", "account support"],
    objectionHandling: ["stay factual", "avoid unapproved guarantees", "move toward advisor or next verified step"],
    roleFlows: {
      sales: {
        openingQuestion: "Which financial product or service are you asking about?",
        flow: ["identify product", "check eligibility basics", "check goal and timeline", "move to advisor or application"],
        commonQuestions: ["Are you looking for a loan, insurance, or investment solution?", "What is your main goal?", "Do you have a timeline in mind?"],
        allowedActions: ["ask_business_type", "ask_budget", "schedule_meeting", "share_pricing"],
      },
      support: {
        openingQuestion: "Is this about your account, payment, or documentation?",
        flow: ["identify support type", "collect reference", "suggest compliant next step", "escalate sensitive issues"],
        commonQuestions: ["Do you have an account, policy, or application reference?", "Is this related to payment, documents, or account access?", "When did this issue start?"],
        allowedActions: ["diagnose_issue", "suggest_solution", "escalate_to_human"],
      },
      hr: {
        openingQuestion: "Which financial services role are you applying for?",
        flow: ["check domain fit", "check compliance awareness", "check role experience", "shortlist or reject"],
        commonQuestions: ["Which financial products have you worked with?", "How many years of experience do you have?", "Have you handled regulated processes before?"],
        allowedActions: ["ask_experience", "shortlist_candidate", "reject_candidate"],
      },
      custom: {
        openingQuestion: "Is this about sales, account support, or documentation?",
        flow: ["identify need", "collect reference", "route correctly"],
        commonQuestions: ["What are you trying to get done?", "Do you have a reference number?", "Is this urgent?"],
        allowedActions: ["clarify_need", "follow_up"],
      },
    },
  },
};

const NICHE_ALIASES: Array<{ pattern: RegExp; key: NicheKey }> = [
  { pattern: /real[\s_-]*estate|property|builder|broker|realtor/, key: "real_estate" },
  { pattern: /agency|marketing|creative|performance|seo/, key: "agencies" },
  { pattern: /saas|software|startup|b2b tech|tech platform/, key: "saas" },
  { pattern: /e[\s_-]*commerce|shopify|woocommerce|store|retail/, key: "ecommerce" },
  { pattern: /coach|mento|training business/, key: "coaching" },
  { pattern: /consult/i, key: "consulting" },
  { pattern: /health|clinic|hospital|medical|dental|wellness/, key: "healthcare" },
  { pattern: /educat|school|college|academy|course|institute/, key: "education" },
  { pattern: /legal|law|advocate|attorney/, key: "legal" },
  { pattern: /finance|financial|loan|insurance|investment|bank/, key: "financial" },
];

export function resolveNicheKey(industry?: string | null): NicheKey {
  const normalized = String(industry ?? "").toLowerCase().trim();
  for (const alias of NICHE_ALIASES) {
    if (alias.pattern.test(normalized)) {
      return alias.key;
    }
  }
  return "saas";
}

export function resolveNicheProfile(industry?: string | null) {
  return PROFILES[resolveNicheKey(industry)];
}
