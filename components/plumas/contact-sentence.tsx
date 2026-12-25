"use client";

import { useLayoutEffect, useRef, useState } from "react";
import { useForm } from "react-hook-form";
import { ArrowRight, Loader2 } from "lucide-react";
import { sendContactEmail } from "@/app/actions/contact";
import {
  trackContactFormError,
  trackContactFormStart,
  trackContactFormSubmit,
  trackContactFormSuccess,
} from "@/lib/analytics/gtm";
import { CONTACTO } from "@/lib/constants";
import { TurnstileField } from "@/components/ui/turnstile-field";

type ContactFormValues = {
  name: string;
  email: string;
  message: string;
  company: string;
};

const turnstileEnabled = Boolean(
  process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY?.trim(),
);

const S = CONTACTO.sentence;
const ERROR_ID = "contact-error";

/**
 * The contact form as a sentence to complete, sent with `sendContactEmail`.
 * `aside` sits on the line of the send button (e.g. the contact icons).
 * `captcha` loads the Turnstile check; pass false while the form is far away.
 */
export const ContactSentence = ({
  aside,
  captcha = true,
}: {
  aside?: React.ReactNode;
  captcha?: boolean;
}) => {
  const [status, setStatus] = useState<
    "idle" | "sending" | "success" | "error"
  >("idle");
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [turnstileToken, setTurnstileToken] = useState<string | null>(null);
  const formStartedAt = useRef(0);
  const formStartTracked = useRef(false);

  useLayoutEffect(() => {
    formStartedAt.current = Date.now();
  }, []);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<ContactFormValues>();

  const submit = async ({ company, ...data }: ContactFormValues) => {
    if (turnstileEnabled && !turnstileToken) {
      setStatus("error");
      setStatusMessage(CONTACTO.form.errorCaptcha);
      trackContactFormError("captcha_required");
      return;
    }

    setStatus("sending");
    setStatusMessage(null);
    trackContactFormSubmit();

    const result = await sendContactEmail({
      ...data,
      company,
      formStartedAt: formStartedAt.current,
      turnstileToken: turnstileToken ?? undefined,
    });

    if (result.success) {
      setStatus("success");
      setStatusMessage(CONTACTO.form.success);
      trackContactFormSuccess();
      reset();
      setTurnstileToken(null);
      return;
    }

    setStatus("error");
    trackContactFormError(result.error);
    const messages = {
      not_configured: CONTACTO.form.errorNotConfigured,
      invalid: CONTACTO.form.errorInvalid,
      blocked: CONTACTO.form.errorSend,
      captcha_failed: CONTACTO.form.errorCaptcha,
      testing_sender_restricted: CONTACTO.form.errorTestingSender,
      send_failed: CONTACTO.form.errorSend,
    };
    setStatusMessage(messages[result.error]);
  };

  if (status === "success") {
    return (
      <>
        <p role="status" className="plumas-sentence">
          {statusMessage}
        </p>
        {aside && <div className="plumas-send-row">{aside}</div>}
      </>
    );
  }

  const sending = status === "sending";
  const describe = (field: keyof ContactFormValues) => ({
    "aria-invalid": Boolean(errors[field]),
    "aria-describedby": errors[field] ? ERROR_ID : undefined,
  });
  const firstError =
    errors.name?.message ?? errors.email?.message ?? errors.message?.message;

  return (
    <form
      className="plumas-sentence"
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        void handleSubmit(submit)(event);
      }}
      onFocusCapture={() => {
        if (formStartTracked.current) return;
        formStartTracked.current = true;
        trackContactFormStart();
      }}
    >
      {S.hello}{" "}
      <label>
        <span className="sr-only">{CONTACTO.form.name}</span>
        <input
          type="text"
          autoComplete="name"
          placeholder={S.namePlaceholder}
          size={10}
          disabled={sending}
          {...describe("name")}
          {...register("name", { required: CONTACTO.form.nameRequired })}
        />
      </label>
      {S.email}{" "}
      <label>
        <span className="sr-only">{CONTACTO.form.email}</span>
        <input
          type="email"
          autoComplete="email"
          placeholder={S.emailPlaceholder}
          size={14}
          disabled={sending}
          {...describe("email")}
          {...register("email", {
            required: CONTACTO.form.emailRequired,
            pattern: {
              value: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
              message: CONTACTO.form.emailInvalid,
            },
          })}
        />
      </label>{" "}
      {S.project}{" "}
      <label className="plumas-sentence-wide">
        <span className="sr-only">{CONTACTO.form.message}</span>
        <textarea
          rows={1}
          placeholder={S.projectPlaceholder}
          disabled={sending}
          {...describe("message")}
          {...register("message", {
            required: CONTACTO.form.messageRequired,
          })}
        />
      </label>
      <input
        type="text"
        tabIndex={-1}
        autoComplete="off"
        aria-hidden
        className="pointer-events-none absolute -left-[9999px] h-0 w-0 opacity-0"
        {...register("company")}
      />
      {turnstileEnabled && captcha && (
        <span className="plumas-sentence-wide">
          <TurnstileField
            onToken={setTurnstileToken}
            onExpire={() => setTurnstileToken(null)}
            onError={() => setTurnstileToken(null)}
          />
        </span>
      )}
      {(firstError || (status === "error" && statusMessage)) && (
        <span id={ERROR_ID} role="status" className="plumas-sentence-error">
          {firstError ?? statusMessage}
        </span>
      )}
      <div className="plumas-send-row">
        <button type="submit" className="plumas-send" disabled={sending}>
          {sending ? CONTACTO.form.sending : CONTACTO.form.send}
          {sending ? (
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
          ) : (
            <ArrowRight className="h-4 w-4" aria-hidden />
          )}
        </button>
        {aside}
      </div>
    </form>
  );
};
