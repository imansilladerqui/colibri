/**
 * The horizon at the foot of the hero, one per season, ending in the page's
 * cream so it flows into the next section:
 * - navidad: snowy hills, pines and a village with its windows lit.
 * - ano-nuevo: the Barcelona skyline.
 * - reyes: dunes, palms, the portal de Belén and the Three Kings on camels.
 * Colours come from `--land-*` (seasonal.css), so day and night share the art.
 */

const Scene = ({ id, children }: { id: string; children: React.ReactNode }) => (
  <svg
    className="season-land"
    data-land={id}
    viewBox="0 0 1440 240"
    preserveAspectRatio="xMidYMax slice"
    xmlns="http://www.w3.org/2000/svg"
  >
    {children}
  </svg>
);

const Pine = ({ x, y, s }: { x: number; y: number; s: number }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    <rect x="-3" y="-8" width="6" height="12" fill="var(--land-near)" />
    <path
      fill="var(--land-near)"
      d="M0,-92 L16,-64 L8,-65 L24,-38 L13,-40 L30,-8 L-30,-8 L-13,-40 L-24,-38 L-8,-65 L-16,-64 Z"
    />
    <path
      fill="var(--land-snow)"
      opacity="0.85"
      d="M0,-92 L16,-64 L6,-68 L0,-62 L-7,-69 L-16,-64 Z"
    />
  </g>
);

interface HouseProps {
  x: number;
  y: number;
  w: number;
  h: number;
}

const House = ({ x, y, w, h }: HouseProps) => (
  <g transform={`translate(${x} ${y})`}>
    <rect y={-h} width={w} height={h + 30} fill="var(--land-mid)" />
    <rect
      x={w * 0.68}
      y={-h - w * 0.4}
      width={w * 0.13}
      height={w * 0.3}
      fill="var(--land-mid)"
    />
    <path
      fill="var(--land-snow)"
      d={`M-6,${-h + 2} L${w / 2},${-h - w * 0.42} L${w + 6},${-h + 2} Z`}
    />
    <rect
      className="season-window"
      x={w * 0.18}
      y={-h * 0.7}
      width={w * 0.2}
      height={w * 0.2}
      rx="1"
    />
    <rect
      className="season-window"
      x={w * 0.6}
      y={-h * 0.7}
      width={w * 0.2}
      height={w * 0.2}
      rx="1"
    />
  </g>
);

const Village = () => (
  <Scene id="navidad">
    <path
      fill="var(--land-far)"
      d="M0,150 C160,88 300,128 430,142 C590,160 700,120 860,138 C1020,156 1180,72 1440,126 L1440,240 L0,240 Z"
    />
    <House x={208} y={160} w={46} h={36} />
    <House x={268} y={170} w={58} h={44} />
    <House x={1096} y={166} w={52} h={38} />
    <House x={1232} y={160} w={44} h={34} />
    {/* Church tower with its star */}
    <g transform="translate(1183 192) scale(0.72) translate(-1183 -192)">
      <rect x="1166" y="92" width="34" height="100" fill="var(--land-mid)" />
      <path fill="var(--land-snow)" d="M1160,94 L1183,56 L1206,94 Z" />
      <path
        className="season-window"
        d="M1176,126 v-12 a7,7 0 0 1 14,0 v12 Z"
      />
      <path
        className="season-window"
        d="M1183,36 l3,9 l9,3 l-9,3 l-3,9 l-3,-9 l-9,-3 l9,-3 Z"
      />
    </g>
    <path
      fill="var(--land-snow)"
      opacity="0.7"
      d="M0,184 C180,150 320,196 520,188 C720,180 820,160 1010,180 C1200,200 1300,150 1440,170 L1440,240 L0,240 Z"
    />
    <Pine x={70} y={200} s={1.25} />
    <Pine x={132} y={198} s={0.9} />
    <Pine x={362} y={194} s={0.75} />
    <Pine x={398} y={198} s={0.5} />
    <Pine x={1040} y={192} s={0.6} />
    <Pine x={1322} y={188} s={1.1} />
    <Pine x={1384} y={200} s={1.3} />
    <g className="season-narrow">
      <Pine x={432} y={216} s={0.9} />
      <House x={462} y={212} w={40} h={30} />
      <House x={936} y={212} w={44} h={32} />
      <Pine x={1006} y={216} s={1} />
    </g>
    <path
      fill="var(--land-front)"
      d="M0,204 C160,180 300,208 480,212 C660,216 760,198 960,208 C1140,218 1300,184 1440,198 L1440,240 L0,240 Z"
    />
  </Scene>
);

