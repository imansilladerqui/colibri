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

  it("goes to the start of the home when there is no section", () => {
    const scroll = vi.spyOn(window, "scrollTo").mockImplementation(() => {});
    window.history.replaceState(null, "", "/#estudio");
    scrollToSection("#");
    expect(scroll).toHaveBeenCalledWith({ top: 0, behavior: "smooth" });
    expect(window.location.hash).toBe("");
    expect(trackPageView).toHaveBeenCalledOnce();

    const go = vi.fn(() => true);
    setSectionNavigator(go);
    scrollToSection("#", { location: "header" });
    expect(go).toHaveBeenCalledWith("inicio");
    expect(trackNavigationClick).toHaveBeenCalledWith(
      expect.objectContaining({ linkText: "#" }),
    );
  });

  it("does nothing for a section that is not on the page", () => {
    const scroll = vi.spyOn(window, "scrollTo").mockImplementation(() => {});
    scrollToSection("#no-existe");
    expect(scroll).not.toHaveBeenCalled();
    expect(trackPageView).not.toHaveBeenCalled();
  });

  it("goes to the home first from any other page", () => {
    const assign = vi.fn();
    vi.stubGlobal("location", { pathname: "/diagnostico", assign });
    scrollToSection("#contacto");
    scrollToSection("#");
    expect(assign.mock.calls.flat()).toEqual(["/#contacto", "/"]);
  });
});
