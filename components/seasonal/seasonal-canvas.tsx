"use client";

import { useEffect, useRef } from "react";
import { createScene, getWeather } from "@/components/seasonal/particles";
import { useSeason } from "@/components/seasonal/season-clock";
import { useSeasonMotion } from "@/components/seasonal/season-motion";

export const SeasonalCanvas = () => {
  const ref = useRef<HTMLCanvasElement>(null);
  const season = useSeason((s) => s.season, null);
  const moment = useSeason((s) => s.moment, null);
  const moving = useSeasonMotion();

  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx || !season) return;

    const weather = getWeather(season, moment);
    let scene = createScene(weather, 0, 0);
    let frame = 0;
    let last = 0;
    let visible = true;

    const loop = (now: number) => {
      // Capped so a backgrounded tab does not jump on return.
      scene.draw(ctx, Math.min(0.05, (now - last) / 1000));
      last = now;
      frame = requestAnimationFrame(loop);
    };
    const play = () => {
      cancelAnimationFrame(frame);
      if (!moving || !visible) return;
      last = performance.now();
      frame = requestAnimationFrame(loop);
    };

    const resize = new ResizeObserver(() => {
      const { clientWidth: w, clientHeight: h } = canvas;
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      canvas.width = w * dpr;
      canvas.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      scene = createScene(weather, w, h);
      scene.draw(ctx, 0); // still frame when motion is off
    });
    resize.observe(canvas);
    const onScreen = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      play();
    });
    onScreen.observe(canvas);
    play();

    return () => {
      cancelAnimationFrame(frame);
      resize.disconnect();
      onScreen.disconnect();
    };
  }, [season, moment, moving]);

  return <canvas ref={ref} className="season-canvas" />;
};
