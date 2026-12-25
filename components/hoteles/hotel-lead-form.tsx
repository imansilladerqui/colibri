"use client";

import { useLayoutEffect, useRef, useState } from "react";
import { ArrowRight, Loader2 } from "lucide-react";
import { CAPTCHA, HOTEL_LEAD_FORM as F } from "@/lib/constants";
import { TurnstileField } from "@/components/ui/turnstile-field";

const turnstileEnabled = Boolean(
  process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY?.trim(),
);

type InvalidField = keyof typeof F.fieldErrors;

export type HotelLeadError = keyof typeof F.errors;

export type HotelLeadFields = {
  hotel: string;
  email: string;
  name: string;
  phone: string;
  consent: boolean;
  /** Honeypot. */
  company: string;
  formStartedAt: number;
  turnstileToken?: string;
};

export type HotelLeadResult =
  | { ok: true }
  | { ok: false; error: HotelLeadError };

type Props = {
  copy: {
    heading: string;
    text: string;
    submit: string;
    success: string;
    consent: string;
  };
  defaultHotel?: string;
  send: (fields: HotelLeadFields) => Promise<HotelLeadResult>;
  onStart?: () => void;
  onSuccess?: () => void;
  onError?: (error: HotelLeadError) => void;
  footer?: React.ReactNode;
};

/**
 * Contact form of the hotel tools: hotel, email, optional name and phone,
 * consent, honeypot and Turnstile. `send` is the tool's server action.
 */
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const HotelLeadForm = ({
  copy,
  defaultHotel = "",
  send,
  onStart,
  onSuccess,
  onError,
  footer,
}: Props) => {
  const [hotel, setHotel] = useState(defaultHotel);
  const [email, setEmail] = useState("");
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [consent, setConsent] = useState(false);
  const [company, setCompany] = useState("");
  const [token, setToken] = useState<string | null>(null);
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<HotelLeadError | null>(null);
  const [invalid, setInvalid] = useState<InvalidField[]>([]);
  const formRef = useRef<HTMLFormElement>(null);
  const [captchaDown, setCaptchaDown] = useState(false);
  const startedAt = useRef(0);
  const startTracked = useRef(false);

  useLayoutEffect(() => {
    startedAt.current = Date.now();
  }, []);

  const onFirstInput = () => {
    if (startTracked.current) return;
    startTracked.current = true;
    onStart?.();
  };

  const focusField = (id: string) =>
    formRef.current?.querySelector<HTMLElement>(`#${id}`)?.focus();

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const wrong: InvalidField[] = [];
    if (!hotel.trim()) wrong.push("hotel");
    if (!EMAIL_PATTERN.test(email.trim())) wrong.push("email");
    setInvalid(wrong);
    if (wrong.length > 0) {
      setError(null);
      focusField(`lead-${wrong[0]}`);
      return;
    }
    if (!consent) {
      setError("consent");
      focusField("lead-consent");
      return;
    }
    if (turnstileEnabled && !token) {
      setError("captcha_failed");
      return;
    }

    setSending(true);
    setError(null);
    const result = await send({
      hotel,
      email,
      name,
      phone,
      consent,
      company,
      formStartedAt: startedAt.current,
      turnstileToken: token ?? undefined,
    });
    setSending(false);
    setToken(null);

    if (result.ok) {
      onSuccess?.();
      setSent(true);
      return;
    }
    onError?.(result.error);
    setError(result.error);
  };

  const field = (
    id: string,
    label: string,
    props: React.InputHTMLAttributes<HTMLInputElement>,
    set: (v: string) => void,
    fieldError?: string | false,
  ) => (
    <div className="diag-field">
      <label htmlFor={id}>{label}</label>
      <input
        id={id}
        {...props}
        onChange={(e) => {
          onFirstInput();
          set(e.target.value);
        }}
        disabled={sending}
        aria-invalid={Boolean(fieldError)}
        aria-describedby={fieldError ? `${id}-error` : undefined}
      />
      {fieldError && (
        <p id={`${id}-error`} role="alert" className="diag-field-error">
          {fieldError}
        </p>
      )}
    </div>
  );

  return (
    <div className="calc-cta">
      <h2 className="diag-heading">{copy.heading}</h2>
      <p className="diag-sub">{copy.text}</p>

      {sent ? (
        <p role="status" className="calc-success">
          {copy.success}
        </p>
      ) : (
        <form
          ref={formRef}
          onSubmit={submit}
          className="diag-gate-form"
          noValidate
        >
          {field(
            "lead-hotel",
            F.hotelLabel,
            {
              value: hotel,
              placeholder: F.hotelPlaceholder,
              autoComplete: "organization",
              required: true,
            },
            setHotel,
            invalid.includes("hotel") && F.fieldErrors.hotel,
          )}
          {field(
            "lead-email",
            F.emailLabel,
            {
              value: email,
              type: "email",
              placeholder: F.emailPlaceholder,
              autoComplete: "email",
              required: true,
            },
            setEmail,
            invalid.includes("email") && F.fieldErrors.email,
          )}
          {field(
            "lead-name",
            F.nameLabel,
            {
              value: name,
              placeholder: F.namePlaceholder,
              autoComplete: "given-name",
            },
            setName,
          )}
          {field(
            "lead-phone",
            F.phoneLabel,
            {
              value: phone,
              type: "tel",
              placeholder: F.phonePlaceholder,
              autoComplete: "tel",
            },
            setPhone,
          )}

          {/* Honeypot: hidden from people and assistive tech. */}
          <div
            className="absolute -left-[9999px] h-0 w-0 overflow-hidden"
            aria-hidden
          >
            <label htmlFor="lead-company">Empresa</label>
            <input
              id="lead-company"
              tabIndex={-1}
              autoComplete="off"
              value={company}
              onChange={(e) => setCompany(e.target.value)}
            />
          </div>

          <label className="diag-consent">
            <input
              id="lead-consent"
              type="checkbox"
              aria-invalid={error === "consent"}
              aria-describedby={error === "consent" ? "lead-error" : undefined}
              checked={consent}
              onChange={(e) => setConsent(e.target.checked)}
              className="accent-accent mt-1 h-4 w-4 shrink-0"
              disabled={sending}
            />
            <span>{copy.consent}</span>
          </label>

          {turnstileEnabled && (
            <div className="diag-wide">
              <TurnstileField
                onToken={(t) => {
                  setCaptchaDown(false);
                  setToken(t);
                }}
                onExpire={() => setToken(null)}
                onError={() => setToken(null)}
                onUnavailable={() => setCaptchaDown(true)}
              />
            </div>
          )}

          {error && (
            <p id="lead-error" role="alert" className="diag-error diag-wide">
              {error === "captcha_failed" && captchaDown
                ? CAPTCHA.unavailable
                : F.errors[error]}
            </p>
          )}

          <div className="diag-wide calc-submit-row">
            <button type="submit" className="diag-submit" disabled={sending}>
              {sending ? F.submitting : copy.submit}
              {sending ? (
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
              ) : (
                <ArrowRight className="h-4 w-4" aria-hidden />
              )}
            </button>
          </div>
        </form>
      )}

      {footer}
    </div>
  );
};
