"use client";

import { RotateCcw } from "lucide-react";
import { DIAGNOSTICO } from "@/lib/constants";
import { displayHost } from "@/lib/diagnostico/url";
import type { Issue, ReportPreview } from "@/lib/diagnostico/types";
import { cn, pad } from "@/lib/utils";
import { LeadGate } from "@/components/diagnostico/lead-gate";
import { RATING_TEXT, ScoreRing } from "@/components/diagnostico/score";

const copy = DIAGNOSTICO.results;

const SEVERITY_STYLE: Record<Issue["severity"], string> = {
  alta: "text-bad",
  media: "text-warn",
  baja: "text-muted",
};

const areaName = (area: Issue["area"]) =>
  area === "seo" ? "SEO" : area[0].toUpperCase() + area.slice(1);

const IssueItem = ({ issue, index }: { issue: Issue; index: number }) => (
  <li className="diag-issue" style={{ "--i": index } as React.CSSProperties}>
    <span className="diag-issue-num" aria-hidden>
      {pad(index + 1)}
    </span>
    <div>
      <p className="diag-issue-meta">
        <span className={SEVERITY_STYLE[issue.severity]}>
          {copy.severity[issue.severity]}
        </span>{" "}
        · {areaName(issue.area)}
      </p>
      <p className="diag-issue-text">{issue.business}</p>
      <p className="diag-issue-detail">
        {issue.title}
        {issue.detail && <span> · {issue.detail}</span>}
      </p>
    </div>
  </li>
);

type ResultsProps = {
  report: ReportPreview;
  unlockedIssues: Issue[] | null;
  onUnlocked: (issues: Issue[]) => void;
  onReset: () => void;
};

export const Results = ({
  report,
  unlockedIssues,
  onUnlocked,
  onReset,
}: ResultsProps) => {
  const host = displayHost(report.finalUrl);
  const issues = unlockedIssues ?? report.topIssues;
  const hasField = report.field.metrics.length > 0;
  const a11yBad = report.a11yFailures > 0;

  return (
    <div className="diag-results">
      {/* Overall */}
      <section className="diag-overall">
        <ScoreRing
          score={report.overall}
          rating={report.overallRating}
          size="lg"
          label={copy.overallLabel}
        />
        <div>
          <p className="plumas-eyebrow">
            {copy.eyebrow} · {copy.measuredOn}
          </p>
          <h2 className="diag-host">{host}</h2>
          <p className={cn("diag-rating", RATING_TEXT[report.overallRating])}>
            {copy.ratings[report.overallRating]}
          </p>
          <p className="diag-lead">{copy.verdict[report.overallRating]}</p>
        </div>
      </section>

      {/* Areas */}
      <section aria-label="Puntuación por área" className="diag-areas">
        {report.areas.map((area, i) => (
          <article
            key={area.id}
            className="diag-area"
            style={{ "--i": i } as React.CSSProperties}
          >
            <ScoreRing
              score={area.score}
              rating={area.rating}
              label={area.label}
            />
            <div>
              <h3 className="diag-area-title">{area.label}</h3>
              <p className="diag-area-text">{area.summary}</p>
            </div>
          </article>
        ))}
      </section>

      {/* Field data */}
      <section className="diag-block">
        <h2 className="diag-heading">
          {hasField ? copy.fieldTitle : copy.fieldEmptyTitle}
        </h2>
        {hasField ? (
          <>
            <p className="diag-sub">
              {report.field.source === "url"
                ? copy.fieldSourceUrl
                : copy.fieldSourceOrigin}
            </p>
            <dl className="diag-metrics">
              {report.field.metrics.map((m) => (
                <div key={m.id}>
                  <dt>{m.label}</dt>
                  <dd>
                    <span className="diag-metric-value">{m.display}</span>
                    <span className={cn("diag-rating", RATING_TEXT[m.rating])}>
                      {copy.ratings[m.rating]}
                    </span>
                  </dd>
                </div>
              ))}
            </dl>
          </>
        ) : (
          <p className="diag-sub max-w-2xl">{copy.fieldEmpty}</p>
        )}
      </section>

      {/* EAA */}
      <section className="diag-note-block" data-bad={a11yBad}>
        <h2 className="diag-heading">{copy.eaaTitle}</h2>
        <p className="diag-note-text">{copy.eaa(report.a11yFailures)}</p>
        {a11yBad && <p className="diag-small">{copy.eaaNote}</p>}
      </section>

      {/* Issues */}
      <section className="diag-block">
        <h2 className="diag-heading">{copy.issuesTitle}</h2>
        <p className="diag-sub">{copy.issuesSubtitle}</p>
        <ol className="diag-issues">
          {issues.map((issue, i) => (
            <IssueItem key={issue.id} issue={issue} index={i} />
          ))}
        </ol>

        {unlockedIssues ? (
          <p role="status" className="diag-success">
            {DIAGNOSTICO.gate.success}
          </p>
        ) : (
          <LeadGate
            url={report.url}
            overall={report.overall}
            hiddenIssues={report.hiddenIssues}
            onUnlocked={onUnlocked}
          />
        )}
      </section>

      <div className="diag-end">
        <button type="button" className="plumas-link" onClick={onReset}>
          <RotateCcw className="h-4 w-4" aria-hidden />
          {copy.again}
        </button>
        <p className="diag-small">{DIAGNOSTICO.disclaimer}</p>
      </div>
    </div>
  );
};
