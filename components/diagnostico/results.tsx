"use client";

import {
  AlertTriangle,
  CheckCircle2,
  Gauge,
  RotateCcw,
  Scale,
  Users,
} from "lucide-react";
import { DIAGNOSTICO } from "@/lib/constants";
import { displayHost } from "@/lib/diagnostico/url";
import type { Issue, ReportPreview } from "@/lib/diagnostico/types";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { BookingCta } from "@/components/diagnostico/booking-cta";
import { LeadGate } from "@/components/diagnostico/lead-gate";
import { RATING_BG, ScoreRing } from "@/components/diagnostico/score";

const copy = DIAGNOSTICO.results;

const SEVERITY_STYLE: Record<Issue["severity"], string> = {
  alta: "bg-bad/10 text-bad",
  media: "bg-warn/10 text-warn",
  baja: "bg-foreground/[0.06] text-muted",
};

const AREA_ICON = {
  velocidad: Gauge,
  experiencia: Users,
  accesibilidad: Scale,
  seo: CheckCircle2,
} as const;

const IssueCard = ({ issue, index }: { issue: Issue; index: number }) => {
  const Icon = AREA_ICON[issue.area];
  return (
    <li className="bg-card border-border flex gap-4 rounded-2xl border p-5">
      <span className="font-display text-accent w-6 shrink-0 text-xl font-semibold tabular-nums">
        {index + 1}
      </span>
      <div className="min-w-0 flex-1">
        <div className="mb-2 flex flex-wrap items-center gap-2">
          <span
            className={cn(
              "rounded-full px-2.5 py-0.5 text-xs font-medium",
              SEVERITY_STYLE[issue.severity],
            )}
          >
            {copy.severity[issue.severity]}
          </span>
          <span className="text-muted flex items-center gap-1 text-xs">
            <Icon className="h-3.5 w-3.5" aria-hidden />
            {issue.area === "seo"
              ? "SEO"
              : issue.area[0].toUpperCase() + issue.area.slice(1)}
          </span>
        </div>
        <p className="text-foreground font-medium">{issue.business}</p>
        <p className="text-muted mt-1 text-sm">
          {issue.title}
          {issue.detail && (
            <span className="text-muted/80"> · {issue.detail}</span>
          )}
        </p>
      </div>
    </li>
  );
};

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

  return (
    <div className="mx-auto flex w-full max-w-4xl flex-col gap-10">
      {/* Overall */}
      <section className="gradient-border flex flex-col items-center gap-6 p-8 text-center md:flex-row md:p-10 md:text-left">
        <ScoreRing
          score={report.overall}
          rating={report.overallRating}
          size="lg"
          label={copy.overallLabel}
        />
        <div className="flex-1">
          <p className="text-eyebrow mb-2">
            {copy.eyebrow} · {copy.measuredOn}
          </p>
          <h2 className="font-display text-foreground text-3xl font-semibold tracking-tight break-all md:text-4xl">
            {host}
          </h2>
          <span
            className={cn(
              "mt-3 inline-block rounded-full px-3 py-1 text-sm font-medium",
              RATING_BG[report.overallRating],
            )}
          >
            {copy.ratings[report.overallRating]}
          </span>
          <p className="text-muted mt-3 text-base md:text-lg">
            {copy.verdict[report.overallRating]}
          </p>
        </div>
      </section>

      {/* Areas */}
      <section
        aria-label="Puntuación por área"
        className="grid gap-4 sm:grid-cols-2"
      >
        {report.areas.map((area) => (
          <article
            key={area.id}
            className="bg-card border-border flex items-center gap-4 rounded-2xl border p-5"
          >
            <ScoreRing
              score={area.score}
              rating={area.rating}
              label={area.label}
            />
            <div>
              <h3 className="text-foreground font-semibold">{area.label}</h3>
              <p className="text-muted mt-1 text-sm">{area.summary}</p>
            </div>
          </article>
        ))}
      </section>

      {/* Field data */}
      <section className="bg-surface rounded-3xl p-6 md:p-8">
        <h2 className="font-display text-foreground text-2xl font-semibold">
          {hasField ? copy.fieldTitle : copy.fieldEmptyTitle}
        </h2>
        {hasField ? (
          <>
            <p className="text-muted mt-1 text-sm">
              {report.field.source === "url"
                ? copy.fieldSourceUrl
                : copy.fieldSourceOrigin}
            </p>
            <dl className="mt-6 grid gap-4 sm:grid-cols-3">
              {report.field.metrics.map((m) => (
                <div key={m.id} className="bg-card rounded-2xl p-5">
                  <dt className="text-muted text-sm">{m.label}</dt>
                  <dd className="mt-2 flex items-baseline justify-between gap-2">
                    <span className="font-display text-foreground text-3xl font-semibold tabular-nums">
                      {m.display}
                    </span>
                    <span
                      className={cn(
                        "rounded-full px-2.5 py-0.5 text-xs font-medium",
                        RATING_BG[m.rating],
                      )}
                    >
                      {copy.ratings[m.rating]}
                    </span>
                  </dd>
                </div>
              ))}
            </dl>
          </>
        ) : (
          <p className="text-muted mt-2 max-w-2xl">{copy.fieldEmpty}</p>
        )}
      </section>

      {/* EAA */}
      <section
        className={cn(
          "flex gap-4 rounded-3xl border p-6 md:p-8",
          report.a11yFailures > 0
            ? "border-bad/30 bg-bad/[0.04]"
            : "border-border bg-card",
        )}
      >
        <AlertTriangle
          className={cn(
            "mt-1 h-6 w-6 shrink-0",
            report.a11yFailures > 0 ? "text-bad" : "text-good",
          )}
          aria-hidden
        />
        <div>
          <h2 className="font-display text-foreground text-xl font-semibold">
            {copy.eaaTitle}
          </h2>
          <p className="text-foreground mt-2">
            {copy.eaa(report.a11yFailures)}
          </p>
          {report.a11yFailures > 0 && (
            <p className="text-muted mt-2 text-xs">{copy.eaaNote}</p>
          )}
        </div>
      </section>

      {/* Issues */}
      <section>
        <h2 className="font-display text-foreground text-2xl font-semibold md:text-3xl">
          {copy.issuesTitle}
        </h2>
        <p className="text-muted mt-1">{copy.issuesSubtitle}</p>
        <ol className="mt-6 flex flex-col gap-3">
          {issues.map((issue, i) => (
            <IssueCard key={issue.id} issue={issue} index={i} />
          ))}
        </ol>

        {unlockedIssues ? (
          <p
            role="status"
            className="bg-good/10 text-good mt-6 rounded-2xl p-4 text-sm font-medium"
          >
            {DIAGNOSTICO.gate.success}
          </p>
        ) : (
          <div className="mt-6">
            <LeadGate
              url={report.url}
              overall={report.overall}
              hiddenIssues={report.hiddenIssues}
              onUnlocked={onUnlocked}
            />
          </div>
        )}
      </section>

      <BookingCta />

      <div className="flex flex-col items-center gap-4 text-center">
        <Button variant="secondary" onClick={onReset}>
          <RotateCcw className="h-4 w-4" aria-hidden />
          {copy.again}
        </Button>
        <p className="text-muted max-w-2xl text-xs">{DIAGNOSTICO.disclaimer}</p>
      </div>
    </div>
  );
};
