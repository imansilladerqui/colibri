import {
  trackNavigationClick,
  trackPageView,
  type GtmLocation,
} from "@/lib/analytics/gtm";

/**
 * A page that moves between sections itself (the home's chapters) registers
 * here; it returns true when it handled the id. Tracking stays the same.
 */
type SectionNavigator = (id: string) => boolean;
let sectionNavigator: SectionNavigator | null = null;

export const setSectionNavigator = (fn: SectionNavigator | null) => {
  sectionNavigator = fn;
};

export const scrollToSection = (
  hash: string,
  options?: { linkText?: string; location?: GtmLocation },
) => {
  const id = hash.replace(/^#/, "");

  // Sections live on the home page: from another route (e.g. /diagnostico), go there.
  if (window.location.pathname !== "/") {
    window.location.assign(id ? `/#${id}` : "/");
    return;
  }

  if (options?.location) {
    trackNavigationClick({
      linkText: options.linkText ?? hash,
      linkUrl: hash,
      location: options.location,
    });
  }

  if (sectionNavigator?.(id || "inicio")) {
    window.history.replaceState(
      null,
      "",
      id ? `#${id}` : window.location.pathname,
    );
    trackPageView();
    return;
  }

  if (!id) {
    window.scrollTo({ top: 0, behavior: "smooth" });
    window.history.replaceState(null, "", window.location.pathname);
    trackPageView();
    return;
  }

  const el = document.getElementById(id);
  if (!el) return;

  const headerOffset = 72;
  const top = el.getBoundingClientRect().top + window.scrollY - headerOffset;

  window.scrollTo({ top, behavior: "smooth" });

  window.history.replaceState(null, "", `#${id}`);
  trackPageView();
};