/** Lowered so the spires survive the crop on wide screens. */
const SAGRADA = "translate(330 200) scale(0.74) translate(-330 -200)";

const WINDOWS = Array.from({ length: 46 }, (_, i) => ({
  x: (i % 2 ? 130 : 1010) + ((i * 67) % 330),
  y: 170 + ((i * 29) % 36),
}));

const Skyline = () => (
  <Scene id="ano-nuevo">
    {/* Collserola with the Tibidabo, and Montjuïc */}
    <path
      fill="var(--land-far)"
      d="M0,142 C110,96 190,86 260,118 C360,160 460,140 620,152 C820,166 960,120 1110,108 C1240,96 1330,140 1440,128 L1440,240 L0,240 Z"
    />
    <path
      transform="translate(227 102) scale(0.6) translate(-227 -102)"
      fill="var(--land-far)"
      d="M214,102 v-26 h6 v-12 l5,-10 l5,10 v12 h6 v26 Z"
    />
    <g fill="var(--land-mid)">
      {/* Eixample blocks */}
      <path d="M0,240 V176 H46 V156 H78 V184 H120 V166 H172 V148 H196 V180 H250 V170 H300 V190 H352 V176 H404 V196 H470 V186 H520 V204 H920 V188 H972 V200 H1000 V172 H1052 V190 H1096 V150 H1120 V182 H1170 V162 H1222 V188 H1268 V142 H1290 V188 H1336 V170 H1392 V184 H1440 V240 Z" />
      {/* Torre Glòries */}
      <path d="M1356,200 V112 C1356,82 1366,66 1377,66 C1388,66 1398,82 1398,112 V200 Z" />
      {/* Sagrada Família */}
      <g transform={SAGRADA}>
        <path d="M280,200 L284,112 Q290,70 296,112 L299,200 Z M305,200 L309,84 Q316,36 323,84 L327,200 Z M333,200 L337,70 Q345,18 353,70 L357,200 Z M363,200 L367,94 Q373,50 379,94 L383,200 Z" />
        <path d="M270,200 L286,150 H376 L394,200 Z" />
      </g>
      {/* Hotel Arts and Torre Mapfre */}
      <path d="M1062,200 V100 H1086 V200 Z M1122,200 V108 H1144 V98 H1146 V200 Z" />
    </g>
    <g className="season-window">
      <g transform={SAGRADA}>
        <circle cx="296" cy="100" r="2.4" />
        <circle cx="316" cy="64" r="3" />
        <circle cx="345" cy="46" r="3.4" />
        <circle cx="373" cy="78" r="2.6" />
      </g>
      <circle cx="1377" cy="62" r="2.4" />
      {WINDOWS.map(({ x, y }) => (
        <rect key={`${x}-${y}`} x={x} y={y} width="4" height="6" />
      ))}
    </g>
    <g className="season-narrow" fill="var(--land-mid)">
      <path d="M440,220 L443,160 Q448,128 453,160 L455,220 Z M459,220 L462,140 Q468,102 474,140 L476,220 Z M480,220 L483,150 Q489,116 495,150 L497,220 Z" />
      <path d="M950,220 V150 C950,126 959,112 969,112 C979,112 988,126 988,150 V220 Z" />
    </g>
    <path
      fill="var(--land-front)"
      d="M0,214 C240,202 480,220 720,218 C960,216 1200,204 1440,212 L1440,240 L0,240 Z"
    />
  </Scene>
);

