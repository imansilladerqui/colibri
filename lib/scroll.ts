import {
  trackNavigationClick,
  trackPageView,
  type GtmLocation,
} from "@/lib/analytics/gtm";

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
