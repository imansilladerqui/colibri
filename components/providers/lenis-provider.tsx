"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import Lenis from "lenis";

const HEADER_OFFSET = 72;

let instance: Lenis | null = null;

/**
 * The home page's smooth scroll, if any. Only the home (the Plumas stage) has
 * one: every other page, like /diagnostico, keeps the browser's own scroll.
 * None with reduced motion either.
 */
export const getLenis = () => instance;

export const LenisProvider = ({ children }: { children: React.ReactNode }) => {
  const isHome = usePathname() === "/";

  useEffect(() => {
    if (!isHome) return;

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

    instance = lenis;
    if (targetTop !== null) lenis.scrollTo(targetTop, { immediate: true });

    return () => {
      cancelAnimationFrame(rafId);
      lenis.destroy();
      instance = null;
    };
  }, [isHome]);

  return <>{children}</>;
};
