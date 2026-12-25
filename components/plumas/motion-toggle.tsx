import { Pause, Play } from "lucide-react";
import { CHAPTERS } from "@/lib/constants";
import { iconCircle } from "@/components/ui/contact-icons";
import { cn } from "@/lib/utils";

interface MotionToggleProps {
  stopped: boolean;
  onToggle: () => void;
}

/** Stops and resumes everything on the home that moves by itself. */
export const MotionToggle = ({ stopped, onToggle }: MotionToggleProps) => {
  const label = stopped ? CHAPTERS.motion.resume : CHAPTERS.motion.stop;
  const Icon = stopped ? Play : Pause;
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      className={cn(iconCircle, "h-8 w-8")}
      onClick={onToggle}
    >
      <Icon className="h-3.5 w-3.5" aria-hidden />
    </button>
  );
};
