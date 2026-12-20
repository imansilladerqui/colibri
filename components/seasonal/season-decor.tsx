/**
 * Holiday decoration around the colibrí, in the logo's own coordinates
 * (viewBox 0 0 1255 836, head top ≈ 735,262). seasonal.css shows the one of
 * the current season and animates it:
 * - navidad: Santa hat.
 * - ano-nuevo: fireworks: rockets climb, burst, and their sparks fall.
 * - reyes: the star of Bethlehem glides in and shines, its tail glittering.
 */

type Firework = {
  x: number;
  y: number;
  r: number;
  colors: [string, string];
  delay: number;
  dur: number;
};

const FIREWORKS: Firework[] = [
  {
    x: 560,
    y: 40,
    r: 95,
    colors: ["var(--coral)", "var(--mustard)"],
    delay: 0,
    dur: 3.4,
  },
  {
    x: 1180,
    y: 150,
    r: 90,
    colors: ["var(--mustard)", "#fff3d6"],
    delay: 1.1,
    dur: 3.9,
  },
  {
    x: 900,
    y: -30,
    r: 70,
    colors: ["var(--sage)", "var(--coral)"],
    delay: 2.3,
    dur: 3.1,
  },
  {
    x: 1170,
    y: 600,
    r: 85,
    colors: ["var(--mustard)", "var(--sage)"],
    delay: 0.6,
    dur: 4.2,
  },
  {
    x: 560,
    y: 760,
    r: 70,
    colors: ["var(--coral)", "#fff3d6"],
    delay: 1.8,
    dur: 3.6,
  },
];

const RAYS = 16;

/** Same number on the server and in the browser (no float drift in the HTML). */
const r2 = (n: number) => Math.round(n * 100) / 100;

const Rocket = ({ x, y, r, colors, delay, dur }: Firework) => {
  const style = {
    "--delay": `${delay}s`,
    "--dur": `${dur}s`,
  } as React.CSSProperties;
  return (
    <g style={style}>
      {/* The rocket climbs with its trail */}
      <line
        className="season-rocket"
        x1={x}
        y1={y + 20}
        x2={x}
        y2={y + 70}
        stroke={colors[0]}
        strokeWidth={6}
        strokeLinecap="round"
      />
      {/* It bursts into rays… */}
      <g className="season-burst" strokeLinecap="round">
        {Array.from({ length: RAYS }, (_, i) => {
          const a = (i / RAYS) * Math.PI * 2;
          const long = i % 2 === 0;
          const len = long ? r : r * 0.72;
          return (
            <line
              key={i}
              x1={r2(x + Math.cos(a) * len * 0.3)}
              y1={r2(y + Math.sin(a) * len * 0.3)}
              x2={r2(x + Math.cos(a) * len)}
              y2={r2(y + Math.sin(a) * len)}
              stroke={colors[long ? 0 : 1]}
              strokeWidth={long ? 7 : 5}
            />
          );
        })}
        <circle cx={x} cy={y} r={9} fill="#fff6d6" />
      </g>
      {/* …and the sparks keep flying, then fall */}
      <g className="season-sparks">
        {Array.from({ length: RAYS / 2 }, (_, i) => {
          const a = ((i + 0.5) / (RAYS / 2)) * Math.PI * 2;
          return (
            <circle
              key={i}
              cx={r2(x + Math.cos(a) * r * 1.15)}
              cy={r2(y + Math.sin(a) * r * 1.15)}
              r={5}
              fill={colors[i % 2]}
            />
          );
        })}
      </g>
    </g>
  );
};

/* Glitter along the star's tail, each one twinkling at its own beat */
const GLITTER = [
  { x: 990, y: 120, d: 0 },
  { x: 940, y: 142, d: 0.5 },
  { x: 890, y: 164, d: 1.1 },
  { x: 840, y: 190, d: 0.3 },
  { x: 960, y: 104, d: 1.4 },
  { x: 900, y: 126, d: 0.2 },
];

export const SeasonDecor = () => (
  <>
    <g className="season-decor" data-decor="navidad">
      <path
        fill="#c8452f"
        d="M684,272 C684,205 722,160 768,166 C732,168 700,150 662,196 C650,210 640,224 632,232 C640,190 678,118 734,122 C790,128 796,205 788,258 Z"
      />
      <path
        fill="#a93622"
        d="M760,150 C788,176 794,214 788,258 L756,262 C766,220 764,182 744,160 Z"
      />
      <path
        fill="none"
        stroke="#fffaf0"
        strokeWidth="30"
        strokeLinecap="round"
        d="M690,276 Q734,250 786,262"
      />
      <circle cx="636" cy="236" r="23" fill="#fffaf0" />
    </g>

    <g className="season-decor" data-decor="ano-nuevo">
      {FIREWORKS.map((f) => (
        <Rocket key={`${f.x}-${f.y}`} {...f} />
      ))}
    </g>

    <g className="season-decor" data-decor="reyes">
      <defs>
        <linearGradient id="season-tail" x1="1" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor="#f2b53f" stopOpacity="0.9" />
          <stop offset="1" stopColor="#f2b53f" stopOpacity="0" />
        </linearGradient>
        <radialGradient id="season-glow">
          <stop offset="0" stopColor="#fff3c4" stopOpacity="0.9" />
          <stop offset="1" stopColor="#f2b53f" stopOpacity="0" />
        </radialGradient>
      </defs>
      {/* Drawn around (1052,88), then placed above the bird's wings */}
      <g transform="translate(-412 -48)">
        <g className="season-comet">
          <g className="season-tail">
            <path d="M1046,92 L790,200 L812,226 Z" fill="url(#season-tail)" />
            <path d="M1050,86 L850,138 L856,152 Z" fill="url(#season-tail)" />
          </g>
          {GLITTER.map((g) => (
            <circle
              key={`${g.x}-${g.y}`}
              className="season-glitter"
              style={{ animationDelay: `${g.d}s` }}
              cx={g.x}
              cy={g.y}
              r={5}
              fill="#ffe08a"
            />
          ))}
          <circle
            className="season-halo-pulse"
            cx="1052"
            cy="88"
            r="70"
            fill="url(#season-glow)"
          />
          <g className="season-star">
            <path
              fill="#f2b53f"
              d="M1052,18 L1066,74 L1122,88 L1066,102 L1052,160 L1038,102 L982,88 L1038,74 Z"
            />
            <path
              className="season-star-rays"
              fill="#ffd36b"
              d="M1052,44 L1060,80 L1096,88 L1060,96 L1052,132 L1044,96 L1008,88 L1044,80 Z"
              transform="rotate(45 1052 88)"
            />
            <circle cx="1052" cy="88" r="13" fill="#fff6d6" />
          </g>
        </g>
      </g>
    </g>
  </>
);
