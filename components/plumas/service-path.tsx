"use client";

import { SERVICIOS } from "@/lib/constants";
import { HUMMINGBIRD_PATHS } from "@/components/ui/hummingbird-paths";
import { useCycle } from "@/components/plumas/use-cycle";
import { pad } from "@/lib/utils";

/** Time each step stays on show. */
const STEP_MS = 3800;

interface ServicePathProps {
  value: number;
  onChange: (value: number) => void;
  running: boolean;
}

/**
 * Servicios: the six services as one route, from the idea to growing the
 * product. A line draws itself up to the current step and a small colibrí
 * flies from step to step.
 */
export const ServicePath = ({ value, onChange, running }: ServicePathProps) => {
  const items = SERVICIOS.items;
  const { playing, hold } = useCycle({
    count: items.length,
    value,
    onChange,
    running,
    ms: STEP_MS,
  });
  const item = items[value];

  return (
    <div
      className="plumas-path"
      data-playing={playing}
      style={
        {
          "--p": value / (items.length - 1),
          "--steps": items.length,
        } as React.CSSProperties
      }
      {...hold}
    >
      <div className="plumas-path-track">
        <span className="plumas-path-line" aria-hidden />
        <span className="plumas-path-bird" aria-hidden>
          <svg
            viewBox="0 0 1255 836"
            dangerouslySetInnerHTML={{ __html: HUMMINGBIRD_PATHS }}
          />
        </span>
        <ol>
          {items.map((it, i) => (
            <li key={it.id}>
              <button
                type="button"
                aria-pressed={i === value}
                data-state={i < value ? "done" : i === value ? "on" : "next"}
                onClick={() => onChange(i)}
                onPointerEnter={() => onChange(i)}
                onFocus={() => onChange(i)}
              >
                <i aria-hidden />
                <span className="plumas-path-label">{it.step}</span>
                <span className="sr-only">
                  : {it.title}. {it.description}
                </span>
              </button>
            </li>
          ))}
        </ol>
      </div>

      <div className="plumas-path-card" aria-hidden>
        <p key={`n${value}`} className="plumas-path-num">
          {pad(value + 1)}
        </p>
        <div key={`c${value}`} className="plumas-path-body">
          <p className="plumas-path-title">{item.title}</p>
          <p className="plumas-path-text">{item.description}</p>
        </div>
      </div>
    </div>
  );
};
