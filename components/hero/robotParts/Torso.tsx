type TorsoProps = {
  className?: string;
};

export function Torso({ className }: TorsoProps) {
  return (
    <svg className={className} viewBox="0 0 360 350" fill="none" aria-hidden>
      <defs>
        <linearGradient id="wsTorsoShell" x1="56" y1="44" x2="305" y2="286" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#1EA7FF" stopOpacity="0.42" />
          <stop offset="0.48" stopColor="#0E4F7A" stopOpacity="0.72" />
          <stop offset="1" stopColor="#08101E" stopOpacity="0.98" />
        </linearGradient>
      </defs>

      <path
        d="M76 74C76 51 95 32 118 32H242C265 32 284 51 284 74V229C284 274 248 310 203 310H157C112 310 76 274 76 229V74Z"
        fill="url(#wsTorsoShell)"
        stroke="rgba(79,209,255,0.66)"
        strokeWidth="2.2"
      />
      <path
        d="M130 102C130 94 136 88 144 88H216C224 88 230 94 230 102V158C230 166 224 172 216 172H144C136 172 130 166 130 158V102Z"
        fill="rgba(79,209,255,0.12)"
        stroke="rgba(79,209,255,0.34)"
        strokeWidth="1.8"
      />
      <path d="M180 88V172" stroke="rgba(79,209,255,0.32)" strokeWidth="2" strokeLinecap="round" />
      <path d="M116 220H244" stroke="rgba(79,209,255,0.3)" strokeWidth="2.2" strokeLinecap="round" />
      <path d="M136 248H224" stroke="rgba(79,209,255,0.22)" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}
