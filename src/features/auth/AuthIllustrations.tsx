// Animated illustrations for the auth screens. The motion lives in globals.css (.anim-* classes).
// Login: a checklist that ticks itself off.  Sign up: a rocket lifting off with a fresh task card.

const delay = (s: number) => ({ animationDelay: `${s}s` });

function Sparkle({ x, y, d = 0, size = 9 }: { x: number; y: number; d?: number; size?: number }) {
  return (
    <g className="anim-twinkle" style={delay(d)}>
      <path
        d={`M${x} ${y - size}v${size * 2}M${x - size} ${y}h${size * 2}`}
        className="stroke-white/80"
        strokeWidth="3"
        strokeLinecap="round"
      />
    </g>
  );
}

const noteRows = [
  { y: 88, w: 58, d: 0 },
  { y: 126, w: 44, d: 1.2 },
  { y: 164, w: 52, d: 2.4 },
  { y: 202, w: 40, d: 3.6 },
];


export function LoginIllustration() {
  const rows = [
    { y: 108, w: 132, d: 0 },
    { y: 154, w: 104, d: 1.3 },
    { y: 200, w: 120, d: 2.6 },
  ];

  return (
    <svg viewBox="0 0 420 320" fill="none" aria-hidden className="mx-auto w-full max-w-md">
      <ellipse cx="210" cy="300" rx="150" ry="10" className="fill-white/15" />

      <Sparkle x={48} y={96} d={0} />
      <Sparkle x={382} y={150} d={1.1} size={7} />
      <Sparkle x={62} y={236} d={0.6} size={6} />
      <circle cx="372" cy="226" r="5" className="fill-white/40" />

      {/* checklist card */}
      <g className="anim-float-slow">
        <rect x="64" y="54" width="250" height="210" rx="26" className="fill-white/20" transform="rotate(-7 189 159)" />
        <rect x="80" y="40" width="250" height="210" rx="26" className="fill-white" />
        <rect x="106" y="64" width="96" height="12" rx="6" className="fill-ink" />
        <rect x="106" y="82" width="60" height="8" rx="4" className="fill-brand/25" />

        {rows.map((r) => (
          <g key={r.y}>
            <circle cx="124" cy={r.y} r="12" strokeWidth="3" className="stroke-brand/30" />
            <g className="anim-pop" style={delay(r.d)}>
              <circle cx="124" cy={r.y} r="13" className="fill-mint" />
            </g>
            <path
              d={`M117.5 ${r.y} l5 5 l9 -10`}
              className="anim-check stroke-white"
              strokeWidth="3.5"
              strokeLinecap="round"
              strokeLinejoin="round"
              style={delay(r.d)}
            />
            <rect x="150" y={r.y - 7} width={r.w} height="14" rx="7" className="fill-brand/15" />
          </g>
        ))}
      </g>

      {/* security badge */}
      <g transform="translate(340 66)">
        <g className="anim-float" style={delay(0.5)}>
          <path d="M0 -26 L23 -17 V5 C23 19 12 28 0 33 C-12 28 -23 19 -23 5 V-17 Z" className="fill-sun" />
          <rect x="-8" y="-3" width="16" height="13" rx="3.5" className="fill-ink" />
          <path d="M-4.5 -3 v-4.5 a4.5 4.5 0 0 1 9 0 v4.5" className="stroke-ink" strokeWidth="3" strokeLinecap="round" />
        </g>
      </g>

      {/* today pill */}
      <g transform="translate(236 236)">
        <g className="anim-float-slow" style={delay(1.2)}>
          <rect width="156" height="46" rx="23" className="fill-white" />
          <circle cx="24" cy="23" r="13" className="fill-mint" />
          <path d="M17.5 23.5 l4.5 4.5 l8.5 -9.5" className="stroke-white" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" />
          <text x="46" y="28" fontSize="14" fontWeight="600" className="fill-ink">
            3 tasks today
          </text>
        </g>
      </g>
    </svg>
  );
}

