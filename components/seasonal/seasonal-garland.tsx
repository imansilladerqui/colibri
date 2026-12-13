/**
 * Garland hanging from the header: fairy lights (Navidad), gold baubles (Año
 * Nuevo) or little stars (Reyes). Built from repeated swags so nothing
 * stretches on wide screens.
 */

const SWAGS = Array.from({ length: 18 }, (_, i) => i);
const BULBS = ["#e8604a", "#f2b53f", "#7fae86", "#fbe7b5"];
/** Points on the wire (quadratic 0,2 → 70,30 → 140,2) where things hang. */
const HANGERS = [
  { x: 28, y: 11.0 },
  { x: 70, y: 16 },
  { x: 112, y: 11.0 },
];
const DROPS = [8, 18, 5];

export const SeasonalGarland = () => (
  <div className="season-garland" aria-hidden>
    {SWAGS.map((swag) => (
      <svg key={swag} viewBox="0 0 140 62" width="140" height="62">
        <path className="season-wire" d="M0,2 Q70,30 140,2" />
        {HANGERS.map(({ x, y }, i) => {
          const color = BULBS[(swag * 3 + i) % BULBS.length];
          const delay = `${-((swag * 3 + i) % 7) * 0.45}s`;
          return (
            <g key={x} transform={`translate(${x} ${y})`}>
              <g data-hang="navidad">
                <rect className="season-cap" x="-2.5" width="5" height="5" />
                <circle
                  className="season-glow"
                  cy="11"
                  r="11"
                  fill={color}
                  style={{ animationDelay: delay }}
                />
                <path fill={color} d="M0,4 C5,7 6,13 0,19 C-6,13 -5,7 0,4 Z" />
              </g>
              <g data-hang="ano-nuevo">
                <line className="season-wire" y2={DROPS[i]} />
                <circle
                  cy={DROPS[i] + 6}
                  r="6"
                  fill={i === 1 ? "#e9c46a" : "#c9962f"}
                />
                <circle cx="-2" cy={DROPS[i] + 4} r="1.6" fill="#fff6d6" />
              </g>
              <g data-hang="reyes">
                <line className="season-wire" y2={DROPS[i] + 4} />
                <path
                  className="season-twinkle"
                  style={{ animationDelay: delay }}
                  transform={`translate(0 ${DROPS[i] + 10}) scale(${i === 1 ? 1.35 : 1})`}
                  fill="#f2b53f"
                  d="M0,-8 L2,-2 L8,0 L2,2 L0,8 L-2,2 L-8,0 L-2,-2 Z"
                />
              </g>
            </g>
          );
        })}
      </svg>
    ))}
  </div>
);
