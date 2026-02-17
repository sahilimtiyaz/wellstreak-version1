type SuitBasicProps = {
  className?: string;
};

export function SuitBasic({ className }: SuitBasicProps) {
  return (
    <svg className={className} viewBox="0 0 400 390" fill="none" aria-hidden>
      <defs>
        <linearGradient id="wsSuitBasic" x1="46" y1="34" x2="352" y2="354" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#1EA7FF" stopOpacity="0.28" />
          <stop offset="0.6" stopColor="#0E4B74" stopOpacity="0.58" />
          <stop offset="1" stopColor="#070D1A" stopOpacity="0.92" />
        </linearGradient>
      </defs>

      <path
        d="M96 84C96 55 119 32 148 32H252C281 32 304 55 304 84V292C304 329 274 358 237 358H163C126 358 96 329 96 292V84Z"
        fill="url(#wsSuitBasic)"
        stroke="rgba(79,209,255,0.58)"
        strokeWidth="2.2"
      />
      <path
        d="M150 92H250C258 92 264 98 264 106V150C264 158 258 164 250 164H150C142 164 136 158 136 150V106C136 98 142 92 150 92Z"
        fill="rgba(79,209,255,0.16)"
        stroke="rgba(79,209,255,0.34)"
        strokeWidth="1.8"
      />
      <path d="M200 90V164" stroke="rgba(79,209,255,0.3)" strokeWidth="2" />
      <path d="M126 224H274" stroke="rgba(79,209,255,0.32)" strokeWidth="2.2" strokeLinecap="round" />
      <path d="M142 258H258" stroke="rgba(79,209,255,0.22)" strokeWidth="2.2" strokeLinecap="round" />
    </svg>
  );
}
