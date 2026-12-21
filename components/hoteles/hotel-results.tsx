"use client";

import { RotateCcw } from "lucide-react";
import { requestHotelReview } from "@/app/actions/hotel-diagnostico";
import {
  trackHotelLeadError,
  trackHotelLeadStart,
  trackHotelLeadSuccess,
} from "@/lib/analytics/gtm";
import { DIAGNOSTICO_HOTEL as D } from "@/lib/constants";
import type { HotelReport } from "@/lib/hoteles/analyze";
import { type CheckStatus, type HotelCheck } from "@/lib/hoteles/checks";
import { pad } from "@/lib/utils";
import { HotelLeadForm } from "@/components/hoteles/hotel-lead-form";

const SEVERITY: Record<CheckStatus, number> = {
  bad: 0,
  warn: 1,
  unknown: 2,
  ok: 3,
};

/** Worst first; checks keep their importance order within each status. */
export const byUrgency = (checks: HotelCheck[]) =>
  checks
    .map((check, i) => ({ check, i }))
    .sort(
      (a, b) =>
        SEVERITY[a.check.status] - SEVERITY[b.check.status] || a.i - b.i,
    )
    .map(({ check }) => check);

const count = (checks: HotelCheck[], status: CheckStatus) =>
  checks.filter((c) => c.status === status).length;

const Tally = ({ checks }: { checks: HotelCheck[] }) => {
  const bad = count(checks, "bad");
  const warn = count(checks, "warn");
  const ok = count(checks, "ok");
  const total = bad + warn + ok || 1;
  const parts = [
    { status: "bad", n: bad, label: D.results.tally.bad(bad) },
    { status: "warn", n: warn, label: D.results.tally.warn(warn) },
    { status: "ok", n: ok, label: D.results.tally.ok() },
  ] as const;

  return (
    <div
      className="hotel-tally"
      aria-label={D.results.tally.aria(bad, warn, ok)}
    >
      <div className="hotel-tally-bar" aria-hidden>
        {parts.map(
          (p) =>
            p.n > 0 && (
              <span
                key={p.status}
                data-status={p.status}
                style={{ flexGrow: p.n / total }}
              />
            ),
        )}
      </div>
      <ul className="hotel-tally-counts" aria-hidden>
        {parts.map((p) => (
          <li key={p.status} data-status={p.status}>
            <strong>{p.n}</strong> {p.label}
          </li>
        ))}
      </ul>
    </div>
  );
};

const Problem = ({ check, index }: { check: HotelCheck; index: number }) => {
  const copy = D.checks[check.id];
  return (
    <li
      className="hotel-problem"
      data-status={check.status}
      style={{ "--i": index } as React.CSSProperties}
    >
      <span className="hotel-problem-num" aria-hidden>
        {pad(index + 1)}
      </span>
      <div>
        <p className="hotel-check-meta">
          <span className="hotel-check-dot" aria-hidden />
          {D.results.status[check.status]}
        </p>
        <h3 className="hotel-problem-title">{copy.title}</h3>
        <p className="hotel-problem-finding">
          {copy[check.status](check.detail)}
        </p>
        <p className="hotel-problem-why">{copy.why}</p>
      </div>
    </li>
  );
};

const Fine = ({ check }: { check: HotelCheck }) => {
  const copy = D.checks[check.id];
  return (
    <li className="hotel-fine" data-status={check.status}>
      <span className="hotel-check-dot" aria-hidden />
      <div>
        <h3 className="hotel-fine-title">
          {copy.title}
          {check.status === "unknown" && (
            <span className="hotel-fine-tag">
              {" "}
              · {D.results.status.unknown}
            </span>
          )}
        </h3>
        <p className="hotel-fine-finding">{copy[check.status](check.detail)}</p>
      </div>
    </li>
  );
};

export const HotelResults = ({
  report,
  onReset,
}: {
  report: HotelReport;
  onReset: () => void;
}) => {
  const sorted = byUrgency(report.checks);
  const problems = sorted.filter(
    (c) => c.status === "bad" || c.status === "warn",
  );
  const fine = sorted.filter(
    (c) => c.status === "ok" || c.status === "unknown",
  );

  return (
    <div className="hotel-results">
      <section className="hotel-summary" data-rating={report.rating}>
        <p className="hotel-score">
          <span>{report.score}</span>
          <small>/100</small>
        </p>
        <div className="hotel-summary-text">
          <p className="plumas-eyebrow">
            {D.results.eyebrow} · {report.host}
          </p>
          <h2 className="hotel-rating">{D.results.ratings[report.rating]}</h2>
          <p className="diag-lead">{D.results.verdict[report.rating]}</p>
          <Tally checks={report.checks} />
        </div>
      </section>

      <section className="hotel-group">
        <h2 className="hotel-group-title">{D.results.problems}</h2>
        {problems.length > 0 ? (
          <ol className="hotel-problems">
            {problems.map((check, i) => (
              <Problem key={check.id} check={check} index={i} />
            ))}
          </ol>
        ) : (
          <p className="diag-lead">{D.results.problemsEmpty}</p>
        )}
      </section>

      {fine.length > 0 && (
        <section className="hotel-group">
          <h2 className="hotel-group-title">{D.results.fine}</h2>
          <ul className="hotel-fines">
            {fine.map((check) => (
              <Fine key={check.id} check={check} />
            ))}
          </ul>
        </section>
      )}

      <HotelLeadForm
        copy={D.lead}
        send={(fields) => requestHotelReview({ ...fields, url: report.url })}
        onStart={trackHotelLeadStart}
        onSuccess={() => trackHotelLeadSuccess(report.score)}
        onError={trackHotelLeadError}
      />

      <div className="diag-end">
        <button type="button" className="plumas-link" onClick={onReset}>
          <RotateCcw className="h-4 w-4" aria-hidden />
          {D.results.again}
        </button>
        <p className="diag-small">{D.disclaimer}</p>
      </div>
    </div>
  );
};
