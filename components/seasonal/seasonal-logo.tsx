import { Logo } from "@/components/ui/logo";
import { SeasonGate } from "@/components/seasonal/season-gate";
import { cn } from "@/lib/utils";

interface SeasonalLogoProps {
  className?: string;
}

/**
 * The colibrí dressed for the date: Santa hat, party hat or a king's crown,
 * drawn in the logo's own coordinates (head top ≈ 735,262). CSS picks one.
 */
export const SeasonalLogo = ({ className }: SeasonalLogoProps) => (
  <span className="relative flex">
    <Logo className={cn("relative block", className)} />
    <SeasonGate>
      <svg
        viewBox="0 0 1255 836"
        className="pointer-events-none absolute inset-0 h-full w-full overflow-visible"
        aria-hidden
      >
        <g className="season-hat" data-hat="navidad">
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
        <g className="season-hat" data-hat="ano-nuevo">
          <path
            fill="#1a4d4e"
            d="M692,270 L702,112 L778,258 Q736,246 692,270 Z"
          />
          <path
            fill="#eea636"
            d="M696,208 L743,190 L757,217 L694,240 Z M699,160 L716,139 L727,161 L698,176 Z"
          />
          <circle cx="702" cy="110" r="17" fill="#e67e66" />
          <path
            fill="none"
            stroke="#eea636"
            strokeWidth="14"
            strokeLinecap="round"
            d="M692,272 Q734,246 780,260"
          />
        </g>
        <g className="season-hat" data-hat="reyes">
          <path
            fill="#f2b53f"
            stroke="#b47a14"
            strokeWidth="5"
            strokeLinejoin="round"
            d="M686,268 L672,168 L712,212 L731,142 L752,208 L796,164 L786,254 Q738,236 686,268 Z"
          />
          <circle cx="672" cy="162" r="11" fill="#f2b53f" />
          <circle cx="731" cy="134" r="12" fill="#f2b53f" />
          <circle cx="796" cy="158" r="11" fill="#f2b53f" />
          <circle cx="734" cy="230" r="13" fill="#c8452f" />
          <circle cx="703" cy="240" r="8" fill="#6b4c9a" />
          <circle cx="766" cy="229" r="8" fill="#6b4c9a" />
        </g>
      </svg>
    </SeasonGate>
  </span>
);
