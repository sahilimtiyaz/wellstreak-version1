import Image from "next/image";
import Link from "next/link";

const footerLinks = [
  { href: "/legal/privacy", label: "Privacy Policy" },
  { href: "/legal/terms", label: "Terms of Service" },
  { href: "/legal/dpa", label: "DPA" },
  { href: "/legal/cookies", label: "Cookie Policy" },
  { href: "/legal/acceptable-use", label: "Acceptable Use" },
  { href: "/legal/refund", label: "Refund Policy" },
  { href: "/legal/referral-terms", label: "Referral Terms" },
  { href: "/security", label: "Security" },
  { href: "/about", label: "About" },
  { href: "/blog", label: "Blog" },
  { href: "/contact", label: "Contact" },
  { href: "/support", label: "Support Center" },
  { href: "/pricing", label: "Pricing" },
  { href: "/meta-review", label: "Meta Review Guide" },
];

export function SiteFooter() {
  return (
    <footer className="site-footer">
      <div className="site-footer-glow" />
      <div className="mx-auto grid w-full max-w-7xl gap-6 px-4 py-8 sm:px-6 md:grid-cols-3">
        <div>
          <div className="flex items-start gap-3">
            <div className="shine-line footer-logo-shell flex h-12 w-12 items-center justify-center rounded-2xl">
              <Image src="/wellstreak-logo-mark.svg" alt="Well Streak AI logo" width={48} height={48} className="logo-mark" />
            </div>
            <div>
              <p className="font-[var(--font-space-grotesk)] text-xl font-bold text-white">Well Streak AI</p>
              <p className="mt-2 text-sm muted">
                Structured AI workforce platform built for premium automation across sales, support, and HR.
              </p>
            </div>
          </div>
        </div>

        <div className="md:justify-self-center">
          <p className="text-xs font-semibold tracking-[0.2em] text-white/60">PLATFORM</p>
          <ul className="mt-3 space-y-2">
            <li className="text-sm text-white/80">Sales AI</li>
            <li className="text-sm text-white/80">Support AI</li>
            <li className="text-sm text-white/80">HR AI</li>
          </ul>
        </div>

        <div className="md:justify-self-end">
          <p className="text-xs font-semibold tracking-[0.2em] text-white/60">COMPANY</p>
          <div className="mt-3 flex flex-wrap gap-2">
            {footerLinks.map((link) => (
              <Link key={link.href} href={link.href} className="footer-link-chip">
                {link.label}
              </Link>
            ))}
          </div>
          <p className="mt-3 text-sm text-white/70">support@wellstreakai.com</p>
        </div>
      </div>
      <div className="border-t border-white/10 px-4 py-3 text-center text-xs text-white/50">
        (c) 2026 Well Streak AI. All rights reserved.
      </div>
    </footer>
  );
}


