import { FEATHERS, rnd } from "@/components/plumas/feathers";

/** One decimal, written the same on the server and in the browser. */
const px = (n: number) => `${n.toFixed(1)}px`;

/**
 * The colibrí of /diagnostico. Its feathers fly in and breathe while you type
 * the address, spread out and pulse one by one while the site is analysed,
 * then settle back together on the results. All CSS: no script needed.
 */
export const DiagBird = ({
  state,
}: {
  state: "idle" | "analyzing" | "done";
}) => (
  <svg
    className="diag-bird"
    data-state={state}
    viewBox="0 0 1255 836"
    aria-hidden
  >
    {FEATHERS.map((f, k) => (
      <path
        key={k}
        d={f.d}
        fill={f.fill}
        style={
          {
            "--k": k,
            // Where the feather comes from on load
            "--fx": px((rnd(k, 11) - 0.5) * 700),
            "--fy": px((rnd(k, 12) - 0.5) * 500),
            // Where it drifts while the site is analysed
            "--sx": px((rnd(k, 21) - 0.5) * 140),
            "--sy": px((rnd(k, 22) - 0.5) * 110),
            "--sr": `${((rnd(k, 23) - 0.5) * 18).toFixed(1)}deg`,
          } as React.CSSProperties
        }
      />
    ))}
  </svg>
);
