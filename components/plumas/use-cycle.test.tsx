// @vitest-environment jsdom
import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useCycle } from "./use-cycle";

describe("useCycle", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    window.matchMedia = vi.fn().mockReturnValue({ matches: false });
  });
  afterEach(() => vi.useRealTimers());

  it("moves to the next item while running, and wraps round", () => {
    const onChange = vi.fn();
    renderHook(() =>
      useCycle({ count: 3, value: 2, onChange, running: true, ms: 1000 }),
    );
    act(() => vi.advanceTimersByTime(1000));
    expect(onChange).toHaveBeenCalledWith(0);
  });

  it("stays put when its chapter is not on screen", () => {
    const onChange = vi.fn();
    renderHook(() =>
      useCycle({ count: 3, value: 0, onChange, running: false, ms: 1000 }),
    );
    act(() => vi.advanceTimersByTime(5000));
    expect(onChange).not.toHaveBeenCalled();
  });

  it("pauses while the visitor hovers it", () => {
    const onChange = vi.fn();
    const { result } = renderHook(() =>
      useCycle({ count: 3, value: 0, onChange, running: true, ms: 1000 }),
    );
    act(() => result.current.hold.onPointerEnter());
    act(() => vi.advanceTimersByTime(5000));
    expect(onChange).not.toHaveBeenCalled();
    expect(result.current.playing).toBe(false);
  });

  it("does not move by itself with reduced motion", () => {
    window.matchMedia = vi.fn().mockReturnValue({ matches: true });
    const onChange = vi.fn();
    renderHook(() =>
      useCycle({ count: 3, value: 0, onChange, running: true, ms: 1000 }),
    );
    act(() => vi.advanceTimersByTime(5000));
    expect(onChange).not.toHaveBeenCalled();
  });
});
