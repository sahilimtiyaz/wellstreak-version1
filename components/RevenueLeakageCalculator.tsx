"use client";

import { AnimatePresence, motion } from "framer-motion";
import {
  AlertTriangle,
  Flame,
  Headset,
  Loader2,
  MessageSquareWarning,
  Sparkles,
  TrendingDown,
  Users,
} from "lucide-react";
import { FormEvent, useEffect, useRef, useState } from "react";

type IndustryKey =
  | "Real Estate"
  | "EdTech"
  | "Healthcare"
  | "SaaS"
  | "E-commerce"
  | "Coaching/Consulting"
  | "Recruitment Agency"
  | "Custom Business";

type LeakageInputs = {
  leadsPerMonth: string;
  averageDealValue: string;
  currentConversionRate: string;
  averageResponseTimeMinutes: string;
  missedFollowUpRate: string;
  salesTeamSize: string;
  monthlySalaryPerRep: string;
  supportTicketsPerMonth: string;
  averageSupportResolutionHours: string;
};

type LeakageResult = {
  potentialRevenue: number;
  actualRevenue: number;
  lostRevenueResponse: number;
  lostRevenueFollowUp: number;
  salesInefficiencyCost: number;
  supportRiskLoss: number;
  totalLeakageMonthly: number;
  totalLeakageAnnual: number;
  biggestLossCategory: string;
};

type AdviceResponse = {
  advice: string;
  source: "groq" | "fallback";
};

type Html2CanvasFn = (
  element: HTMLElement,
  options?: {
    backgroundColor?: string | null;
    scale?: number;
    useCORS?: boolean;
  },
) => Promise<HTMLCanvasElement>;

declare global {
  interface Window {
    html2canvas?: Html2CanvasFn;
  }
}

const industries: IndustryKey[] = [
  "Real Estate",
  "EdTech",
  "Healthcare",
  "SaaS",
  "E-commerce",
  "Coaching/Consulting",
  "Recruitment Agency",
  "Custom Business",
];

const industryWeights: Record<
  IndustryKey,
  { response: number; followUp: number; efficiency: number; support: number }
> = {
  "Real Estate": { response: 1.2, followUp: 1.25, efficiency: 1, support: 0.8 },
  EdTech: { response: 1.05, followUp: 1.1, efficiency: 1.05, support: 1.1 },
  Healthcare: { response: 1.1, followUp: 0.95, efficiency: 1, support: 1.2 },
  SaaS: { response: 1, followUp: 1, efficiency: 1.15, support: 1.15 },
  "E-commerce": { response: 1.1, followUp: 1.05, efficiency: 0.95, support: 1.2 },
  "Coaching/Consulting": { response: 1.15, followUp: 1.2, efficiency: 1.1, support: 0.9 },
  "Recruitment Agency": { response: 0.95, followUp: 1.15, efficiency: 1.2, support: 0.9 },
  "Custom Business": { response: 1, followUp: 1, efficiency: 1, support: 1 },
};

const defaultInputs: LeakageInputs = {
  leadsPerMonth: "500",
  averageDealValue: "25000",
  currentConversionRate: "12",
  averageResponseTimeMinutes: "18",
  missedFollowUpRate: "28",
  salesTeamSize: "5",
  monthlySalaryPerRep: "40000",
  supportTicketsPerMonth: "220",
  averageSupportResolutionHours: "7",
};

function parseNonNegativeNumber(value: string) {
  const parsed = Number.parseFloat(value);
  if (!Number.isFinite(parsed) || parsed < 0) {
    return 0;
  }
  return parsed;
}

function clampPercent(value: number) {
  return Math.max(0, Math.min(100, value));
}

function formatInr(value: number) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(value);
}