export function RegisterIllustration() {
  return (
    <svg viewBox="0 0 420 320" fill="none" aria-hidden className="mx-auto w-full max-w-md">
      <ellipse cx="210" cy="298" rx="165" ry="9" className="fill-white/15" />

      <Sparkle x={56} y={40} d={0.2} size={7} />
      <Sparkle x={388} y={120} d={1} size={8} />
      <Sparkle x={120} y={190} d={0.6} size={5} />
      <circle cx="396" cy="216" r="4" className="fill-white/50" />
      <circle cx="30" cy="150" r="4" className="fill-white/40" />

      {/* plant */}
      <g transform="translate(62 292)">
        <g className="anim-sway">
          <ellipse cx="-12" cy="-52" rx="9" ry="24" transform="rotate(-28 -12 -52)" className="fill-mint" />
          <ellipse cx="12" cy="-56" rx="9" ry="26" transform="rotate(26 12 -56)" className="fill-mint" />
          <ellipse cx="0" cy="-64" rx="9" ry="28" className="fill-mint/80" />
        </g>
        <path d="M-20 -32 H20 L15 0 H-15 Z" className="fill-coral" />
        <rect x="-23" y="-36" width="46" height="8" rx="4" className="fill-coral" />
      </g>

      {/* floating note card (top left) */}
      <g transform="translate(18 62)">
        <g className="anim-float-slow" style={delay(0.3)}>
          <rect width="104" height="48" rx="14" className="fill-white" />
          <circle cx="24" cy="24" r="12" className="fill-sun" />
          <path d="M18 24.5 l4 4 l8 -9" className="stroke-ink" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
          <rect x="44" y="14" width="46" height="8" rx="4" className="fill-ink" />
          <rect x="44" y="28" width="30" height="7" rx="3.5" className="fill-plum/30" />
        </g>
      </g>

      {/* floating note card (top right) */}
      <g transform="translate(296 34)">
        <g className="anim-float" style={delay(1)}>
          <rect width="112" height="48" rx="14" className="fill-white" />
          <circle cx="24" cy="24" r="12" className="fill-plum" />
          <path d="M18 24.5 l4 4 l8 -9" className="stroke-white" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
          <text x="44" y="29" fontSize="13" fontWeight="600" className="fill-ink">
            Daily plan
          </text>
        </g>
      </g>

      {/* phone */}
      <g>
        <rect x="150" y="22" width="130" height="258" rx="24" className="fill-ink" />
        <rect x="158" y="32" width="114" height="238" rx="17" className="fill-white" />
        <rect x="196" y="36" width="38" height="5" rx="2.5" className="fill-ink/20" />

        <rect x="170" y="50" width="62" height="11" rx="5.5" className="fill-ink" />
        <rect x="170" y="66" width="38" height="7" rx="3.5" className="fill-plum/30" />

        {noteRows.map((r) => (
          <g key={r.y}>
            <rect x="166" y={r.y - 17} width="98" height="34" rx="11" className="fill-brand/10" />
            <circle cx="184" cy={r.y} r="9" strokeWidth="2.5" className="stroke-brand/35" />
            <g className="anim-pop" style={delay(r.d)}>
              <circle cx="184" cy={r.y} r="10" className="fill-mint" />
            </g>
            <path
              d={`M179.5 ${r.y} l3.5 3.5 l7 -8`}
              className="anim-check stroke-white"
              strokeWidth="3"
              strokeLinecap="round"
              strokeLinejoin="round"
              style={delay(r.d)}
            />
            <rect x="202" y={r.y - 8} width={r.w} height="7" rx="3.5" className="fill-ink/70" />
            <rect x="202" y={r.y + 3} width={r.w - 16} height="5" rx="2.5" className="fill-brand/25" />
          </g>
        ))}

        {/* add button */}
        <g className="anim-pop" style={delay(0.6)}>
          <circle cx="248" cy="246" r="14" className="fill-plum" />
        </g>
        <circle cx="248" cy="246" r="14" className="fill-plum" />
        <path d="M241 246h14M248 239v14" className="stroke-white" strokeWidth="3" strokeLinecap="round" />
      </g>

      {/* person */}
      <g transform="translate(336 0)">
        {/* legs + shoes */}
        <rect x="-17" y="214" width="14" height="68" rx="7" className="fill-ink" />
        <rect x="3" y="214" width="14" height="68" rx="7" className="fill-ink" />
        <ellipse cx="-10" cy="284" rx="12" ry="5.5" className="fill-coral" />
        <ellipse cx="10" cy="284" rx="12" ry="5.5" className="fill-coral" />
        {/* body */}
        <rect x="-26" y="142" width="52" height="84" rx="22" className="fill-sun" />
        {/* resting arm */}
        <path d="M19 160 Q33 190 26 210" className="stroke-sun" strokeWidth="12" strokeLinecap="round" />
        <circle cx="26" cy="212" r="6" className="fill-[#ffd2b0]" />
        {/* head */}
        <rect x="-5" y="126" width="10" height="14" rx="5" className="fill-[#ffd2b0]" />
        <circle cx="0" cy="116" r="19" className="fill-[#ffd2b0]" />
        <path d="M-20 114 C-22 88 22 88 20 114 C10 104 -8 102 -20 114 Z" className="fill-ink" />
        {/* pointing arm (taps the screen) */}
        <g className="anim-tap">
          <path d="M-18 158 Q-44 160 -58 136" className="stroke-sun" strokeWidth="12" strokeLinecap="round" />
          <circle cx="-59" cy="133" r="6.5" className="fill-[#ffd2b0]" />
        </g>
      </g>
    </svg>
  );
}