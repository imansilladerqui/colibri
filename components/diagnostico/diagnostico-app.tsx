"use client";

import { useRef, useState } from "react";
import { analyzeSite } from "@/app/actions/diagnostico";
import {
  trackDiagnosticComplete,
  trackDiagnosticError,
  trackDiagnosticStart,
} from "@/lib/analytics/gtm";
import { DIAGNOSTICO } from "@/lib/constants";
import { displayHost } from "@/lib/diagnostico/url";
import type { Issue, ReportPreview } from "@/lib/diagnostico/types";
import { AnalysisProgress } from "@/components/diagnostico/progress";
import { Results } from "@/components/diagnostico/results";
import { UrlForm } from "@/components/diagnostico/url-form";
import { DiagBird } from "@/components/diagnostico/diag-bird";

type State =
  | { status: "idle"; error?: string }
  | { status: "analyzing"; host: string }
  | { status: "done"; report: ReportPreview; unlocked: Issue[] | null };

/**
 * `initialUrl` comes from /diagnostico?url=tunegocio.es (links from the main
 * site or emails). `hero` is the page's title block, shown next to the bird.
 */
export const DiagnosticoApp = ({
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
    trackDiagnosticStart(host);

    const result = await analyzeSite({ url, turnstileToken });

    if (!result.ok) {
      trackDiagnosticError(result.error);
      setState({ status: "idle", error: DIAGNOSTICO.errors[result.error] });
      return;
    }

    trackDiagnosticComplete({
      host,
      overall: result.report.overall,
      hasFieldData: result.report.field.metrics.length > 0,
      issues: result.report.topIssues.length + result.report.hiddenIssues,
    });
    setState({ status: "done", report: result.report, unlocked: null });
    scrollToTop();
  };

  return (
    <div
      ref={topRef}
      className="diag-app scroll-mt-24"
      data-state={state.status}
    >
      <div className="diag-top">
        {hero}
        <DiagBird state={state.status} />
      </div>
      {state.status === "idle" && (
        <UrlForm
          key={defaultUrl}
          defaultUrl={defaultUrl}
          busy={false}
          error={state.error}
          onSubmit={analyze}
        />
      )}
      {state.status === "analyzing" && <AnalysisProgress host={state.host} />}
      {state.status === "done" && (
        <Results
          report={state.report}
          unlockedIssues={state.unlocked}
          onUnlocked={(issues) =>
            setState((prev) =>
              prev.status === "done" ? { ...prev, unlocked: issues } : prev,
            )
          }
          onReset={() => {
            setState({ status: "idle" });
            scrollToTop();
          }}
        />
      )}
    </div>
  );
};
