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

const confetti = [
  { x: 40, c: "fill-sun", d: 0, t: 6.5, r: true },
  { x: 92, c: "fill-mint", d: 1.4, t: 7.5, r: false },
  { x: 150, c: "fill-coral", d: 3.1, t: 6, r: true },
  { x: 232, c: "fill-sky", d: 0.7, t: 7, r: false },
  { x: 296, c: "fill-sun", d: 2.2, t: 6.8, r: false },
  { x: 350, c: "fill-coral", d: 4, t: 7.2, r: true },
  { x: 388, c: "fill-mint", d: 2.8, t: 6.2, r: true },
];

export function RegisterIllustration() {
  return (
    <svg viewBox="0 0 420 320" fill="none" aria-hidden className="mx-auto w-full max-w-md">
      {/* stars */}
      <Sparkle x={210} y={28} d={0.3} size={6} />
      <Sparkle x={104} y={142} d={1.2} size={7} />
      <Sparkle x={330} y={128} d={0.8} size={8} />
      <circle cx="46" cy="170" r="4" className="fill-white/50" />
      <circle cx="398" cy="96" r="4" className="fill-white/50" />

      {/* clouds */}
      <g className="anim-drift fill-white/20">
        <rect x="26" y="262" width="118" height="28" rx="14" />
        <circle cx="66" cy="260" r="17" />
        <circle cx="100" cy="255" r="22" />
      </g>
      <g className="anim-drift fill-white/15" style={{ animationDelay: "-3s" }}>
        <rect x="286" y="276" width="110" height="24" rx="12" />
        <circle cx="322" cy="274" r="15" />
        <circle cx="352" cy="269" r="19" />
      </g>

      {/* confetti */}
      {confetti.map((p) => (
        <g key={p.x}>
          {p.r ? (
            <rect x={p.x} y="-10" width="9" height="9" rx="2.5" className={`anim-fall ${p.c}`} style={{ animationDelay: `${p.d}s`, animationDuration: `${p.t}s` }} />
          ) : (
            <circle cx={p.x} cy="-6" r="4.5" className={`anim-fall ${p.c}`} style={{ animationDelay: `${p.d}s`, animationDuration: `${p.t}s` }} />
          )}
        </g>
      ))}

      {/* planet */}
      <g transform="translate(356 62)">
        <g className="anim-float-slow" style={delay(0.4)}>
          <circle r="20" className="fill-sun" />
          <ellipse rx="34" ry="9" transform="rotate(-20)" className="stroke-white/80" strokeWidth="3" />
        </g>
      </g>

      {/* exhaust puffs */}
      {[0, 0.7, 1.4].map((d) => (
        <circle key={d} cx="210" cy="252" r="10" className="anim-puff fill-white/40" style={delay(d)} />
      ))}

      {/* rocket */}
      <g transform="translate(210 150)">
        <g className="anim-rocket">
          <g transform="translate(0 28)">
            <g className="anim-flame">
              <path d="M-15 0 Q0 66 15 0 Z" className="fill-sun" />
              <path d="M-8 0 Q0 40 8 0 Z" className="fill-white" />
            </g>
          </g>
          <path d="M-30 0 L-58 38 L-30 30 Z" className="fill-coral" />
          <path d="M30 0 L58 38 L30 30 Z" className="fill-coral" />
          <path d="M0 -90 C30 -62 38 -22 30 30 L-30 30 C-38 -22 -30 -62 0 -90 Z" className="fill-white" />
          <rect x="-31" y="12" width="62" height="9" className="fill-plum/30" />
          <path d="M0 -90 C13 -77 21 -64 25 -52 L-25 -52 C-21 -64 -13 -77 0 -90 Z" className="fill-coral" />
          <circle cy="-18" r="16" className="fill-ink" />
          <circle cy="-18" r="11" className="fill-sky" />
          <circle cx="-3.5" cy="-21.5" r="3.5" className="fill-white/70" />
        </g>
      </g>

      {/* new task card */}
      <g transform="translate(24 52)">
        <g className="anim-float-slow" style={delay(0.2)}>
          <rect width="142" height="52" rx="16" className="fill-white" />
          <circle cx="27" cy="26" r="14" className="fill-mint" />
          <path d="M21 26h12M27 20v12" className="stroke-white" strokeWidth="3.2" strokeLinecap="round" />
          <text x="50" y="31" fontSize="14" fontWeight="600" className="fill-ink">
            New task
          </text>
        </g>
      </g>

      {/* all set card */}
      <g transform="translate(264 192)">
        <g className="anim-float-slow" style={delay(1.4)}>
          <rect width="136" height="52" rx="16" className="fill-white" />
          <circle cx="27" cy="26" r="14" className="fill-plum" />
          <path d="M20.5 26.5 l5 5 l9 -10" className="stroke-white" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" />
          <text x="50" y="31" fontSize="14" fontWeight="600" className="fill-ink">
            All set!
          </text>
        </g>
      </g>
    </svg>
  );
}