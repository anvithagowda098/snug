/**
 * Fixed night landscape behind every screen: misty ridges, a moon, one warm window. Pure SVG, no image files.
 * Each depth is its own full-size SVG layer, so scroll parallax and fog drift move whole layers
 * (compositor-only transforms) instead of repainting the scene. Shapes run below the viewBox
 * (overflow visible) so a layer that slides up never shows a gap.
 */
const VB = { viewBox: '0 0 1440 900', preserveAspectRatio: 'xMidYMax slice', overflow: 'visible' } as const
const FULL = 'absolute inset-0 h-full w-full'
const LAYER = 'absolute inset-0'
const WIDE = 'absolute inset-y-0 -left-24 h-full w-[calc(100%+12rem)]'

export function Backdrop() {
  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 -z-10 overflow-hidden bg-[#12303a]">
      <div className={`${LAYER} bd-sky`}>
        <svg {...VB} className={FULL}>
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
          </defs>
          <rect y="-200" width="1440" height="1300" fill="url(#bd-sky)" />
          <g fill="#fff">
            {[[140, 90, 1.4], [310, 160, 1], [520, 70, 1.2], [690, 130, 0.9], [880, 60, 1.3], [1010, 210, 1], [1290, 90, 1.2], [1380, 220, 0.9], [230, 260, 0.8], [760, 250, 0.8]].map(([x, y, r]) =>
              <circle key={`${x}-${y}`} cx={x} cy={y} r={r} opacity="0.7" />)}
          </g>
          <circle cx="1130" cy="150" r="150" fill="url(#bd-moonglow)" />
          <circle cx="1130" cy="150" r="34" fill="#f3ecd8" opacity="0.92" />
        </svg>
      </div>

      <div className={`${LAYER} bd-far`}>
        <svg {...VB} className={FULL}>
          <defs><filter id="bd-soft" x="-10%" y="-10%" width="120%" height="120%"><feGaussianBlur stdDeviation="5" /></filter></defs>
          <path filter="url(#bd-soft)" fill="#83a6ad" opacity="0.8"
            d="M0 660 C120 620 200 560 300 580 S480 510 600 560 S800 620 900 580 S1100 490 1220 540 S1380 600 1440 580 V1300 H0Z" />
        </svg>
        <div className={`${LAYER} bd-drift`}>
          <svg {...VB} className={WIDE}>
            <defs><filter id="bd-fog" x="-20%" y="-50%" width="140%" height="200%"><feGaussianBlur stdDeviation="28" /></filter></defs>
            <ellipse cx="720" cy="670" rx="900" ry="60" fill="#dfeced" opacity="0.3" filter="url(#bd-fog)" />
          </svg>
        </div>
      </div>

      <div className={`${LAYER} bd-mid`}>
        <svg {...VB} className={FULL}>
          <path fill="#5f8a95" d="M0 720 C150 680 260 660 380 690 S600 760 760 700 S980 640 1120 680 S1340 740 1440 710 V1300 H0Z" />
        </svg>
        <div className={`${LAYER} bd-drift-slow`}>
          <svg {...VB} className={WIDE}>
            <defs><filter id="bd-fog2" x="-20%" y="-50%" width="140%" height="200%"><feGaussianBlur stdDeviation="28" /></filter></defs>
            <ellipse cx="600" cy="760" rx="800" ry="50" fill="#cfe1e3" opacity="0.25" filter="url(#bd-fog2)" />
          </svg>
        </div>
      </div>

      <div className={`${LAYER} bd-near`}>
        <svg {...VB} className={FULL}>
          <defs>
            <radialGradient id="bd-warm">
              <stop offset="0" stopColor="#ffb35c" stopOpacity="0.85" />
              <stop offset="1" stopColor="#ff8a3d" stopOpacity="0" />
            </radialGradient>
          </defs>
          <path fill="#2f5a66" d="M0 800 C200 760 360 780 520 810 S820 760 1000 780 S1300 840 1440 800 V1300 H0Z" />
          {/* the warm room */}
          <circle className="bd-glow" cx="868" cy="764" r="46" fill="url(#bd-warm)" />
          <path fill="#183942" d="M842 784 V760 L868 742 L894 760 V784 Z" />
          <rect x="862" y="760" width="12" height="10" rx="1.5" fill="#ffc074" />
          <path fill="#15323b" d="M0 880 C240 850 480 860 720 890 S1200 860 1440 880 V1300 H0Z" />
        </svg>
      </div>
    </div>
  )
}
