type HeadProps = {
  className?: string;
};

export function Head({ className }: HeadProps) {
  return (
    <svg className={className} viewBox="0 0 320 290" fill="none" aria-hidden>
      <defs>
        <linearGradient id="wsHeadShell" x1="38" y1="34" x2="282" y2="248" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#8EE5FF" stopOpacity="0.68" />
          <stop offset="0.55" stopColor="#1EA7FF" stopOpacity="0.52" />
          <stop offset="1" stopColor="#0A0F1C" stopOpacity="0.86" />
        </linearGradient>
        <linearGradient id="wsHeadFace" x1="96" y1="84" x2="225" y2="214" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#163A63" stopOpacity="0.88" />
          <stop offset="1" stopColor="#090F1E" stopOpacity="0.98" />
        </linearGradient>
      </defs>

      <path
        d="M72 74C72 48 93 27 119 27H201C227 27 248 48 248 74V171C248 207 220 236 184 236H136C100 236 72 207 72 171V74Z"
        fill="url(#wsHeadShell)"
        stroke="rgba(79,209,255,0.72)"
        strokeWidth="2.4"
      />
      <path
        d="M102 90C102 78 112 68 124 68H196C208 68 218 78 218 90V170C218 194 199 213 175 213H145C121 213 102 194 102 170V90Z"
        fill="url(#wsHeadFace)"
        stroke="rgba(79,209,255,0.34)"
        strokeWidth="1.4"
      />
      <path
        d="M132 248H188C188 261 177 272 164 272H156C143 272 132 261 132 248Z"
        fill="rgba(79,209,255,0.22)"
        stroke="rgba(79,209,255,0.45)"
        strokeWidth="1.6"
      />
      <path
        d="M122 176H198"
        stroke="rgba(79,209,255,0.46)"
        strokeWidth="3"
        strokeLinecap="round"
      />
      <path
        d="M118 142H202"
        stroke="rgba(79,209,255,0.2)"
        strokeWidth="2"
        strokeLinecap="round"
      />
    </svg>
  );
}
