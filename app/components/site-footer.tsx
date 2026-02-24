import Image from "next/image";
import Link from "next/link";
import { Facebook, Instagram, Linkedin, Youtube } from "lucide-react";

export function SiteFooter() {
  return (
    <footer className="site-footer">
      <div className="site-footer-glow" />
      <div className="mx-auto grid w-full max-w-7xl gap-6 px-4 py-8 sm:px-6 md:grid-cols-2 lg:grid-cols-4">
        <div className="space-y-3">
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
              <p className="mt-2 text-sm muted">Structured AI Workforce Platform</p>
              <p className="mt-2 text-sm text-white/70">support@wellstreakai.com</p>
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

        <div>
          <p className="text-xs font-semibold tracking-[0.2em] text-white/60">WORKFORCE</p>
          <ul className="mt-3 space-y-2">
            <li>
              <Link href="/ai-sales-employee" className="text-sm text-white/80 transition hover:text-cyan-200">
                AI Sales Employee
              </Link>
            </li>
            <li>
              <Link href="/ai-support-automation" className="text-sm text-white/80 transition hover:text-cyan-200">
                AI Support Employee
              </Link>
            </li>
            <li>
              <Link href="/ai-hr-automation" className="text-sm text-white/80 transition hover:text-cyan-200">
                AI HR Employee
              </Link>
            </li>
            <li>
              <Link href="/#ai-revenue-leakage-audit" className="text-sm text-white/80 transition hover:text-cyan-200">
                Revenue Leakage Audit
              </Link>
            </li>
          </ul>
        </div>

        <div>
          <p className="text-xs font-semibold tracking-[0.2em] text-white/60">COMPANY</p>
          <ul className="mt-3 space-y-2">
            <li>
              <Link href="/about" className="text-sm text-white/80 transition hover:text-cyan-200">
                About
              </Link>
            </li>
            <li>
              <Link href="/pricing" className="text-sm text-white/80 transition hover:text-cyan-200">
                Pricing
              </Link>
            </li>
            <li>
              <Link href="/blog" className="text-sm text-white/80 transition hover:text-cyan-200">
                Case Studies
              </Link>
            </li>
            <li>
              <Link href="/blog" className="text-sm text-white/80 transition hover:text-cyan-200">
                Blog
              </Link>
            </li>
            <li>
              <Link href="/contact" className="text-sm text-white/80 transition hover:text-cyan-200">
                Partner Program
              </Link>
            </li>
            <li>
              <Link href="/contact" className="text-sm text-white/80 transition hover:text-cyan-200">
                Contact
              </Link>
            </li>
          </ul>
        </div>

        <div>
          <p className="text-xs font-semibold tracking-[0.2em] text-white/60">LEGAL</p>
          <ul className="mt-3 space-y-2">
            <li>
              <Link href="/legal/privacy" className="text-sm text-white/80 transition hover:text-cyan-200">
                Privacy Policy
              </Link>
            </li>
            <li>
              <Link href="/legal/terms" className="text-sm text-white/80 transition hover:text-cyan-200">
                Terms of Service
              </Link>
            </li>
            <li>
              <Link href="/legal/refund" className="text-sm text-white/80 transition hover:text-cyan-200">
                Refund Policy
              </Link>
            </li>
            <li>
              <Link href="/legal/dpa" className="text-sm text-white/80 transition hover:text-cyan-200">
                Data Protection
              </Link>
            </li>
          </ul>
        </div>
      </div>

      <div className="mx-auto w-full max-w-7xl px-4 pb-4 sm:px-6">
        <div className="rounded-xl border border-cyan-300/20 bg-cyan-500/10 px-4 py-3">
          <p className="text-xs font-semibold tracking-[0.12em] text-cyan-200">WHY TRUST US</p>
          <p className="mt-1 text-sm text-white/80">
            Built by Operations-First AI Architects. WellStreak AI is focused on structured digital employees, not chatbots. Designed for growth-stage businesses scaling operations.
          </p>
        </div>
      </div>

      <div className="border-t border-white/10 px-4 py-3 text-center text-xs text-white/50">
        (c) 2026 WellStreak AI. All rights reserved.
      </div>
    </footer>
  );
}

