/**
 * The weather of the hero, drawn on a canvas: snow, confetti, gold dust, night
 * stars, shooting stars and fireworks. No React in here.
 */
import type { SeasonId, SeasonMoment } from "@/lib/seasonal";

export interface Weather {
  snow: boolean;
  confetti: boolean;
  /** Falling golden sparkles. */
  dust: boolean;
  shootingStars: boolean;
  /** Average seconds between rockets; 0 for none. */
  fireworks: number;
}

/** Every season is drawn on a starry night sky. */
export const getWeather = (
  season: SeasonId,
  moment: SeasonMoment | null,
): Weather => ({
  snow: season === "navidad",
  confetti: season === "ano-nuevo" && moment !== "nochevieja",
  dust: season === "reyes" || moment === "nochevieja",
  shootingStars: season !== "ano-nuevo",
  fireworks:
    season !== "ano-nuevo"
      ? 0
      : moment === "campanadas"
        ? 0.35
        : moment === "nochevieja"
          ? 2.6
          : 0.9,
});

interface Flake {
  x: number;
  y: number;
  /** Depth, 0 (far) to 1 (near). */
  z: number;
  phase: number;
  color: string;
}

interface Spark {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  color: string;
}

interface Rocket extends Spark {
  burstAt: number;
}

const CONFETTI = ["#e67e66", "#f2b53f", "#8ba888", "#2f6b6c", "#e9c46a"];
const FIREWORK_COLORS = ["#ffd36b", "#ff8e75", "#9fe0b0", "#fff3d4", "#f3a6c8"];

const pick = <T>(list: T[]) => list[Math.floor(Math.random() * list.length)];

const many = (n: number, width: number, height: number): Flake[] =>
  Array.from({ length: n }, () => ({
    x: Math.random() * width,
    y: Math.random() * height,
    z: Math.random(),
    phase: Math.random() * Math.PI * 2,
    color: pick(CONFETTI),
  }));

const sparkle = (ctx: CanvasRenderingContext2D, r: number) => {
  ctx.beginPath();
  ctx.moveTo(0, -r);
  ctx.quadraticCurveTo(0, 0, r, 0);
  ctx.quadraticCurveTo(0, 0, 0, r);
  ctx.quadraticCurveTo(0, 0, -r, 0);
  ctx.quadraticCurveTo(0, 0, 0, -r);
  ctx.fill();
};

