"use client";

import { AnimatePresence, motion } from "framer-motion";
import { ChevronDown } from "lucide-react";
import { useState } from "react";

type FAQItem = {
  question: string;
  answer: string;
};

const items: FAQItem[] = [
  {
    question: "Is WellStreak AI a chatbot?",
    answer: "No. It operates as structured digital employees with workflow logic.",
  },
  {
    question: "Does it replace my team?",
    answer: "No. It removes repetitive tasks so humans focus on closing and strategy.",
  },
  {
    question: "How long does deployment take?",
    answer: "Typically 3-7 business days depending on workflow complexity.",
  },
  {
    question: "Is my data secure?",
    answer: "Yes. Each business environment is logically isolated.",
  },
  {
    question: "Can I request custom AI employees?",
    answer: "Yes. Custom AI roles can be configured based on your funnel and process.",
  },
];

export function FAQ() {
  const [openIndex, setOpenIndex] = useState<number>(0);

  return (
    <section className="mt-16">
      <div className="glass-card p-6 sm:p-8">
        <p className="text-xs font-semibold tracking-[0.16em] text-blue-300">FAQ</p>
        <h2 className="mt-2 font-[var(--font-space-grotesk)] text-3xl font-bold sm:text-4xl">Frequently Asked Questions</h2>

        <div className="mt-6 space-y-3">
          {items.map((item, index) => {
            const isOpen = openIndex === index;
            return (
              <article key={item.question} className="glass-card-soft overflow-hidden rounded-xl border border-white/15">
                <button
                  type="button"
                  className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left"
                  onClick={() => setOpenIndex((previous) => (previous === index ? -1 : index))}
                >
                  <span className="text-sm font-semibold text-white/90">{item.question}</span>
                  <ChevronDown
                    size={18}
                    className={`text-cyan-200 transition-transform duration-300 ${isOpen ? "rotate-180" : ""}`}
                  />
                </button>

                <AnimatePresence initial={false}>
                  {isOpen ? (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: "auto", opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.25, ease: "easeOut" }}
                    >
                      <p className="px-4 pb-4 text-sm muted">{item.answer}</p>
                    </motion.div>
                  ) : null}
                </AnimatePresence>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}

