/** Analytics consent, kept in localStorage. GTM loads only once it is "granted". */
export type ConsentChoice = "granted" | "denied";

export const CONSENT_STORAGE_KEY = "colibri-cookie-consent-v1";
const CHANGE_EVENT = "colibri:cookie-consent";
const OPEN_EVENT = "colibri:cookie-preferences";

export const readConsent = (): ConsentChoice | null => {
  if (typeof window === "undefined") return null;
  try {
    const value = window.localStorage.getItem(CONSENT_STORAGE_KEY);
    return value === "granted" || value === "denied" ? value : null;
  } catch {
    return null;
  }
};

export const hasAnalyticsConsent = () => readConsent() === "granted";

export const saveConsent = (choice: ConsentChoice) => {
  try {
    window.localStorage.setItem(CONSENT_STORAGE_KEY, choice);
  } catch {
    // Storage blocked (private mode): the choice lasts for this page only.
  }
  window.dispatchEvent(new Event(CHANGE_EVENT));
};

export const subscribeToConsent = (onChange: () => void) => {
  window.addEventListener(CHANGE_EVENT, onChange);
  window.addEventListener("storage", onChange);
  return () => {
    window.removeEventListener(CHANGE_EVENT, onChange);
    window.removeEventListener("storage", onChange);
  };
};

/** Reopens the banner, e.g. from the cookie policy page. */
export const openCookiePreferences = () => {
  window.dispatchEvent(new Event(OPEN_EVENT));
};

export const subscribeToPreferencesRequest = (onOpen: () => void) => {
  window.addEventListener(OPEN_EVENT, onOpen);
  return () => window.removeEventListener(OPEN_EVENT, onOpen);
};