function useAnimatedNumber(target: number, durationMs = 850) {
  const [displayValue, setDisplayValue] = useState(target);
  const previousValueRef = useRef(target);

  useEffect(() => {
    let frame = 0;
    let startedAt = 0;
    const initial = previousValueRef.current;
    const delta = target - initial;

    const step = (timestamp: number) => {
      if (!startedAt) {
        startedAt = timestamp;
      }
      const progress = Math.min((timestamp - startedAt) / durationMs, 1);
      const eased = 1 - (1 - progress) * (1 - progress) * (1 - progress);
      setDisplayValue(initial + delta * eased);
      if (progress < 1) {
        frame = requestAnimationFrame(step);
      } else {
        setDisplayValue(target);
        previousValueRef.current = target;
      }
    };

    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [target, durationMs]);

  return displayValue;
}

function AnimatedCurrency({ value }: { value: number }) {
  const animated = useAnimatedNumber(value);
  return <>{formatInr(animated)}</>;
}

function buildFallbackAdvice(industry: IndustryKey, totalLeakage: number, biggestLossCategory: string) {
  return [
    `Your ${industry} operation is leaking roughly ${formatInr(totalLeakage)} monthly, mainly from ${biggestLossCategory.toLowerCase()}.`,
    "The pattern usually comes from delayed response loops, inconsistent follow-up cadence, and manual workload bottlenecks.",
    "Prioritize strict response SLAs, automation-led follow-up sequences, and role-based AI employees for sales and support escalation control.",
    "Well Streak AI can deploy a structured AI workforce layer to reduce leakage and stabilize conversion throughput.",
  ].join(" ");
}

async function ensureHtml2CanvasLoaded(): Promise<Html2CanvasFn> {
  if (typeof window === "undefined") {
    throw new Error("Browser context required.");
  }
  if (window.html2canvas) {
    return window.html2canvas;
  }

  await new Promise<void>((resolve, reject) => {
    const scriptId = "html2canvas-cdn-script";
    const existing = document.getElementById(scriptId) as HTMLScriptElement | null;
    if (existing) {
      existing.addEventListener("load", () => resolve(), { once: true });
      existing.addEventListener("error", () => reject(new Error("Failed to load html2canvas.")), {
        once: true,
      });
      return;
    }

    const script = document.createElement("script");
    script.id = scriptId;
    script.src = "https://cdn.jsdelivr.net/npm/html2canvas@1.4.1/dist/html2canvas.min.js";
    script.async = true;
    script.onload = () => resolve();
    script.onerror = () => reject(new Error("Failed to load html2canvas."));
    document.body.appendChild(script);
  });

  if (!window.html2canvas) {
    throw new Error("html2canvas unavailable after script load.");
  }
  return window.html2canvas;
}

function calculateLeakage(industry: IndustryKey, rawInputs: LeakageInputs): LeakageResult {
  const leads = parseNonNegativeNumber(rawInputs.leadsPerMonth);
  const dealValue = parseNonNegativeNumber(rawInputs.averageDealValue);
  const conversionRate = clampPercent(parseNonNegativeNumber(rawInputs.currentConversionRate));
  const responseTime = parseNonNegativeNumber(rawInputs.averageResponseTimeMinutes);
  const missedFollowUpRate = clampPercent(parseNonNegativeNumber(rawInputs.missedFollowUpRate));
  const salesTeamSize = parseNonNegativeNumber(rawInputs.salesTeamSize);
  const salaryPerRep = parseNonNegativeNumber(rawInputs.monthlySalaryPerRep);
  const supportTickets = parseNonNegativeNumber(rawInputs.supportTicketsPerMonth);
  const resolutionHours = parseNonNegativeNumber(rawInputs.averageSupportResolutionHours);

  const potentialRevenue = leads * dealValue;
  const actualRevenue = leads * (conversionRate / 100) * dealValue;

  const conversionPenalty = responseTime > 5 ? (responseTime - 5) * 0.5 : 0;
  const adjustedConversion = Math.max(0, conversionRate - conversionPenalty);
  const baseLostRevenueResponse = responseTime > 5
    ? leads * ((conversionRate - adjustedConversion) / 100) * dealValue
    : 0;

  const baseLostRevenueFollowUp = leads * (missedFollowUpRate / 100) * dealValue * 0.6;
  const salesCost = salesTeamSize * salaryPerRep;
  const baseSalesInefficiencyCost = salesCost * 0.2;
  const baseSupportRiskLoss = resolutionHours > 4 ? (dealValue * 0.05) * (supportTickets / 100) : 0;

  const weight = industryWeights[industry];

  const lostRevenueResponse = baseLostRevenueResponse * weight.response;
  const lostRevenueFollowUp = baseLostRevenueFollowUp * weight.followUp;
  const salesInefficiencyCost = baseSalesInefficiencyCost * weight.efficiency;
  const supportRiskLoss = baseSupportRiskLoss * weight.support;

  const totalLeakageMonthly =
    lostRevenueResponse +
    lostRevenueFollowUp +
    salesInefficiencyCost +
    supportRiskLoss;

  const totalLeakageAnnual = totalLeakageMonthly * 12;

  const biggestLossEntry = [
    { label: "Slow Response", value: lostRevenueResponse },
    { label: "Missed Follow-ups", value: lostRevenueFollowUp },
    { label: "Sales Inefficiency", value: salesInefficiencyCost },
    { label: "Support Risk", value: supportRiskLoss },
  ].sort((left, right) => right.value - left.value)[0];

  return {
    potentialRevenue,
    actualRevenue,
    lostRevenueResponse,
    lostRevenueFollowUp,
    salesInefficiencyCost,
    supportRiskLoss,
    totalLeakageMonthly,
    totalLeakageAnnual,
    biggestLossCategory: biggestLossEntry?.label ?? "Operational Leakage",
  };
}

export function RevenueLeakageCalculator() {
  const [industry, setIndustry] = useState<IndustryKey>("SaaS");
  const [inputs, setInputs] = useState<LeakageInputs>(defaultInputs);
  const [result, setResult] = useState<LeakageResult | null>(null);
  const [advice, setAdvice] = useState("");
  const [adviceLoading, setAdviceLoading] = useState(false);
  const [adviceSource, setAdviceSource] = useState<"groq" | "fallback" | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [captureNotice, setCaptureNotice] = useState<string | null>(null);
  const resultPanelRef = useRef<HTMLDivElement>(null);

  const strongestLossLabel = result?.biggestLossCategory ?? "N/A";

  const onInputChange = (field: keyof LeakageInputs, value: string) => {
    setInputs((previous) => ({
      ...previous,
      [field]: value,
    }));
  };

  const requestAdvice = async (calculated: LeakageResult) => {
    setAdviceLoading(true);
    setAdvice("");
    setAdviceSource(null);

    try {
      const response = await fetch("/api/revenue/advice", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          industry,
          monthlyLeakage: Math.round(calculated.totalLeakageMonthly),
          biggestLossCategory: calculated.biggestLossCategory,
        }),
      });

      if (!response.ok) {
        throw new Error("Advice request failed.");
      }

      const payload = (await response.json().catch(() => null)) as { data?: AdviceResponse } | null;
      const advisoryText = payload?.data?.advice?.trim();
      if (!advisoryText) {
        throw new Error("Advice generation returned empty output.");
      }
      setAdvice(advisoryText);
      setAdviceSource(payload?.data?.source ?? "fallback");
    } catch {
      setAdvice(buildFallbackAdvice(industry, calculated.totalLeakageMonthly, calculated.biggestLossCategory));
      setAdviceSource("fallback");
    } finally {
      setAdviceLoading(false);
    }
  };

  const onCalculate = async (event: FormEvent) => {
    event.preventDefault();
    setError(null);
    setCaptureNotice(null);

    const leads = parseNonNegativeNumber(inputs.leadsPerMonth);
    const deal = parseNonNegativeNumber(inputs.averageDealValue);
    const conversion = parseNonNegativeNumber(inputs.currentConversionRate);

    if (!leads || !deal || conversion <= 0) {
      setError("Leads, average deal value, and conversion rate must be greater than zero.");
      return;
    }

    const calculated = calculateLeakage(industry, inputs);
    setResult(calculated);
    await requestAdvice(calculated);
  };

  const onWhatsappClick = async () => {
    if (!result) {
      return;
    }

    setCaptureNotice(null);
    try {
      if (resultPanelRef.current) {
        const html2canvas = await ensureHtml2CanvasLoaded();
        const canvas = await html2canvas(resultPanelRef.current, {
          backgroundColor: "#071225",
          scale: 2,
          useCORS: true,
        });
        const imageBase64 = canvas.toDataURL("image/png");
        const downloadAnchor = document.createElement("a");
        downloadAnchor.href = imageBase64;
        downloadAnchor.download = `wellstreak-ai-revenue-audit-${Date.now()}.png`;
        downloadAnchor.click();
        setCaptureNotice("Audit screenshot captured and downloaded. Attach it manually in WhatsApp.");
      }
    } catch {
      setCaptureNotice("Could not capture screenshot automatically. You can still share results on WhatsApp.");
    } finally {
      const text = encodeURIComponent(
        "Hello WellStreak AI, I just used your Revenue Leakage Calculator and want a custom solution.",
      );
      window.open(`https://wa.me/919625203491?text=${text}`, "_blank", "noopener,noreferrer");
    }
  };

  return (
    <section className="relative mt-16">
      <div className="section-glow left-[8%] top-[8%]" />
      <article className="glass-card overflow-hidden border border-cyan-300/20 bg-gradient-to-br from-[#061128]/95 via-[#0c1f44]/85 to-[#05132f]/95 p-5 sm:p-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs font-semibold tracking-[0.16em] text-cyan-200">AI OPERATIONAL REVENUE DIAGNOSTIC TOOL</p>
            <h2 className="mt-2 font-[var(--font-space-grotesk)] text-3xl font-bold sm:text-4xl">
              AI Revenue Leakage Audit
            </h2>
            <p className="mt-2 max-w-3xl text-sm text-white/75 sm:text-base">
              Discover hidden revenue loss in your operations within 60 seconds.
            </p>
          </div>
        </div>

        <form onSubmit={(event) => void onCalculate(event)} className="mt-8 space-y-5">
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            <label className="space-y-2">
              <span className="text-xs font-semibold tracking-[0.08em] text-cyan-100">Industry</span>
              <select
                className="input"
                value={industry}
                onChange={(event) => setIndustry(event.target.value as IndustryKey)}
              >
                {industries.map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </select>
            </label>

            <label className="space-y-2">
              <span className="text-xs font-semibold tracking-[0.08em] text-cyan-100">Leads per month</span>
              <input
                className="input"
                inputMode="numeric"
                value={inputs.leadsPerMonth}
                onChange={(event) => onInputChange("leadsPerMonth", event.target.value)}
                placeholder="500"
              />
            </label>

            <label className="space-y-2">
              <span className="text-xs font-semibold tracking-[0.08em] text-cyan-100">Average deal value (INR)</span>
              <input
                className="input"
                inputMode="numeric"
                value={inputs.averageDealValue}
                onChange={(event) => onInputChange("averageDealValue", event.target.value)}
                placeholder="25000"
              />
            </label>

            <label className="space-y-2">
              <span className="text-xs font-semibold tracking-[0.08em] text-cyan-100">Current conversion rate (%)</span>
              <input
                className="input"
                inputMode="decimal"
                value={inputs.currentConversionRate}
                onChange={(event) => onInputChange("currentConversionRate", event.target.value)}
                placeholder="12"
              />
            </label>

            <label className="space-y-2">
              <span className="text-xs font-semibold tracking-[0.08em] text-cyan-100">Avg response time (minutes)</span>
              <input
                className="input"
                inputMode="decimal"
                value={inputs.averageResponseTimeMinutes}
                onChange={(event) => onInputChange("averageResponseTimeMinutes", event.target.value)}
                placeholder="18"
              />
            </label>

            <label className="space-y-2">
              <span className="text-xs font-semibold tracking-[0.08em] text-cyan-100">Missed follow-up rate (%)</span>
              <input
                className="input"
                inputMode="decimal"
                value={inputs.missedFollowUpRate}
                onChange={(event) => onInputChange("missedFollowUpRate", event.target.value)}
                placeholder="28"
              />
            </label>

            <label className="space-y-2">
              <span className="text-xs font-semibold tracking-[0.08em] text-cyan-100">Sales team size</span>
              <input
                className="input"
                inputMode="numeric"
                value={inputs.salesTeamSize}
                onChange={(event) => onInputChange("salesTeamSize", event.target.value)}
                placeholder="5"
              />
            </label>

            <label className="space-y-2">
              <span className="text-xs font-semibold tracking-[0.08em] text-cyan-100">Monthly salary per sales rep (INR)</span>
              <input
                className="input"
                inputMode="numeric"
                value={inputs.monthlySalaryPerRep}
                onChange={(event) => onInputChange("monthlySalaryPerRep", event.target.value)}
                placeholder="40000"
              />
            </label>

            <label className="space-y-2">
              <span className="text-xs font-semibold tracking-[0.08em] text-cyan-100">Support tickets per month</span>
              <input
                className="input"
                inputMode="numeric"
                value={inputs.supportTicketsPerMonth}
                onChange={(event) => onInputChange("supportTicketsPerMonth", event.target.value)}
                placeholder="220"
              />
            </label>

            <label className="space-y-2 md:col-span-2 xl:col-span-1">
              <span className="text-xs font-semibold tracking-[0.08em] text-cyan-100">Avg support resolution time (hours)</span>
              <input
                className="input"
                inputMode="decimal"
                value={inputs.averageSupportResolutionHours}
                onChange={(event) => onInputChange("averageSupportResolutionHours", event.target.value)}
                placeholder="7"
              />
            </label>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button type="submit" className="btn-brand px-5 py-3">
              Run Leakage Audit
            </button>
            <p className="text-xs text-white/65">
              Industry model currently weighted for <span className="font-semibold text-cyan-200">{industry}</span>.
            </p>
          </div>
          {error ? (
            <p className="rounded-lg border border-red-400/40 bg-red-500/10 px-3 py-2 text-sm text-red-200">{error}</p>
          ) : null}
        </form>

        <AnimatePresence>
          {result ? (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 10 }}
              transition={{ duration: 0.35, ease: "easeOut" }}
              className="mt-8 space-y-5"
              ref={resultPanelRef}
            >
              <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
                <article className="glass-card-soft rounded-xl p-4">
                  <p className="text-xs text-cyan-100/80">Potential Revenue</p>
                  <p className="mt-2 text-xl font-bold sm:text-2xl">
                    <AnimatedCurrency value={result.potentialRevenue} />
                  </p>
                </article>
                <article className="glass-card-soft rounded-xl p-4">
                  <p className="text-xs text-cyan-100/80">Actual Revenue</p>
                  <p className="mt-2 text-xl font-bold sm:text-2xl">
                    <AnimatedCurrency value={result.actualRevenue} />
                  </p>
                </article>
                <article className="glass-card-soft rounded-xl p-4">
                  <p className="text-xs text-cyan-100/80">Estimated Monthly Leakage</p>
                  <p className="mt-2 text-xl font-bold text-rose-300 sm:text-2xl">
                    <AnimatedCurrency value={result.totalLeakageMonthly} />
                  </p>
                </article>
                <article className="glass-card-soft rounded-xl p-4">
                  <p className="text-xs text-cyan-100/80">Estimated Annual Leakage</p>
                  <p className="mt-2 text-xl font-bold text-rose-300 sm:text-2xl">
                    <AnimatedCurrency value={result.totalLeakageAnnual} />
                  </p>
                </article>
              </div>

              <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
                <article className="glass-card-soft rounded-xl p-4">
                  <p className="inline-flex items-center gap-2 text-sm text-white/85">
                    <MessageSquareWarning size={16} className="text-cyan-200" />
                    Revenue Lost Due to Slow Response
                  </p>
                  <p className="mt-2 text-lg font-semibold text-rose-200">
                    <AnimatedCurrency value={result.lostRevenueResponse} />
                  </p>
                </article>

                <article className="glass-card-soft rounded-xl p-4">
                  <p className="inline-flex items-center gap-2 text-sm text-white/85">
                    <TrendingDown size={16} className="text-cyan-200" />
                    Revenue Lost Due to Missed Follow-ups
                  </p>
                  <p className="mt-2 text-lg font-semibold text-rose-200">
                    <AnimatedCurrency value={result.lostRevenueFollowUp} />
                  </p>
                </article>

                <article className="glass-card-soft rounded-xl p-4">
                  <p className="inline-flex items-center gap-2 text-sm text-white/85">
                    <Users size={16} className="text-cyan-200" />
                    Sales Team Inefficiency Cost
                  </p>
                  <p className="mt-2 text-lg font-semibold text-rose-200">
                    <AnimatedCurrency value={result.salesInefficiencyCost} />
                  </p>
                </article>

                <article className="glass-card-soft rounded-xl p-4">
                  <p className="inline-flex items-center gap-2 text-sm text-white/85">
                    <Headset size={16} className="text-cyan-200" />
                    Support-Related Revenue Risk
                  </p>
                  <p className="mt-2 text-lg font-semibold text-rose-200">
                    <AnimatedCurrency value={result.supportRiskLoss} />
                  </p>
                </article>

                <article className="rounded-xl border border-rose-300/35 bg-rose-500/10 p-4 md:col-span-2 xl:col-span-2">
                  <p className="inline-flex items-center gap-2 text-sm font-semibold text-rose-100">
                    <Flame size={16} className="text-rose-200" />
                    Total Estimated Monthly Leakage
                  </p>
                  <p className="mt-2 text-2xl font-bold text-rose-200">
                    <AnimatedCurrency value={result.totalLeakageMonthly} />
                  </p>
                  <p className="mt-1 text-xs text-rose-100/80">
                    Highest impact area: <span className="font-semibold">{strongestLossLabel}</span>
                  </p>
                </article>
              </div>

              <article className="rounded-xl border border-cyan-300/25 bg-[#081a3c]/70 p-4">
                <p className="inline-flex items-center gap-2 text-sm font-semibold text-cyan-100">
                  <Sparkles size={16} className="text-cyan-200" />
                  AI Advisory Report
                </p>
                {adviceLoading ? (
                  <p className="mt-3 inline-flex items-center gap-2 text-sm text-white/70">
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Generating strategic advice...
                  </p>
                ) : (
                  <p className="mt-3 whitespace-pre-wrap text-sm leading-6 text-white/85">{advice}</p>
                )}
                {adviceSource ? (
                  <p className="mt-2 text-xs text-white/55">
                    Source: {adviceSource === "groq" ? "Groq AI" : "Local fallback advisory"}
                  </p>
                ) : null}
              </article>

              <div className="flex flex-wrap items-center gap-3">
                <button type="button" onClick={() => void onWhatsappClick()} className="btn-brand px-5 py-3">
                  Get Custom AI Fix Plan on WhatsApp
                </button>
                <p className="text-xs text-white/65">
                  We will open WhatsApp with your audit context. Please attach the captured screenshot manually.
                </p>
              </div>
              {captureNotice ? (
                <p className="rounded-lg border border-cyan-300/30 bg-cyan-500/10 px-3 py-2 text-sm text-cyan-100">
                  {captureNotice}
                </p>
              ) : null}

              <p className="rounded-xl border border-white/10 bg-white/5 px-4 py-3 text-sm text-white/80">
                Most businesses lose 15-35% revenue due to operational inefficiencies. WellStreak AI deploys structured AI employees to eliminate this leakage.
              </p>
            </motion.div>
          ) : null}
        </AnimatePresence>

        <div className="mt-6 inline-flex items-center gap-2 rounded-full border border-amber-300/35 bg-amber-500/10 px-3 py-1.5 text-xs text-amber-100">
          <AlertTriangle size={14} />
          This diagnostic is directional and intended for strategic planning, not financial auditing.
        </div>
      </article>
    </section>
  );
}
