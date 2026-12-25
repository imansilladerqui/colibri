"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { Observer } from "gsap/Observer";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import {
  CHAPTERS as CHAPTER_COPY,
  CONTACTO,
  ESTUDIO,
  HERO,
  PROYECTOS,
  SERVICIOS,
} from "@/lib/constants";
import { trackCtaClick } from "@/lib/analytics/gtm";
import { scrollToSection, setSectionNavigator } from "@/lib/scroll";
import { cn, pad } from "@/lib/utils";
import { useSeasonMotion } from "@/components/seasonal/season-motion";
import { SeasonDecor } from "@/components/seasonal/season-decor";
import { SectorReel } from "@/components/plumas/sector-reel";
import { ServicePath } from "@/components/plumas/service-path";
import { ContactSentence } from "@/components/plumas/contact-sentence";
import { ExperienceStrip } from "@/components/plumas/experience-strip";
import { ContactIcons } from "@/components/ui/contact-icons";
import { MotionToggle } from "@/components/plumas/motion-toggle";
import {
  canScroll,
  createGestureFilter,
  isControlKey,
} from "@/components/plumas/gestures";
import {
  CHAPTERS,
  FEATHERS,
  LOGO_CENTER,
  featherFor,
  featherPose,
  groupPose,
  rnd,
  type FeatherPose,
  type GroupPose,
} from "@/components/plumas/feathers";

gsap.registerPlugin(ScrollTrigger, Observer);

/** Scroll length of one chapter, in viewport heights. */
const CHAPTER_VH = 120;
/** Time a chapter change takes, and how long the chapter then stays put. */
const MOVE_S = 1.2;
const HOLD_S = 0.8;
const LAST = CHAPTERS - 1;

const isTyping = (el: EventTarget | null) =>
  el instanceof HTMLElement &&
  (el.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName));

interface ChapterProps {
  index: number;
  register: (index: number, el: HTMLElement | null) => void;
  onReveal: (index: number) => void;
  children: React.ReactNode;
}

/** One chapter's text, faded in and out by the scroll. */
const Chapter = ({ index, register, onReveal, children }: ChapterProps) => (
  <section
    ref={(el) => register(index, el)}
    onFocusCapture={() => onReveal(index)}
    className={cn("plumas-ov", `plumas-ov-${index}`)}
    aria-labelledby={`plumas-h-${index}`}
  >
    {children}
  </section>
);

/**
 * The home page: the logo comes apart into its colour layers and recomposes
 * itself in each chapter. Every scroll gesture moves one chapter, which then
 * stays put for a moment so it can be read.
 */