export const createScene = (
  weather: Weather,
  width: number,
  height: number,
) => {
  // Fewer particles on small screens, same density.
  const density = Math.min(1, Math.max(0.35, width / 1440));
  const count = (n: number) => Math.round(n * density);

  const snow = weather.snow ? many(count(170), width, height) : [];
  const confetti = weather.confetti ? many(count(70), width, height) : [];
  const dust = weather.dust ? many(count(60), width, height) : [];
  const stars = many(count(130), width, height * 0.7);
  let rockets: Rocket[] = [];
  let sparks: Spark[] = [];
  let nextRocket = 0.2;
  let shooting: { x: number; y: number; t: number } | null = null;
  let nextShooting = 2;
  let time = 0;

  const fall = (p: Flake, speed: number, drift: number, dt: number) => {
    p.y += speed * dt;
    p.x += Math.sin(time * 0.8 + p.phase) * drift * dt;
    if (p.y > height + 10) {
      p.y = -10;
      p.x = Math.random() * width;
    }
  };

  const burst = ({ x, y, color }: Rocket) => {
    const n = 46 + Math.floor(Math.random() * 24);
    const power = 90 + Math.random() * 90;
    for (let i = 0; i < n; i++) {
      const angle = (i / n) * Math.PI * 2;
      const v = power * (i % 3 ? 1 : 0.55) * (0.85 + Math.random() * 0.3);
      sparks.push({
        x,
        y,
        vx: Math.cos(angle) * v,
        vy: Math.sin(angle) * v,
        life: 1,
        color,
      });
    }
  };

  /** Advances `dt` seconds and draws the frame. */
  const draw = (ctx: CanvasRenderingContext2D, dt: number) => {
    time += dt;
    ctx.clearRect(0, 0, width, height);

    ctx.fillStyle = "#fff6e0";
    for (const s of stars) {
      ctx.globalAlpha = 0.25 + 0.6 * Math.abs(Math.sin(time * 0.7 + s.phase));
      ctx.save();
      ctx.translate(s.x, s.y);
      if (s.z > 0.93) sparkle(ctx, 6);
      else ctx.fillRect(0, 0, 0.8 + s.z, 0.8 + s.z);
      ctx.restore();
    }

    if (weather.shootingStars) {
      nextShooting -= dt;
      if (!shooting && nextShooting <= 0) {
        shooting = {
          x: width * (0.1 + Math.random() * 0.5),
          y: height * (0.08 + Math.random() * 0.2),
          t: 0,
        };
      }
      if (shooting) {
        shooting.t += dt;
        const x = shooting.x + shooting.t * 420;
        const y = shooting.y + shooting.t * 150;
        const tail = ctx.createLinearGradient(x - 110, y - 39, x, y);
        tail.addColorStop(0, "transparent");
        tail.addColorStop(1, "#fff6e0");
        ctx.globalAlpha = Math.max(0, 1 - shooting.t);
        ctx.strokeStyle = tail;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(x - 110, y - 39);
        ctx.lineTo(x, y);
        ctx.stroke();
        if (shooting.t >= 1) {
          shooting = null;
          nextShooting = 4 + Math.random() * 6;
        }
      }
    }

    for (const f of snow) {
      fall(f, 14 + f.z * 46, 8 + f.z * 18, dt);
      const r = 0.8 + f.z * f.z * 3.4;
      ctx.globalAlpha = 0.45 + f.z * 0.5;
      ctx.fillStyle = "#ffffff";
      ctx.beginPath();
      ctx.arc(f.x, f.y, r, 0, Math.PI * 2);
      ctx.fill();
    }

    for (const c of confetti) {
      fall(c, 24 + c.z * 40, 30, dt);
      ctx.globalAlpha = 0.55 + c.z * 0.4;
      ctx.fillStyle = c.color;
      ctx.save();
      ctx.translate(c.x, c.y);
      ctx.rotate(time * (c.z - 0.5) * 4 + c.phase);
      ctx.scale(1, Math.cos(time * 3 + c.phase));
      ctx.fillRect(-3 - c.z * 2, -2, 6 + c.z * 4, 4);
      ctx.restore();
    }

    ctx.fillStyle = "#ffd97a";
    for (const d of dust) {
      fall(d, 8 + d.z * 14, 10, dt);
      ctx.globalAlpha = Math.abs(Math.sin(time * 1.6 + d.phase)) * 0.85;
      ctx.save();
      ctx.translate(d.x, d.y);
      sparkle(ctx, 2 + d.z * 5);
      ctx.restore();
    }

    if (weather.fireworks) {
      nextRocket -= dt;
      if (nextRocket <= 0) {
        nextRocket = weather.fireworks * (0.6 + Math.random() * 0.8);
        // Mostly to the sides, so the headline stays readable.
        const side = Math.random() < 0.5 ? 0.05 : 0.7;
        rockets.push({
          x: width * (side + Math.random() * 0.25),
          y: height,
          vx: (Math.random() - 0.5) * 40,
          vy: -height * (0.75 + Math.random() * 0.2),
          life: 1,
          color: pick(FIREWORK_COLORS),
          burstAt: height * (0.14 + Math.random() * 0.36),
        });
      }
    }

    ctx.lineCap = "round";
    rockets = rockets.filter((r) => {
      r.x += r.vx * dt;
      r.y += r.vy * dt;
      ctx.globalAlpha = 0.8;
      ctx.strokeStyle = r.color;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(r.x, r.y);
      ctx.lineTo(r.x - r.vx * 0.05, r.y - r.vy * 0.05);
      ctx.stroke();
      if (r.y > r.burstAt) return true;
      burst(r);
      return false;
    });

    sparks = sparks.filter((p) => {
      p.life -= dt * 0.62;
      if (p.life <= 0) return false;
      p.vx *= 1 - 1.4 * dt;
      p.vy = p.vy * (1 - 1.4 * dt) + 55 * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      ctx.globalAlpha = Math.min(1, p.life * 1.5);
      ctx.strokeStyle = p.color;
      ctx.lineWidth = 2.4 * p.life + 0.4;
      ctx.beginPath();
      ctx.moveTo(p.x, p.y);
      ctx.lineTo(p.x - p.vx * 0.09, p.y - p.vy * 0.09);
      ctx.stroke();
      return true;
    });

    ctx.globalAlpha = 1;
  };

  return { draw };
};
