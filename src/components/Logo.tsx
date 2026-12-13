export function Logo({ size = 26 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden="true">
      <defs>
        <linearGradient id="pm-g" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#22d3ee" />
          <stop offset="1" stopColor="#10b981" />
        </linearGradient>
      </defs>
      <path d="M16 2 4 7v8c0 7.4 5.1 13.3 12 15 6.9-1.7 12-7.6 12-15V7L16 2Z" fill="url(#pm-g)" />
      <circle cx="16" cy="15" r="2.6" fill="#040812" />
      <circle cx="10.5" cy="11" r="1.6" fill="#040812" />
      <circle cx="21.5" cy="11" r="1.6" fill="#040812" />
      <circle cx="16" cy="22" r="1.6" fill="#040812" />
      <path d="M10.5 11 16 15l5.5-4M16 15v7" stroke="#040812" strokeWidth="1.2" />
    </svg>
  );
}
