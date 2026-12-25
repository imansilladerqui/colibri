"use client";

import { Mail } from "lucide-react";
import { SITE } from "@/lib/constants";
import { trackOutboundClick, type GtmLocation } from "@/lib/analytics/gtm";
import { InstagramIcon } from "@/components/ui/instagram-icon";
import { cn } from "@/lib/utils";

/** Round outlined icon button, shared by the links and the motion toggle. */
export const iconCircle =
  "border-border text-muted hover:border-coral hover:text-foreground focus-visible:border-coral inline-flex items-center justify-center rounded-full border transition-colors";

/** Email and Instagram as two round icon links, tracked as outbound clicks. */
export const ContactIcons = ({
  location,
  small = false,
  className,
}: {
  location: GtmLocation;
  /** Smaller circles, for the thin footer. */
  small?: boolean;
  className?: string;
}) => {
  const link = cn(iconCircle, small ? "h-8 w-8" : "h-10 w-10");
  const icon = small ? "h-4 w-4" : "h-[18px] w-[18px]";
  return (
    <div
      className={cn("flex items-center", small ? "gap-2" : "gap-3", className)}
    >
      <a
        href={`mailto:${SITE.email}`}
        aria-label={`Escribir a ${SITE.email}`}
        title={SITE.email}
        className={link}
        onClick={() =>
          trackOutboundClick({
            linkUrl: `mailto:${SITE.email}`,
            linkText: SITE.email,
            location,
          })
        }
      >
        <Mail className={icon} aria-hidden />
      </a>
      <a
        href={SITE.instagram.url}
        target="_blank"
        rel="noopener noreferrer"
        aria-label={`Instagram de ${SITE.name} (${SITE.instagram.handle})`}
        title={SITE.instagram.handle}
        className={link}
        onClick={() =>
          trackOutboundClick({
            linkUrl: SITE.instagram.url,
            linkText: SITE.instagram.handle,
            location,
          })
        }
      >
        <InstagramIcon className={icon} />
      </a>
    </div>
  );
};
