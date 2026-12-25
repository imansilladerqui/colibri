// @vitest-environment jsdom
import { afterEach, describe, expect, it } from "vitest";
import { canScroll, createGestureFilter, isControlKey } from "./gestures";

/** An element with 300 px of content in a 100 px box. */
const tall = (scrollTop = 0) => {
  const el = document.createElement("div");
  el.style.overflowY = "auto";
  Object.defineProperties(el, {
    scrollHeight: { value: 300 },
    clientHeight: { value: 100 },
  });
  el.scrollTop = scrollTop;
  document.body.append(el);
  return el;
};

const wheel = (target: Element, init: WheelEventInit, timeStamp = 1000) => {
  const e = new WheelEvent("wheel", init);
  Object.defineProperties(e, {
    target: { value: target },
    timeStamp: { value: timeStamp },
  });
  return e;
};

const touch = (type: string, target: Element, ys: number[]) => {
  const e = new Event(type);
  Object.defineProperties(e, {
    target: { value: target },
    touches: { value: ys.map((clientY) => ({ clientY })) },
  });
  return e;
};

afterEach(() => document.body.replaceChildren());

describe("canScroll", () => {
  it("knows which way there is content left", () => {
    expect(canScroll(tall(), 1)).toBe(true);
    expect(canScroll(tall(), -1)).toBe(false);
    expect(canScroll(tall(200), 1)).toBe(false);
    expect(canScroll(tall(200), -1)).toBe(true);
    expect(canScroll(document.createElement("div"), 1)).toBe(false);
  });
});

describe("isControlKey", () => {
  it("leaves Space to the focused button or link", () => {
    const button = document.createElement("button");
    expect(isControlKey(button, " ")).toBe(true);
    expect(isControlKey(button, "ArrowDown")).toBe(false);
    expect(isControlKey(document.body, " ")).toBe(false);
  });
});

describe("createGestureFilter", () => {
  it("never takes the zoom gestures", () => {
    const leave = createGestureFilter();
    expect(leave(wheel(document.body, { deltaY: 10, ctrlKey: true }))).toBe(
      true,
    );
    expect(leave(touch("touchstart", document.body, [10, 90]))).toBe(true);
    expect(leave(touch("touchmove", document.body, [0, 100]))).toBe(true);
    // One finger lifted: still the same pinch.
    expect(leave(touch("touchmove", document.body, [60]))).toBe(true);
  });

  it("moves the chapters with one finger or the wheel", () => {
    const leave = createGestureFilter();
    expect(leave(touch("touchstart", document.body, [100]))).toBe(false);
    expect(leave(touch("touchmove", document.body, [60]))).toBe(false);
    expect(leave(wheel(document.body, { deltaY: 10 }))).toBe(false);
  });

  it("scrolls a tall chapter before moving on", () => {
    const leave = createGestureFilter();
    leave(touch("touchstart", tall(), [100]));
    expect(leave(touch("touchmove", tall(), [60]))).toBe(true);
    leave(touch("touchstart", tall(200), [100]));
    expect(leave(touch("touchmove", tall(200), [60]))).toBe(false);
  });

  it("ignores the end of the wheel movement that scrolled the chapter", () => {
    const leave = createGestureFilter();
    expect(leave(wheel(tall(), { deltaY: 10 }, 1000))).toBe(true);
    expect(leave(wheel(tall(200), { deltaY: 10 }, 1100))).toBe(true);
    expect(leave(wheel(tall(200), { deltaY: 10 }, 1500))).toBe(false);
  });
});
