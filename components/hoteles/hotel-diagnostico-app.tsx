"use client";

import { useRef, useState } from "react";
import { analyzeHotelSite } from "@/app/actions/hotel-diagnostico";
import {
  trackHotelDiagnosticComplete,
  trackHotelDiagnosticError,
  trackHotelDiagnosticStart,
} from "@/lib/analytics/gtm";
import { DIAGNOSTICO_HOTEL as D } from "@/lib/constants";
import { displayHost } from "@/lib/diagnostico/url";
import type { HotelReport } from "@/lib/hoteles/analyze";
import { AnalysisProgress } from "@/components/diagnostico/progress";
import { UrlForm } from "@/components/diagnostico/url-form";
import { HotelResults } from "@/components/hoteles/hotel-results";

type State =
  | { status: "idle"; error?: string }
  | { status: "analyzing"; host: string }
  | { status: "done"; report: HotelReport };

export const HotelDiagnosticoApp = ({
  initialUrl = "",
  hero,
}: {
  initialUrl?: string;
  hero?: React.ReactNode;
}) => {
  const [state, setState] = useState<State>({ status: "idle" });
  const [defaultUrl, setDefaultUrl] = useState(initialUrl);
  const topRef = useRef<HTMLDivElement>(null);

  const scrollToTop = () =>
    requestAnimationFrame(() =>
      topRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }),
    );

  const analyze = async (url: string, turnstileToken?: string) => {
    const host = displayHost(url.includes("://") ? url : `https://${url}`);
    setDefaultUrl(url);
    setState({ status: "analyzing", host });
    trackHotelDiagnosticStart(host);

    const result = await analyzeHotelSite({ url, turnstileToken });
    if (!result.ok) {
      trackHotelDiagnosticError(result.error);
      setState({ status: "idle", error: D.errors[result.error] });
      return;
    }

    trackHotelDiagnosticComplete({
      host,
      score: result.report.score,
      engine: result.report.checks.find(
        (c) => c.id === "motor" && c.status === "ok",
      )?.detail,
    });
    setState({ status: "done", report: result.report });
    scrollToTop();
  };

  return (
    <div
      ref={topRef}
      className="hotel-app scroll-mt-24"
      data-state={state.status}
    >
      {state.status !== "done" && hero}
      {state.status === "idle" && (
        <UrlForm
          key={defaultUrl}
          copy={D.form}
          defaultUrl={defaultUrl}
          busy={false}
          error={state.error}
          onSubmit={analyze}
        />
      )}
      {state.status === "analyzing" && (
        <AnalysisProgress
          host={state.host}
          steps={D.progress}
          note={D.progressNote}
        />
      )}
      {state.status === "done" && (
        <HotelResults
          report={state.report}
          onReset={() => {
            setState({ status: "idle" });
            scrollToTop();
          }}
        />
      )}
    </div>
  );
};
