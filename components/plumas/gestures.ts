/**
 * Which gestures belong to the browser and which move the home's chapters.
 * Zooming always stays with the browser, and so does scrolling inside a
 * chapter taller than the screen (small phones, landscape, 200 % zoom).
 */

type Direction = 1 | -1;

/** True when `el` has hidden content left in that direction. */
export const canScroll = (el: Element | null | undefined, dir: Direction) => {
  if (!el || el.scrollHeight - el.clientHeight <= 1) return false;
  if (!/auto|scroll/.test(getComputedStyle(el).overflowY)) return false;
  return dir > 0
    ? el.scrollTop + el.clientHeight < el.scrollHeight - 1
    : el.scrollTop > 1;
};

const scrollableFrom = (target: EventTarget | null, dir: Direction) => {
  let el = target instanceof Element ? target : null;
  while (el && el !== document.body) {
    if (canScroll(el, dir)) return true;
    el = el.parentElement;
  }
  return false;
};

/** Keys a focused control needs for itself, like Space on a button. */
export const isControlKey = (target: EventTarget | null, key: string) =>
  key === " " &&
  target instanceof Element &&
  target.closest("button, a, summary, [role='button']") !== null;

/** Trackpads keep sending wheel events for a while after the fingers lift. */
const WHEEL_REST_MS = 200;

/** Returns true for the events the chapters must leave alone. */
export const createGestureFilter = () => {
  let startY = 0;
  let touch: "undecided" | "browser" | "chapter" = "undecided";
  let lastInnerWheel = -Infinity;

  const onWheel = (e: WheelEvent) => {
    // Ctrl + wheel, and a pinch on a trackpad, zoom the page.
    if (e.ctrlKey) return true;
    const inner =
      scrollableFrom(e.target, e.deltaY > 0 ? 1 : -1) ||
      e.timeStamp - lastInnerWheel < WHEEL_REST_MS;
    if (inner) lastInnerWheel = e.timeStamp;
    return inner;
  };

  const onTouch = (e: TouchEvent) => {
    if (e.type === "touchstart" && e.touches.length === 1) {
      startY = e.touches[0].clientY;
      touch = "undecided";
    }
    // Two fingers zoom; once zoomed in, one finger moves around the page.
    if (e.touches.length > 1 || (window.visualViewport?.scale ?? 1) > 1.01)
      touch = "browser";
    if (e.type === "touchmove" && touch === "undecided") {
      const dy = e.touches[0].clientY - startY;
      if (dy === 0) return false;
      touch = scrollableFrom(e.target, dy < 0 ? 1 : -1) ? "browser" : "chapter";
    }
    return touch === "browser";
  };

  return (e: Event) => {
    if (e.type === "wheel") return onWheel(e as WheelEvent);
    if (e.type.startsWith("touch")) return onTouch(e as TouchEvent);
    return false;
  };
};
