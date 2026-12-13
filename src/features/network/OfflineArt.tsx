/** A Wi-Fi sign struck through, on a patch of ground: the picture for "no internet". */
export function OfflineArt({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 240 170" className={className} role="img" aria-hidden="true">
      <ellipse cx="120" cy="152" rx="100" ry="11" fill="#e6ebf7" />
      <g fill="#eef2fb">
        <circle cx="40" cy="62" r="13" />
        <circle cx="56" cy="56" r="17" />
        <circle cx="72" cy="64" r="11" />
        <rect x="40" y="62" width="34" height="13" rx="6.5" />
        <circle cx="184" cy="40" r="10" />
        <circle cx="197" cy="35" r="13" />
        <rect x="184" y="40" width="26" height="10" rx="5" />
      </g>
      <g fill="#9bd06a">
        <circle cx="46" cy="142" r="11" />
        <circle cx="61" cy="135" r="15" />
        <circle cx="76" cy="143" r="10" />
        <circle cx="166" cy="143" r="10" />
        <circle cx="181" cy="134" r="16" />
        <circle cx="197" cy="142" r="11" />
      </g>
      <g fill="#7dbb4c">
        <circle cx="64" cy="141" r="9" />
        <circle cx="185" cy="141" r="10" />
      </g>
      <g fill="none" stroke="#3f6fdc" strokeWidth="14" strokeLinecap="round">
        <path d="M70.5 82.5A70 70 0 0 1 169.5 82.5" />
        <path d="M87.5 99.5A46 46 0 0 1 152.5 99.5" />
        <path d="M104.4 116.4A22 22 0 0 1 135.6 116.4" />
      </g>
      <circle cx="120" cy="132" r="9.5" fill="#3f6fdc" />
      <path d="M84 50L158 130" stroke="#f8faff" strokeWidth="22" strokeLinecap="round" />
      <path d="M84 50L158 130" stroke="#ef6248" strokeWidth="12" strokeLinecap="round" />
    </svg>
  );
}
