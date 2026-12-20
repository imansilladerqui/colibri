// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";

const trackPageView = vi.hoisted(() => vi.fn());
const trackNavigationClick = vi.hoisted(() => vi.fn());
vi.mock("@/lib/analytics/gtm", () => ({ trackPageView, trackNavigationClick }));

const { scrollToSection, setSectionNavigator } = await import("./scroll");

describe("scrollToSection with a section navigator", () => {
  afterEach(() => {
    setSectionNavigator(null);
    trackPageView.mockReset();
    trackNavigationClick.mockReset();
  });

  it("lets the home move to the chapter and keeps the same tracking", () => {
    const go = vi.fn(() => true);
    const scroll = vi.spyOn(window, "scrollTo").mockImplementation(() => {});
    setSectionNavigator(go);

    scrollToSection("#contacto", { linkText: "Contacto", location: "header" });

    expect(go).toHaveBeenCalledWith("contacto");
    expect(scroll).not.toHaveBeenCalled();
    expect(window.location.hash).toBe("#contacto");
    expect(trackNavigationClick).toHaveBeenCalledWith({
      linkText: "Contacto",
      linkUrl: "#contacto",
      location: "header",
    });
    expect(trackPageView).toHaveBeenCalled();
  });

  it("scrolls as before when the navigator does not know the id", () => {
    setSectionNavigator(() => false);
    const scroll = vi.spyOn(window, "scrollTo").mockImplementation(() => {});
    const el = document.createElement("div");
    el.id = "otra";
    document.body.appendChild(el);

    scrollToSection("#otra");

    expect(scroll).toHaveBeenCalled();
  });
});
