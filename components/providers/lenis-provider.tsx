"use client";

import { useEffect } from "react";
import Lenis from "lenis";

const HEADER_OFFSET = 72;

export const LenisProvider = ({ children }: { children: React.ReactNode }) => {
  useEffect(() => {
    // Arriving from another page with a section hash (e.g. /diagnostico → /#servicios):
    // same position as the in-page nav (see scrollToSection).
    const target = window.location.hash
      ? document.getElementById(window.location.hash.slice(1))
      : null;
    const targetTop = target
      ? target.getBoundingClientRect().top + window.scrollY - HEADER_OFFSET
      : null;

    const prefersReduced = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    if (prefersReduced) {
      if (targetTop !== null) window.scrollTo({ top: targetTop });
      return;
    }

    const lenis = new Lenis({
      duration: 1.2,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      smoothWheel: true,
    });

    let rafId: number;
    const raf = (time: number) => {
      lenis.raf(time);
      rafId = requestAnimationFrame(raf);
    };
    rafId = requestAnimationFrame(raf);

    if (targetTop !== null) lenis.scrollTo(targetTop, { immediate: true });

    return () => {
      cancelAnimationFrame(rafId);
      lenis.destroy();
    };
  }, []);

  return <>{children}</>;
};
