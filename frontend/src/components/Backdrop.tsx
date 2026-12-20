/** Fixed night landscape behind every screen: misty ridges, a moon, one warm window. Pure SVG, no image files. */
export function Backdrop() {
  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 -z-10 overflow-hidden bg-[#12303a]">
      <svg className="h-full w-full" viewBox="0 0 1440 900" preserveAspectRatio="xMidYMax slice">
        <defs>
          <linearGradient id="bd-sky" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#0c2229" />
            <stop offset="0.42" stopColor="#24505d" />
            <stop offset="0.7" stopColor="#557f8a" />
            <stop offset="1" stopColor="#8fb0b5" />
          </linearGradient>
          <radialGradient id="bd-moonglow">
            <stop offset="0" stopColor="#f3ecd8" stopOpacity="0.45" />
            <stop offset="1" stopColor="#f3ecd8" stopOpacity="0" />
          </radialGradient>
          <radialGradient id="bd-warm">
            <stop offset="0" stopColor="#ffb35c" stopOpacity="0.85" />
            <stop offset="1" stopColor="#ff8a3d" stopOpacity="0" />
          </radialGradient>
          <filter id="bd-soft" x="-10%" y="-10%" width="120%" height="120%"><feGaussianBlur stdDeviation="5" /></filter>
          <filter id="bd-fog" x="-20%" y="-50%" width="140%" height="200%"><feGaussianBlur stdDeviation="28" /></filter>
        </defs>

        <rect width="1440" height="900" fill="url(#bd-sky)" />
        <g fill="#fff">
          {[[140, 90, 1.4], [310, 160, 1], [520, 70, 1.2], [690, 130, 0.9], [880, 60, 1.3], [1010, 210, 1], [1290, 90, 1.2], [1380, 220, 0.9], [230, 260, 0.8], [760, 250, 0.8]].map(([x, y, r]) =>
            <circle key={`${x}-${y}`} cx={x} cy={y} r={r} opacity="0.7" />)}
        </g>
        <circle cx="1130" cy="150" r="150" fill="url(#bd-moonglow)" />
        <circle cx="1130" cy="150" r="34" fill="#f3ecd8" opacity="0.92" />

        <g transform="translate(0 60)">
        <path filter="url(#bd-soft)" fill="#83a6ad" opacity="0.8"
          d="M0 600 C120 560 200 500 300 520 S480 450 600 500 S800 560 900 520 S1100 430 1220 480 S1380 540 1440 520 V960 H0Z" />
        <ellipse cx="720" cy="610" rx="900" ry="60" fill="#dfeced" opacity="0.3" filter="url(#bd-fog)" />
        <path fill="#5f8a95"
          d="M0 660 C150 620 260 600 380 630 S600 700 760 640 S980 580 1120 620 S1340 680 1440 650 V960 H0Z" />
        <ellipse cx="600" cy="700" rx="800" ry="50" fill="#cfe1e3" opacity="0.25" filter="url(#bd-fog)" />
        <path fill="#2f5a66"
          d="M0 740 C200 700 360 720 520 750 S820 700 1000 720 S1300 780 1440 740 V960 H0Z" />

        {/* the warm room */}
        <circle cx="868" cy="704" r="46" fill="url(#bd-warm)" />
        <path fill="#183942" d="M842 724 V700 L868 682 L894 700 V724 Z" />
        <rect x="862" y="700" width="12" height="10" rx="1.5" fill="#ffc074" />

        <path fill="#15323b"
          d="M0 820 C240 790 480 800 720 830 S1200 800 1440 820 V960 H0Z" />
        </g>
      </svg>
    </div>
  )
}
