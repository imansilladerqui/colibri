// @vitest-environment jsdom
import "@/tests/setup-dom";
import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { CONTACTO, DIAGNOSTICO, HOTEL_LEAD_FORM } from "@/lib/constants";

// A fake Turnstile whose callbacks the tests fire by hand.
const widget = vi.hoisted(() => ({
  props: {} as Record<string, (...a: unknown[]) => void>,
  reset: vi.fn(),
}));
vi.mock("@marsidev/react-turnstile", async () => {
  const { useImperativeHandle } = await import("react");
  return {
    Turnstile: ({
      ref,
      ...props
    }: Record<string, () => void> & { ref: React.Ref<unknown> }) => {
      widget.props = props;
      useImperativeHandle(ref, () => ({ reset: widget.reset }));
      return <p>captcha</p>;
    },
  };
});
const actions = vi.hoisted(() => ({
  sendContactEmail: vi.fn(),
  requestFullReport: vi.fn(),
}));
vi.mock("@/app/actions/contact", () => actions);
vi.mock("@/app/actions/diagnostico", () => actions);

vi.stubEnv("NEXT_PUBLIC_TURNSTILE_SITE_KEY", "test-site-key");
const { HotelLeadForm } = await import("./hotel-lead-form");
const { LeadGate } = await import("@/components/diagnostico/lead-gate");
const { ContactSentence } =
  await import("@/components/plumas/contact-sentence");

const send = vi.fn();
const FORMS = [
  {
    name: "hotel lead",
    element: (
      <HotelLeadForm
        copy={{
          heading: "h",
          text: "t",
          submit: "Enviar",
          success: "Recibido",
          consent: "Acepto",
        }}
        send={send}
      />
    ),
    action: send,
    ok: { ok: true },
    fields: { "Nombre del hotel": "Hotel A", "Tu email": "a@hotel.com" },
    button: "Enviar",
    error: HOTEL_LEAD_FORM.errors.captcha_failed,
  },
  {
    name: "diagnosis lead",
    element: (
      <LeadGate
        url="https://bar.es/"
        overall={60}
        hiddenIssues={2}
        onUnlocked={vi.fn()}
      />
    ),
    action: actions.requestFullReport,
    ok: { ok: true, issues: [] },
    fields: { "Tu email": "a@bar.es" },
    button: "Ver informe completo",
    error: DIAGNOSTICO.gate.errors.captcha_failed,
  },
  {
    name: "contact",
    element: <ContactSentence />,
    action: actions.sendContactEmail,
    ok: { success: true },
    fields: { Nombre: "Ana", Email: "a@bar.es", Mensaje: "Una app" },
    button: "Enviar mensaje",
    error: CONTACTO.form.errorCaptcha,
  },
];

beforeEach(() => {
  vi.stubEnv("NEXT_PUBLIC_TURNSTILE_SITE_KEY", "test-site-key");
});

describe.each(FORMS)(
  "$name form with the anti-bot check",
  ({ element, action, ok, fields, button, error }) => {
    const submit = () =>
      userEvent.click(screen.getByRole("button", { name: button }));
    const start = async () => {
      action.mockReset().mockResolvedValue(ok);
      render(element);
      for (const [label, text] of Object.entries(fields))
        await userEvent.type(screen.getByLabelText(label), text);
      const consent = screen.queryByRole("checkbox");
      if (consent) await userEvent.click(consent);
    };

    it("does not send until the check passes, then sends its token", async () => {
      await start();
      await submit();
      expect(screen.getByText(error)).toBeInTheDocument();
      expect(action).not.toHaveBeenCalled();

      act(() => widget.props.onSuccess("tok"));
      await submit();
      expect(action).toHaveBeenCalledWith(
        expect.objectContaining({ turnstileToken: "tok" }),
      );
    });

    it.each(["onExpire", "onError"])(
      "asks for a new check after %s",
      async (event) => {
        await start();
        act(() => widget.props.onSuccess("old"));
        act(() => widget.props[event]());
        expect(widget.reset).toHaveBeenCalledOnce();
        await submit();
        expect(action).not.toHaveBeenCalled();
      },
    );
  },
);

describe("when the check cannot run", () => {
  it.each(["onUnsupported", "onTimeout"])(
    "the hotel form explains how to go on (%s)",
    async (event) => {
      render(FORMS[0].element);
      act(() => widget.props[event]());
      await userEvent.type(screen.getByLabelText("Nombre del hotel"), "A");
      await userEvent.type(screen.getByLabelText("Tu email"), "a@hotel.com");
      await userEvent.click(screen.getByRole("checkbox"));
      await userEvent.click(screen.getByRole("button", { name: "Enviar" }));
      expect(screen.getByRole("alert")).toHaveTextContent(/instagram/i);
    },
  );

  it("the contact form waits to load it while it is far away", () => {
    const { rerender } = render(<ContactSentence captcha={false} />);
    expect(screen.queryByText("captcha")).not.toBeInTheDocument();
    rerender(<ContactSentence captcha />);
    expect(screen.getByText("captcha")).toBeInTheDocument();
  });

  it("the page still works without a site key", () => {
    vi.stubEnv("NEXT_PUBLIC_TURNSTILE_SITE_KEY", "");
    render(FORMS[0].element);
    expect(screen.queryByText("captcha")).not.toBeInTheDocument();
  });
});
