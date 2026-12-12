// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  CONSENT_STORAGE_KEY,
  hasAnalyticsConsent,
  openCookiePreferences,
  readConsent,
  saveConsent,
  subscribeToConsent,
  subscribeToPreferencesRequest,
} from "./consent";

afterEach(() => {
  window.localStorage.clear();
  vi.restoreAllMocks();
});

describe("consent", () => {
  it("has no choice until the visitor makes one", () => {
    expect(readConsent()).toBeNull();
    expect(hasAnalyticsConsent()).toBe(false);
  });

  it("ignores unknown stored values", () => {
    window.localStorage.setItem(CONSENT_STORAGE_KEY, "maybe");
    expect(readConsent()).toBeNull();
  });

  it("stores the choice and notifies subscribers", () => {
    const onChange = vi.fn();
    const unsubscribe = subscribeToConsent(onChange);

    saveConsent("granted");
    expect(readConsent()).toBe("granted");
    expect(hasAnalyticsConsent()).toBe(true);
    expect(onChange).toHaveBeenCalledTimes(1);

    unsubscribe();
    saveConsent("denied");
    expect(readConsent()).toBe("denied");
    expect(onChange).toHaveBeenCalledTimes(1);
  });

  it("still notifies when storage is blocked", () => {
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("blocked");
    });
    const onChange = vi.fn();
    subscribeToConsent(onChange);
    saveConsent("granted");
    expect(onChange).toHaveBeenCalled();
  });

  it("treats unreadable storage as no choice", () => {
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
      throw new Error("blocked");
    });
    expect(readConsent()).toBeNull();
  });

  it("lets other components reopen the preferences", () => {
    const onOpen = vi.fn();
    const unsubscribe = subscribeToPreferencesRequest(onOpen);
    openCookiePreferences();
    unsubscribe();
    openCookiePreferences();
    expect(onOpen).toHaveBeenCalledTimes(1);
  });
});