/** One camel and its king, facing right in a 100 × 80 box. */
const King = ({
  x,
  robe,
  delay,
}: {
  x: number;
  robe: string;
  delay: string;
}) => (
  <g transform={`translate(${x} 0)`}>
    <g className="season-camel" style={{ animationDelay: delay }}>
      <g
        fill="none"
        stroke="var(--land-near)"
        strokeWidth="3.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M22,45 L20,61 L17,76 M31,46 L34,61 L33,76 M62,45 L60,61 L57,76 M70,44 L74,60 L77,76" />
        <path strokeWidth="2" d="M15,37 Q9,42 9,52" />
      </g>
      <path
        fill="var(--land-near)"
        d="M14,44 C12,37 18,31 26,30 C30,21 42,15 50,23 C54,27 60,29 66,31 C70,32 72,29 74,25 L78,15 C79,12 82,10 86,10 L92,11 C95,12 95,15 92,16 L86,17 C84,18 83,20 82,23 L78,37 C77,43 72,47 66,47 L24,47 C18,47 15,46 14,44 Z M83,11 L82,6 L86,9 Z"
      />
      <path fill={robe} d="M27,30 C32,23 47,21 56,29 L54,41 L30,41 Z" />
      <path
        fill={robe}
        d="M34,28 L49,28 L45,8 L38,8 C30,10 24,18 19,28 C27,24 32,24 36,25 Z"
      />
      <rect x="51" y="11" width="6" height="6" rx="1" fill="#f2b53f" />
      <path
        d="M44,14 L53,16"
        stroke={robe}
        strokeWidth="3"
        strokeLinecap="round"
      />
      <circle cx="41" cy="4" r="4" fill="var(--land-near)" />
      <path
        fill="#f2b53f"
        d="M36.5,1 L36,-6 L39,-2.5 L41,-8 L43,-2.5 L46,-6 L45.5,1 Z"
      />
    </g>
  </g>
);

const Palm = ({ x, y, s }: { x: number; y: number; s: number }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`} fill="var(--land-near)">
    <path d="M-4,8 C0,-30 4,-55 14,-80 L20,-78 C12,-52 8,-28 6,8 Z" />
    <path d="M17,-80 C2,-98 -20,-94 -32,-74 C-14,-84 0,-82 17,-78 C6,-74 -6,-64 -8,-48 C2,-66 10,-72 19,-76 C30,-70 36,-60 36,-46 C44,-64 36,-76 22,-80 C38,-84 52,-78 60,-66 C56,-90 34,-96 19,-82 C22,-96 14,-106 2,-110 C12,-100 15,-92 17,-80 Z" />
  </g>
);

const Desert = () => (
  <Scene id="reyes">
    <path
      fill="var(--land-far)"
      d="M0,156 C140,108 260,120 400,150 C560,184 680,112 850,120 C1030,128 1100,178 1250,150 C1330,136 1390,128 1440,132 L1440,240 L0,240 Z"
    />
    <Palm x={110} y={198} s={1} />
    <Palm x={164} y={190} s={0.8} />
    <Palm x={1370} y={186} s={0.85} />
    {/* Portal de Belén, lit from inside */}
    <g>
      <circle className="season-portal" cx="1212" cy="170" r="52" />
      <path
        fill="var(--land-near)"
        d="M1156,190 L1160,148 L1212,116 L1264,148 L1268,190 H1250 V156 L1212,134 L1174,156 V190 Z"
      />
      <path
        fill="var(--land-near)"
        d="M1198,190 q2,-22 12,-24 q10,2 10,24 Z M1224,190 q0,-12 8,-12 q9,0 9,12 Z"
      />
    </g>
    <path
      fill="var(--land-mid)"
      d="M0,196 C180,160 340,188 520,194 C720,200 840,168 1040,180 C1220,192 1340,170 1440,178 L1440,240 L0,240 Z"
    />
    <g className="season-narrow">
      <Palm x={438} y={204} s={0.7} />
      <Palm x={990} y={200} s={0.85} />
    </g>
    {/* The caravan crosses the desert towards the star */}
    <g transform="translate(0 122)">
      <g className="season-caravan">
        <King x={0} robe="#8d67c4" delay="-1.4s" />
        <King x={106} robe="#d99a2b" delay="-0.7s" />
        <King x={212} robe="#d65a43" delay="0s" />
      </g>
    </g>
    <path
      fill="var(--land-front)"
      d="M0,210 C220,190 420,214 640,204 C860,194 1080,218 1440,200 L1440,240 L0,240 Z"
    />
  </Scene>
);

export const SeasonalLandscape = () => (
  <>
    <Village />
    <Skyline />
    <Desert />
  </>
);
