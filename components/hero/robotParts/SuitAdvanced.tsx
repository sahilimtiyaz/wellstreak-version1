type SuitAdvancedProps = {
  className?: string;
};

export function SuitAdvanced({ className }: SuitAdvancedProps) {
  return (
    <svg className={className} viewBox="0 0 400 390" fill="none" aria-hidden>
      <defs>
        <linearGradient id="wsSuitAdvanced" x1="64" y1="36" x2="336" y2="362" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#9DF0FF" stopOpacity="0.45" />
          <stop offset="0.5" stopColor="#4FD1FF" stopOpacity="0.62" />
          <stop offset="1" stopColor="#1EA7FF" stopOpacity="0.34" />
        </linearGradient>
      </defs>

      <path
        d="M104 88C104 64 124 44 148 44H252C276 44 296 64 296 88V292C296 324 270 350 238 350H162C130 350 104 324 104 292V88Z"
        fill="url(#wsSuitAdvanced)"
        stroke="rgba(79,209,255,0.84)"
        strokeWidth="2.6"
      />

      <path d="M132 112H268" stroke="rgba(79,209,255,0.88)" strokeWidth="2.8" strokeLinecap="round" />
      <path d="M200 112V332" stroke="rgba(79,209,255,0.68)" strokeWidth="2.4" strokeLinecap="round" />
      <path d="M130 214H270" stroke="rgba(79,209,255,0.68)" strokeWidth="2.6" strokeLinecap="round" />
      <path d="M150 276H250" stroke="rgba(79,209,255,0.64)" strokeWidth="2.6" strokeLinecap="round" />

      <circle cx="200" cy="154" r="15" fill="rgba(79,209,255,0.22)" stroke="rgba(79,209,255,0.92)" strokeWidth="2.6" />
      <circle cx="200" cy="154" r="6.5" fill="#A8F1FF" />
    </svg>
  );
}
