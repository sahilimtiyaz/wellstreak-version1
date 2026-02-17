type ArmsProps = {
  side: "left" | "right";
  className?: string;
};

export function Arms({ side, className }: ArmsProps) {
  const mirrored = side === "right";
  return (
    <svg className={className} viewBox="0 0 160 280" fill="none" aria-hidden>
      <defs>
        <linearGradient id={`wsArm-${side}`} x1="24" y1="20" x2="136" y2="244" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#90E6FF" stopOpacity="0.38" />
          <stop offset="0.55" stopColor="#1EA7FF" stopOpacity="0.5" />
          <stop offset="1" stopColor="#08101E" stopOpacity="0.95" />
        </linearGradient>
      </defs>
      <g transform={mirrored ? "translate(160,0) scale(-1,1)" : undefined}>
        <path
          d="M50 30C50 18 60 8 72 8H88C100 8 110 18 110 30V104C110 118 99 130 85 130H75C61 130 50 118 50 104V30Z"
          fill={`url(#wsArm-${side})`}
          stroke="rgba(79,209,255,0.56)"
          strokeWidth="1.8"
        />
        <path
          d="M56 132C56 121 65 112 76 112H84C95 112 104 121 104 132V212C104 228 91 241 75 241H67C58 241 50 233 50 224V138C50 135 52 132 56 132Z"
          fill={`url(#wsArm-${side})`}
          stroke="rgba(79,209,255,0.44)"
          strokeWidth="1.6"
        />
        <path d="M66 72H95" stroke="rgba(79,209,255,0.34)" strokeWidth="2" strokeLinecap="round" />
        <path d="M64 176H94" stroke="rgba(79,209,255,0.26)" strokeWidth="2" strokeLinecap="round" />
      </g>
    </svg>
  );
}