export const Plumas = () => {
  const trackRef = useRef<HTMLDivElement>(null);
  const allRef = useRef<SVGGElement>(null);
  const decorRef = useRef<SVGGElement>(null);
  const featherRefs = useRef<(SVGGElement | null)[]>([]);
  const overlayRefs = useRef<(HTMLElement | null)[]>([]);
  const introRef = useRef(FEATHERS.map(() => ({ x: 0, y: 0, s: 1, o: 1 })));
  const introPlayed = useRef(false);
  const activeRef = useRef(0);
  const goRef = useRef<(k: number, instant?: boolean) => void>(() => {});
  const movingRef = useRef(false);

  const [active, setActive] = useState(0);
  const [sector, setSector] = useState(0);
  const [step, setStep] = useState(0);
  // Proyectos and Servicios each lift the feather of what they show.
  const feather =
    active === 2
      ? featherFor(sector)
      : active === 3
        ? featherFor(step, 3)
        : null;

  const motionAllowed = useSeasonMotion();
  const [stopped, setStopped] = useState(false);
  const moving = motionAllowed && !stopped;
  // The captcha is heavy: it loads when the visitor gets close to the form.
  const [captcha, setCaptcha] = useState(false);
  if (!captcha && active >= LAST - 1) setCaptcha(true);

  useEffect(() => {
    movingRef.current = moving;
  }, [moving]);

  useEffect(() => {
    const all = allRef.current;
    const nodes = featherRefs.current;
    if (!all || nodes.some((n) => !n)) return;

    const centers = nodes.map((n) => {
      const b = (n as SVGGElement).getBBox();
      return { x: b.x + b.width / 2, y: b.y + b.height / 2 };
    });
    const intro = introRef.current;

    const showOverlays = (p: number) => {
      const i = Math.round(p);
      const dist = Math.abs(p - i);
      overlayRefs.current.forEach((el, k) => {
        if (!el) return;
        const a = k === i ? Math.max(0, 1 - dist / 0.25) : 0;
        el.style.opacity = String(a);
        el.style.pointerEvents = a > 0.5 ? "auto" : "none";
        el.style.filter = a > 0.99 ? "" : `blur(${(1 - a) * 8}px)`;
        el.style.transform = `translateY(${(1 - a) * 26}px)`;
      });
      if (i !== activeRef.current) {
        activeRef.current = i;
        overlayRefs.current[i]?.scrollTo?.({ top: 0 });
        setActive(i);
      }
    };

    const mm = gsap.matchMedia();
    mm.add(
      {
        // Phones and tablets: the bird above the text (side by side they overlap)
        mobile: "(max-width: 1023px)",
        desktop: "(min-width: 1024px)",
        reduce: "(prefers-reduced-motion: reduce)",
      },
      (ctx) => {
        const { mobile, reduce } = ctx.conditions as {
          mobile: boolean;
          reduce: boolean;
        };
        const group: GroupPose = { ...groupPose(0, mobile) };
        const poses: FeatherPose[] = FEATHERS.map(() => ({
          x: 0,
          y: 0,
          r: 0,
          s: 1,
        }));

        const paint = () => {
          const t = performance.now();
          const { x: cx, y: cy } = LOGO_CENTER;
          all.setAttribute(
            "transform",
            `translate(${group.x} ${group.y}) translate(${cx} ${cy}) rotate(${group.r}) skewX(${group.k}) scale(${group.s}) translate(${-cx} ${-cy})`,
          );
          nodes.forEach((node, k) => {
            const st = poses[k];
            const i = intro[k];
            const c = centers[k];
            const breath = movingRef.current
              ? Math.sin(t * 0.0009 * (1 + rnd(k, 3)) + k) * 2.2
              : 0;
            node!.setAttribute(
              "transform",
              `translate(${st.x + i.x} ${st.y + i.y}) translate(${c.x} ${c.y}) rotate(${st.r + breath}) scale(${st.s * i.s}) translate(${-c.x} ${-c.y})`,
            );
            node!.style.opacity = String(i.o);
          });
        };

        /* One timeline for the whole stage; the scroll position drives it. */
        const tl = gsap.timeline({
          paused: true,
          defaults: { ease: "power2.inOut", duration: 1 },
        });
        for (let c = 1; c < CHAPTERS; c++) {
          tl.to(group, groupPose(c, mobile), c - 1);
          // The holiday decoration only shows in the first and last chapters.
          tl.to(
            decorRef.current,
            { opacity: c === LAST ? 1 : 0, duration: 0.4 },
            c === LAST ? c - 0.4 : c - 1,
          );
          poses.forEach((pose, k) =>
            tl.to(
              pose,
              featherPose(c, k, FEATHERS.length, mobile),
              c - 1 + rnd(k, 7) * 0.15,
            ),
          );
        }
        tl.to({}, { duration: 0.2 }, LAST);

        if (!introPlayed.current && !reduce) {
          introPlayed.current = true;
          intro.forEach((it, k) => {
            Object.assign(it, {
              x: (rnd(k, 11) - 0.5) * 700,
              y: (rnd(k, 12) - 0.5) * 500,
              s: 0.2,
              o: 0,
            });
            // Kept out of the media context: a breakpoint change reverts the
            // context, which would put the feathers back to invisible.
            ctx.ignore(() =>
              gsap.to(it, {
                x: 0,
                y: 0,
                s: 1,
                o: 1,
                duration: 1.6,
                delay: k * 0.05,
                ease: "expo.out",
              }),
            );
          });
        }

        const trigger = ScrollTrigger.create({
          trigger: trackRef.current,
          start: "top top",
          end: "bottom bottom",
          scrub: true,
          onUpdate: (self) => {
            tl.progress(Math.min(1, (self.progress * LAST) / tl.duration()));
            showOverlays(self.progress * LAST);
          },
        });
        tl.progress(Math.min(1, (trigger.progress * LAST) / tl.duration()));
        showOverlays(trigger.progress * LAST);

        /* ── Chapter by chapter ─────────────────────────────────────────── */

        const at = (k: number) =>
          trigger.start + ((trigger.end - trigger.start) * k) / LAST;
        const nearest = () =>
          Math.round((window.scrollY - trigger.start) / (at(1) - at(0)) || 0);

        let busy = false;
        let tween: gsap.core.Tween | null = null;

        const scrollTo = (top: number, duration: number) => {
          tween?.kill();
          const pos = { y: window.scrollY };
          busy = true;
          tween = gsap.to(pos, {
            y: top,
            duration,
            ease: "power2.inOut",
            onUpdate: () =>
              window.scrollTo({ top: pos.y, behavior: "instant" }),
            onComplete: () => {
              // The chapter stays put a moment before the next gesture counts.
              gsap.delayedCall(reduce ? 0.2 : HOLD_S, () => {
                busy = false;
              });
            },
          });
        };

        const go = (k: number, instant = false) => {
          const target = gsap.utils.clamp(0, LAST, k);
          scrollTo(at(target), instant || reduce ? 0 : MOVE_S);
        };
        goRef.current = go;

        const step = (dir: 1 | -1) => {
          if (busy) return;
          // A chapter taller than the screen shows the rest of its text first.
          const chapter = overlayRefs.current[nearest()];
          if (chapter && canScroll(chapter, dir)) {
            busy = true;
            chapter.scrollBy({
              top: dir * chapter.clientHeight * 0.7,
              behavior: reduce ? "instant" : "smooth",
            });
            gsap.delayedCall(0.4, () => {
              busy = false;
            });
            return;
          }
          const next = gsap.utils.clamp(0, LAST, nearest()) + dir;
          if (next < 0) return;
          // Contacto is the end of the page: nothing past it.
          if (next > LAST) return;
          go(next);
        };

        const observer = Observer.create({
          target: window,
          type: "wheel,touch",
          wheelSpeed: -1,
          tolerance: 12,
          preventDefault: true,
          ignoreCheck: createGestureFilter(),
          onUp: () => step(1),
          onDown: () => step(-1),
        });

        const onKey = (e: KeyboardEvent) => {
          if (isTyping(e.target) || isControlKey(e.target, e.key)) return;
          if (e.metaKey || e.ctrlKey) return;
          const keys: Record<string, () => void> = {
            ArrowDown: () => step(1),
            PageDown: () => step(1),
            " ": () => step(1),
            ArrowUp: () => step(-1),
            PageUp: () => step(-1),
            Home: () => go(0),
          };
          const action = keys[e.key];
          if (!action) return;
          e.preventDefault();
          action();
        };

        window.addEventListener("keydown", onKey);

        // Nav links, chapter dots and the hero CTA land on a chapter.
        setSectionNavigator((id) => {
          const k = CHAPTER_COPY.items.findIndex((c) => c.id === id);
          if (k < 0) return false;
          go(k);
          return true;
        });

        // Arriving with a chapter hash (/#contacto): land on that chapter.
        const hashChapter = CHAPTER_COPY.items.findIndex(
          (c) => `#${c.id}` === window.location.hash,
        );
        if (hashChapter > 0) go(hashChapter, true);

        gsap.ticker.add(paint);
        paint();
        return () => {
          gsap.ticker.remove(paint);
          window.removeEventListener("keydown", onKey);
          observer.kill();
          tween?.kill();
          setSectionNavigator(null);
          goRef.current = () => {};
        };
      },
    );

    return () => mm.revert();
  }, []);

  /** Keyboard focus inside a hidden chapter brings that chapter in. */
  const reveal = useCallback((k: number) => {
    if (k !== activeRef.current) goRef.current(k, true);
  }, []);

  const register = useCallback((k: number, el: HTMLElement | null) => {
    overlayRefs.current[k] = el;
  }, []);

  return (
    <div
      ref={trackRef}
      className="plumas-track"
      style={{ height: `calc(100svh + ${LAST * CHAPTER_VH}svh)` }}
    >
      {CHAPTER_COPY.items.map((c, k) => (
        <div
          key={c.id}
          id={c.id}
          className="plumas-band"
          style={{
            top: `${k * CHAPTER_VH}svh`,
            height: `${k === LAST ? 100 : CHAPTER_VH}svh`,
          }}
        />
      ))}

      <div className="plumas-stage" data-stopped={stopped}>
        <svg
          className={cn("plumas-art", feather !== null && "is-focus")}
          viewBox="0 0 1255 836"
          preserveAspectRatio="xMidYMid meet"
          aria-hidden
        >
          <g ref={allRef}>
            {FEATHERS.map((f, k) => (
              <g
                key={k}
                ref={(el) => {
                  featherRefs.current[k] = el;
                }}
                className={cn("plumas-feather", feather === k && "is-lit")}
              >
                <path d={f.d} fill={f.fill} />
              </g>
            ))}
            <g ref={decorRef}>
              <SeasonDecor />
            </g>
          </g>
        </svg>

        <Chapter index={0} register={register} onReveal={reveal}>
          <p className="plumas-eyebrow">{HERO.eyebrow}</p>
          <h1 id="plumas-h-0" className="plumas-title">
            {HERO.headline} <em>{HERO.headlineAccent}</em>
          </h1>
          <p className="plumas-lead">{HERO.tagline}</p>
          <p className="plumas-ctas">
            <button
              type="button"
              className="plumas-link"
              onClick={() => {
                trackCtaClick({
                  ctaName: HERO.ctaContact,
                  location: "hero",
                  destination: "#contacto",
                });
                scrollToSection("#contacto");
              }}
            >
              {HERO.ctaContact} →
            </button>
          </p>
        </Chapter>

        <Chapter index={1} register={register} onReveal={reveal}>
          <p className="plumas-eyebrow">{ESTUDIO.label}</p>
          <h2 id="plumas-h-1" className="plumas-heading">
            {ESTUDIO.heading}
          </h2>
          <p className="plumas-lead">{ESTUDIO.summary}</p>
          <dl className="plumas-stats">
            {ESTUDIO.stats.map((s) => (
              <div key={s.id}>
                <dt>{s.value}</dt>
                <dd>{s.label}</dd>
              </div>
            ))}
          </dl>
        </Chapter>

        <Chapter index={2} register={register} onReveal={reveal}>
          <p className="plumas-eyebrow">{PROYECTOS.label}</p>
          <h2 id="plumas-h-2" className="plumas-heading">
            {PROYECTOS.heading}
          </h2>
          <p className="plumas-lead">{PROYECTOS.intro}</p>
          <SectorReel
            value={sector}
            onChange={setSector}
            running={active === 2 && !stopped}
          />
        </Chapter>

        <Chapter index={3} register={register} onReveal={reveal}>
          <p className="plumas-eyebrow">{SERVICIOS.label}</p>
          <h2 id="plumas-h-3" className="plumas-heading">
            {SERVICIOS.heading}
          </h2>
          <p className="plumas-lead">{SERVICIOS.intro}</p>
          <ServicePath
            value={step}
            onChange={setStep}
            running={active === 3 && !stopped}
          />
        </Chapter>

        <Chapter index={4} register={register} onReveal={reveal}>
          <p className="plumas-eyebrow">
            {CONTACTO.label} — {CONTACTO.heading}
          </p>
          <h2 id="plumas-h-4" className="sr-only">
            {CONTACTO.heading}
          </h2>
          <ContactSentence
            captcha={captcha}
            aside={<ContactIcons location="contact" />}
          />
          <p className="plumas-note">
            <strong>{CONTACTO.introLead}</strong> {CONTACTO.introRest}
          </p>
          <ExperienceStrip />
        </Chapter>

        {/* Tells the visitor the page moves by scrolling; gone on the last chapter. */}
        <div
          className="plumas-scroll-hint"
          data-hidden={active === LAST}
          aria-hidden
        >
          <span>{CHAPTER_COPY.scrollHint}</span>
          <i />
        </div>

        <nav className="plumas-chapters" aria-label={CHAPTER_COPY.label}>
          {CHAPTER_COPY.items.map((c, k) => (
            <button
              key={c.id}
              type="button"
              aria-label={c.label}
              aria-current={active === k ? "step" : undefined}
              onClick={() =>
                scrollToSection(`#${c.id}`, {
                  linkText: c.label,
                  location: "chapters",
                })
              }
            >
              {pad(k)}
            </button>
          ))}
        </nav>

        {/* The page has no footer: the contact links stay at hand here. */}
        <div className="plumas-icons">
          <ContactIcons location="footer" small />
          {motionAllowed && (
            <MotionToggle
              stopped={stopped}
              onToggle={() => setStopped((s) => !s)}
            />
          )}
        </div>
      </div>
    </div>
  );
};
