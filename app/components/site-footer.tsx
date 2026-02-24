import Image from "next/image";
import Link from "next/link";
import { Facebook, Instagram, Linkedin, Youtube } from "lucide-react";

const workforceLinks = [
  { href: "/ai-sales-employee", label: "AI Sales Employee" },
  { href: "/ai-support-automation", label: "AI Support Employee" },
  { href: "/ai-hr-automation", label: "AI HR Employee" },
  { href: "/#ai-revenue-leakage-audit", label: "Revenue Leakage Audit" },
];

const companyLinks = [
  { href: "/about", label: "About" },
  { href: "/pricing", label: "Pricing" },
  { href: "/blog", label: "Case Studies" },
  { href: "/blog", label: "Blog" },
  { href: "/contact", label: "Partner Program" },
  { href: "/contact", label: "Contact" },
];

const legalLinks = [
  { href: "/legal/terms-of-service", label: "Terms of Service" },
  { href: "/legal/privacy", label: "Privacy Policy" },
  { href: "/legal/cookies", label: "Cookie Policy" },
  { href: "/legal/refund", label: "Refund Policy" },
  { href: "/legal/acceptable-use", label: "Acceptable Use" },
  { href: "/legal/ai-usage", label: "AI Usage Policy" },
  { href: "/legal/dpa", label: "Data Processing Agreement" },
  { href: "/legal/limitation-of-liability", label: "Limitation of Liability" },
  { href: "/legal/intellectual-property", label: "Intellectual Property" },
  { href: "/legal/service-level-disclaimer", label: "Service Level Disclaimer" },
];

export function SiteFooter() {
  return (
    <footer className="site-footer">
      <div className="site-footer-glow" />

      <div className="mx-auto grid w-full max-w-7xl gap-8 px-4 py-10 sm:px-6 lg:grid-cols-[1.25fr_1fr_1fr_1.45fr]">
        <div className="space-y-4">
          <div className="flex items-start gap-3">
            <div className="shine-line footer-logo-shell flex h-12 w-12 items-center justify-center rounded-2xl">
              <Image
                src="/wellstreak-logo-mark.svg"
                alt="Well Streak AI logo"
                width={48}
                height={48}
                className="logo-mark"
              />
            </div>
            <div>
              <p className="font-[var(--font-space-grotesk)] text-xl font-bold text-white">Well Streak AI</p>
              <p className="mt-1 text-sm muted">Structured AI Workforce Platform</p>
              <p className="mt-1 text-sm text-white/70">support@wellstreakai.com</p>
              <p className="mt-1 text-sm text-cyan-200">Hire Intelligence. Scale Limitlessly.</p>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            <a
              href="https://www.instagram.com/wellstreakai?igsh=MWo5aml2ODVlZnV3dw=="
              target="_blank"
              rel="noreferrer"
              className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-white/20 bg-white/5 text-white/80 transition hover:border-cyan-300/50 hover:text-cyan-200 hover:shadow-[0_0_18px_rgba(34,211,238,0.45)]"
              aria-label="Instagram"
            >
              <Instagram size={16} />
            </a>
            <a
              href="https://www.facebook.com/share/18PeukTkQq/"
              target="_blank"
              rel="noreferrer"
              className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-white/20 bg-white/5 text-white/80 transition hover:border-cyan-300/50 hover:text-cyan-200 hover:shadow-[0_0_18px_rgba(34,211,238,0.45)]"
              aria-label="Facebook"
            >
              <Facebook size={16} />
            </a>
            <a
              href="https://youtube.com/@wellstreakai?si=voOb3uX8YryKvzjT"
              target="_blank"
              rel="noreferrer"
              className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-white/20 bg-white/5 text-white/80 transition hover:border-cyan-300/50 hover:text-cyan-200 hover:shadow-[0_0_18px_rgba(34,211,238,0.45)]"
              aria-label="YouTube"
            >
              <Youtube size={16} />
            </a>
            <a
              href="https://www.linkedin.com/in/sahil-imtiyaz-9a1288250"
              target="_blank"
              rel="noreferrer"
              className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-white/20 bg-white/5 text-white/80 transition hover:border-cyan-300/50 hover:text-cyan-200 hover:shadow-[0_0_18px_rgba(34,211,238,0.45)]"
              aria-label="LinkedIn"
            >
              <Linkedin size={16} />
            </a>
          </div>
        </div>

        <div className="space-y-3 border-white/10 lg:border-l lg:pl-6">
          <p className="text-xs font-semibold tracking-[0.2em] text-white/60">WORKFORCE</p>
          <ul className="space-y-2">
            {workforceLinks.map((item) => (
              <li key={item.href}>
                <Link href={item.href} className="text-sm text-white/80 transition hover:text-cyan-200">
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        <div className="space-y-3 border-white/10 lg:border-l lg:pl-6">
          <p className="text-xs font-semibold tracking-[0.2em] text-white/60">COMPANY</p>
          <ul className="space-y-2">
            {companyLinks.map((item) => (
              <li key={item.href + item.label}>
                <Link href={item.href} className="text-sm text-white/80 transition hover:text-cyan-200">
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        <div className="space-y-3 border-white/10 lg:border-l lg:pl-6">
          <p className="text-xs font-semibold tracking-[0.2em] text-white/60">LEGAL</p>
          <ul className="grid gap-2 sm:grid-cols-2 lg:grid-cols-1">
            {legalLinks.map((item) => (
              <li key={item.href}>
                <Link href={item.href} className="text-sm text-white/80 transition hover:text-cyan-200">
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </div>

      <div className="mx-auto w-full max-w-7xl px-4 pb-4 sm:px-6">
        <div className="rounded-xl border border-cyan-300/20 bg-cyan-500/10 px-4 py-3">
          <p className="text-xs font-semibold tracking-[0.12em] text-cyan-200">WHY TRUST US</p>
          <p className="mt-1 text-sm text-white/80">
            Built by Operations-First AI Architects. WellStreak AI is focused on structured digital employees, not chatbots.
            Designed for growth-stage businesses scaling operations.
          </p>
        </div>
      </div>

      <div className="mx-auto w-full max-w-7xl px-4 pb-4 sm:px-6">
        <div className="rounded-xl border border-white/10 bg-white/[0.03] px-4 py-3">
          <p className="text-sm text-white/80">We respect your data. WellStreak does not sell user data to third parties.</p>
        </div>
      </div>

      <div className="border-t border-white/10 px-4 py-4 text-center text-xs text-white/60">
        <p>© 2026 WellStreak AI Technologies | Business Performance Operating System | All Rights Reserved.</p>
        <p className="mt-1 text-white/50">
          Platform intended for operational analytics and automation support. Not financial, legal, or tax advisory.
        </p>
      </div>
    </footer>
  );
}
