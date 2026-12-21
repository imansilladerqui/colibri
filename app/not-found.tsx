import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { NOT_FOUND as N } from "@/lib/constants";
import { ScatteredBird } from "@/components/not-found/scattered-bird";

// Next.js answers with a 404 status and adds robots noindex on its own.
export const metadata: Metadata = { title: N.meta.title };

const NotFound = () => (
  <section className="nf">
    <ScatteredBird />
    <div className="nf-copy">
      <p className="plumas-eyebrow">{N.eyebrow}</p>
      <h1 className="diag-title">
        {N.headline} <em>{N.headlineAccent}</em>
      </h1>
      <p className="diag-lead">{N.tagline}</p>
      <Link
        href="/"
        className="nf-home"
        data-gtm-event="cta_click"
        data-gtm-name="404_volver_inicio"
        data-gtm-location="not_found"
        data-gtm-url="/"
      >
        <ArrowLeft className="nf-home-arrow" aria-hidden />
        {N.ctaHome}
      </Link>
      <p className="nf-alt">
        {N.alternatives.label}{" "}
        {N.alternatives.links.map((link, i) => (
          <span key={link.href}>
            {i > 0 && " · "}
            <Link
              href={link.href}
              data-gtm-event="cta_click"
              data-gtm-name={`404_${link.href.replace(/\W+/g, "")}`}
              data-gtm-location="not_found"
              data-gtm-url={link.href}
            >
              {link.label}
            </Link>
          </span>
        ))}
      </p>
    </div>
  </section>
);

export default NotFound;
