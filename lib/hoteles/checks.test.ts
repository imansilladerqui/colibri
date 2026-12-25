import { describe, expect, it } from "vitest";
import {
  analyzeHotelHtml,
  detectEngine,
  extractLinks,
  mobileCheck,
  ratingFromHotelScore,
  schemaTypes,
  scoreChecks,
  sortChecks,
  type HotelCheck,
} from "./checks";

const BASE = "https://hoteleixample.com/";

const page = (body: string, head = "") =>
  `<html><head>${head}</head><body>${body}</body></html>`;

const byId = (checks: HotelCheck[]) =>
  Object.fromEntries(checks.map((c) => [c.id, c]));

const HOTEL_LD = `<script type="application/ld+json">{"@context":"https://schema.org","@type":"Hotel","name":"Hotel Eixample"}</script>`;

describe("analyzeHotelHtml", () => {
  it("passes a well-prepared hotel site", () => {
    const html = page(
      `<a href="https://app.mews.com/distributor/abc">Reservar ahora</a>
       <p>Mejor precio garantizado reservando en nuestra web</p>
       <a href="tel:+34930000000">Llámanos</a>`,
      HOTEL_LD,
    );
    const c = byId(analyzeHotelHtml(html, BASE));
    expect(c.motor).toEqual({ id: "motor", status: "ok", detail: "Mews" });
    expect(c.reservar.status).toBe("ok");
    expect(c.directo.status).toBe("ok");
    expect(c.google.status).toBe("ok");
    expect(c.portales.status).toBe("ok");
    expect(c.contacto).toMatchObject({ status: "ok", detail: "teléfono" });
  });

  it("flags a site whose booking button goes to Booking", () => {
    const html = page(
      `<a href="https://www.booking.com/hotel/es/eixample.html">Reservar</a>`,
    );
    const c = byId(analyzeHotelHtml(html, BASE));
    expect(c.motor).toEqual({ id: "motor", status: "bad", detail: "Booking" });
    expect(c.reservar.status).toBe("warn");
    expect(c.portales).toMatchObject({ status: "bad", detail: "Booking" });
  });

  it("warns when there is a booking button but no known engine", () => {
    const html = page(`<button>Book now</button>`);
    const c = byId(analyzeHotelHtml(html, BASE));
    expect(c.motor.status).toBe("warn");
    expect(c.reservar.status).toBe("ok");
  });

  it("fails a site with no way to book, no schema and no contact links", () => {
    const c = byId(analyzeHotelHtml(page("<p>Bienvenidos</p>"), BASE));
    expect(c.motor.status).toBe("bad");
    expect(c.reservar.status).toBe("bad");
    expect(c.directo.status).toBe("warn");
    expect(c.google.status).toBe("bad");
    expect(c.contacto.status).toBe("warn");
  });

  it("detects WhatsApp, aria-label CTAs and several portals", () => {
    const html = page(
      `<a href="https://wa.me/34600000000">Escríbenos</a>
       <a href="/reservas" aria-label="Reservar habitación"><svg></svg></a>
       <a href="https://www.expedia.es/h123">Expedia</a>
       <a href="https://www.airbnb.es/rooms/1">Airbnb</a>`,
    );
    const c = byId(analyzeHotelHtml(html, BASE));
    expect(c.contacto).toMatchObject({ status: "ok", detail: "WhatsApp" });
    expect(c.reservar.status).toBe("ok");
    expect(c.portales.detail).toBe("Expedia, Airbnb");
  });

  it("ignores booking words inside scripts", () => {
    const html = page(`<script>var t = "Mejor precio garantizado";</script>`);
    expect(byId(analyzeHotelHtml(html, BASE)).directo.status).toBe("warn");
  });
});

describe("detectEngine / schemaTypes", () => {
  it("reads past closing tags written with spaces, as browsers do", () => {
    const html = page(
      `<script>var t = "mejor precio garantizado";</script >
       <style>.x::after { content: "reserva directa" }</style
       ><p>Bienvenidos</p>`,
      HOTEL_LD.replace("</script>", "</script >"),
    );
    expect(schemaTypes(html)).toEqual(["hotel"]);
    const checks = analyzeHotelHtml(html, BASE);
    expect(checks).toEqual(
      analyzeHotelHtml(page("<p>Bienvenidos</p>", HOTEL_LD), BASE),
    );
  });

  it("finds engines by their domains", () => {
    expect(detectEngine('<iframe src="https://hotels.cloudbeds.com/x">')).toBe(
      "Cloudbeds",
    );
    expect(
      detectEngine(
        '<a href="https://reservation.mirai.com/es/hotel">Reservar</a>',
      ),
    ).toBe("Mirai");
    expect(detectEngine("<p>nada</p>")).toBeUndefined();
  });

  it("reads types from @graph and arrays, and survives broken JSON", () => {
    const html = `
      <script type="application/ld+json">{"@graph":[{"@type":["LodgingBusiness","Place"]}]}</script>
      <script type="application/ld+json">{broken</script>`;
    expect(schemaTypes(html)).toEqual(["lodgingbusiness", "place"]);
  });

  it("warns on structured data that is not a hotel", () => {
    const html = page(
      "",
      `<script type="application/ld+json">{"@type":"Organization"}</script>`,
    );
    expect(byId(analyzeHotelHtml(html, BASE)).google.status).toBe("warn");
  });
});

describe("extractLinks", () => {
  it("reads links, buttons and submit inputs with their text", () => {
    expect(
      extractLinks(
        `<a href="/reservas" aria-label="Reservar"><b>Ver</b></a>
         <a href="https://[roto">Roto</a><a>Sin enlace</a>
         <button class="x">Reserva ya</button>
         <input type="submit" value="Buscar"><input type="submit">`,
        BASE,
      ),
    ).toEqual([
      { href: `${BASE}reservas`, text: "Ver  Reservar" },
      { href: "https://[roto", text: "Roto" },
      { href: "", text: "Sin enlace" },
      { href: "", text: "Reserva ya" },
      { href: "", text: "Buscar" },
    ]);
  });
});

describe("mobileCheck", () => {
  it("rates the PageSpeed score", () => {
    expect(mobileCheck(95)).toEqual({
      id: "movil",
      status: "ok",
      detail: "95",
    });
    expect(mobileCheck(60).status).toBe("warn");
    expect(mobileCheck(30).status).toBe("bad");
    expect(mobileCheck(null).status).toBe("unknown");
  });
});

describe("scoreChecks", () => {
  it("weights checks and leaves unknown ones out", () => {
    const all: HotelCheck[] = [
      { id: "motor", status: "ok" },
      { id: "reservar", status: "ok" },
      { id: "directo", status: "warn" },
      { id: "movil", status: "unknown" },
      { id: "google", status: "bad" },
      { id: "portales", status: "ok" },
      { id: "contacto", status: "ok" },
    ];
    // (30 + 15 + 7.5 + 0 + 5 + 5) / 80
    expect(scoreChecks(all)).toBe(78);
    expect(scoreChecks([])).toBe(0);
  });

  it("maps scores to ratings", () => {
    expect(ratingFromHotelScore(85)).toBe("good");
    expect(ratingFromHotelScore(60)).toBe("needs-improvement");
    expect(ratingFromHotelScore(20)).toBe("poor");
  });

  it("sorts checks by importance", () => {
    const sorted = sortChecks([
      { id: "contacto", status: "ok" },
      { id: "movil", status: "ok" },
      { id: "motor", status: "ok" },
    ]);
    expect(sorted.map((c) => c.id)).toEqual(["motor", "movil", "contacto"]);
  });
});
