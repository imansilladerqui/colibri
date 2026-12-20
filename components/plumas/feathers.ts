import { HUMMINGBIRD_PATHS } from "@/components/ui/hummingbird-paths";

/**
 * The logo split into its colour layers: each `<path>` of the hummingbird is
 * one "feather" that the scroll moves on its own.
 */
export interface Feather {
  d: string;
  fill: string;
}

export const FEATHERS: readonly Feather[] = (
  HUMMINGBIRD_PATHS.match(/<path[\s\S]*?\/>/g) ?? []
).map((markup) => ({
  d: /\sd="([^"]+)"/.exec(markup)?.[1] ?? "",
  fill: /fill="([^"]+)"/.exec(markup)?.[1] ?? "currentColor",
}));

/** The cream outline: it keeps its colour in every season. */
export const isOutline = (fill: string) => fill === "rgb(250,233,201)";

/**
 * Coloured feathers, the most detailed first: list items are paired with them
 * so hovering a sector or a service lights its feather up.
 */
export const VIVID: readonly number[] = FEATHERS.map((f, i) => i)
  .filter((i) => !isOutline(FEATHERS[i].fill))
  .sort((a, b) => FEATHERS[b].d.length - FEATHERS[a].d.length);

export const featherFor = (item: number, offset = 0) =>
  VIVID[(item + offset) % VIVID.length];

/** Stable pseudo-random number in [0, 1) for feather `k` and seed `s`. */
export const rnd = (k: number, s: number) => {
  const x = Math.sin(k * 127.1 + s * 311.7) * 43758.5453;
  return x - Math.floor(x);
};

export const CHAPTERS = 5;

/** Centre of the logo in its own coordinates (viewBox 0 0 1255 836). */
export const LOGO_CENTER = { x: 627, y: 418 };

export interface GroupPose {
  x: number;
  y: number;
  s: number;
  r: number;
  k: number;
}

export interface FeatherPose {
  x: number;
  y: number;
  r: number;
  s: number;
}

/** Where the whole bird sits in each chapter (logo units). */
export const groupPose = (chapter: number, mobile: boolean): GroupPose => {
  const poses: GroupPose[] = [
    {
      x: mobile ? 0 : 400,
      y: mobile ? 0 : 10,
      s: mobile ? 0.95 : 0.95,
      r: 0,
      k: 0,
    },
    // Phones: Estudio has the most text, so the burst rises and shrinks.
    {
      x: mobile ? 0 : 160,
      y: mobile ? -90 : -30,
      s: mobile ? 0.75 : 1,
      r: 0,
      k: 0,
    },
    {
      x: mobile ? 0 : 330,
      y: mobile ? 0 : 0,
      s: mobile ? 0.8 : 0.72,
      r: 0,
      k: 0,
    },
    {
      // Desktop: far enough left to clear the text even on 4:3 screens.
      x: mobile ? 0 : -400,
      y: mobile ? 30 : 40,
      s: mobile ? 0.7 : 0.62,
      r: -28,
      k: 26,
    },
    {
      // On a phone the contact form is tall: a smaller bird, higher up.
      x: mobile ? 0 : 470,
      y: mobile ? -110 : 20,
      s: mobile ? 0.8 : 0.68,
      r: -6,
      k: 0,
    },
  ];
  return poses[chapter];
};

/**
 * Where feather `k` (of `n`) sits in each chapter, relative to its place in
 * the logo: 0 and 4 assembled, 1 a burst around the text, 2 the colours
 * offset like a risograph print, 3 an exploded view in layers.
 */
export const featherPose = (
  chapter: number,
  k: number,
  n: number,
  mobile = false,
): FeatherPose => {
  if (chapter === 1 && mobile) {
    // Phones: a tighter burst that stays in the bird's band above the text.
    const a = rnd(k, 1) * Math.PI * 2;
    return {
      x: Math.cos(a) * (120 + rnd(k, 2) * 220),
      y: Math.sin(a) * (70 + rnd(k, 4) * 110),
      r: (rnd(k, 5) - 0.5) * 160,
      s: 0.9 + rnd(k, 6) * 0.5,
    };
  }
  if (chapter === 1) {
    const a = rnd(k, 1) * 3.6 - 1.8;
    return {
      x: Math.cos(a) * (180 + rnd(k, 2) * 260) + 260,
      y: Math.sin(a) * (160 + rnd(k, 4) * 200) - 40,
      r: (rnd(k, 5) - 0.5) * 160,
      s: 1.1 + rnd(k, 6) * 1.1,
    };
  }
  if (chapter === 2)
    return { x: (k - n / 2) * 42, y: (k - n / 2) * -18, r: 0, s: 1 };
  if (chapter === 3) return { x: 0, y: -(k - n / 2) * 26, r: 0, s: 1 };
  return { x: 0, y: 0, r: 0, s: 1 };
};
