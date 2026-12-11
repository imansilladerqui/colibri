"use client";

import { CalendarClock } from "lucide-react";
import { trackCtaClick } from "@/lib/analytics/gtm";
import { BOOKING_URL, DIAGNOSTICO } from "@/lib/constants";
import { Button } from "@/components/ui/button";

export const BookingCta = () => {
  const copy = DIAGNOSTICO.cta;
  const contactHref = "/#contacto";
  const external = BOOKING_URL.startsWith("http");

  return (
    <section className="bg-foreground text-background relative overflow-hidden rounded-3xl p-8 md:p-12">
      <div
        className="mesh-blob bg-accent/40 -top-20 -right-20 h-64 w-64"
        aria-hidden
      />
      <div className="relative max-w-2xl">
        <p className="mb-3 text-xs font-semibold tracking-[0.2em] text-[var(--mustard)] uppercase">
          {copy.eyebrow}
        </p>
        <h2 className="font-display text-3xl font-semibold tracking-tight md:text-4xl">
          {copy.title}
        </h2>
        <p className="text-background/80 mt-4 text-base md:text-lg">
          {copy.text}
        </p>
        <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center">
          <Button asChild size="lg">
            <a
              href={BOOKING_URL}
              {...(external
                ? { target: "_blank", rel: "noopener noreferrer" }
                : {})}
              onClick={() =>
                trackCtaClick({
                  ctaName: copy.button,
                  location: "diagnostico_results",
                  destination: BOOKING_URL,
                })
              }
            >
              <CalendarClock className="h-4 w-4" aria-hidden />
              {copy.button}
            </a>
          </Button>
          <a
            href={contactHref}
            className="text-background/80 hover:text-background text-sm underline underline-offset-4"
            onClick={() =>
              trackCtaClick({
                ctaName: copy.secondary,
                location: "diagnostico_results",
                destination: contactHref,
              })
            }
          >
            {copy.secondary}
          </a>
        </div>
      </div>
    </section>
  );
};
