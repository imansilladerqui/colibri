// @vitest-environment jsdom
import "@/tests/setup-dom";
import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

// A fake Turnstile whose callbacks the tests fire by hand.
const widget = vi.hoisted(() => ({
  props: {} as Record<string, ((...a: unknown[]) => void) | undefined>,
}));
vi.mock("@marsidev/react-turnstile", () => ({
  Turnstile: (props: Record<string, (...a: unknown[]) => void>) => {
    widget.props = props;
    return null;
  },
}));

vi.stubEnv("NEXT_PUBLIC_TURNSTILE_SITE_KEY", "test-site-key");
const { UrlForm } = await import("@/components/diagnostico/url-form");
const { TURNSTILE_GIVE_UP_MS } =
  await import("@/components/ui/turnstile-field");

beforeEach(() => {
  // vitest.config unstubs env before each test.
  vi.stubEnv("NEXT_PUBLIC_TURNSTILE_SITE_KEY", "test-site-key");
  widget.props = {};
});

const type = (text: string) =>
  userEvent.type(screen.getByLabelText(/dirección de tu web/i), text);
const submit = () =>
  userEvent.click(screen.getByRole("button", { name: /analizar mi web/i }));

describe("UrlForm with the anti-bot check", () => {
  it("lets you click before the check ends and sends once it does", async () => {
    const onSubmit = vi.fn();
    render(<UrlForm busy={false} onSubmit={onSubmit} />);
    await type("hotel.com");
    await submit();

    expect(onSubmit).not.toHaveBeenCalled();
    expect(screen.getByRole("button", { name: /comprobando/i })).toBeDisabled();

    act(() => widget.props.onSuccess?.("tok"));
    expect(onSubmit).toHaveBeenCalledWith("hotel.com", "tok");
  });

  it("sends right away when the check already finished", async () => {
    const onSubmit = vi.fn();
    render(<UrlForm busy={false} onSubmit={onSubmit} />);
    act(() => widget.props.onSuccess?.("tok"));
    await type("hotel.com");
    await submit();
    expect(onSubmit).toHaveBeenCalledWith("hotel.com", "tok");
  });

  it("shows a visible error when the check can't run (e.g. Instagram)", async () => {
    render(<UrlForm busy={false} onSubmit={vi.fn()} />);
    await type("hotel.com");
    await submit();
    act(() => widget.props.onUnsupported?.());

    expect(screen.getByRole("alert")).toHaveTextContent(/instagram/i);
    expect(
      screen.getByRole("button", { name: /analizar mi web/i }),
    ).toBeEnabled();
  });

  it("gives up waiting after a while", () => {
    vi.useFakeTimers();
    render(<UrlForm busy={false} onSubmit={vi.fn()} />);
    act(() => vi.advanceTimersByTime(TURNSTILE_GIVE_UP_MS + 1));
    expect(screen.getByRole("alert")).toHaveTextContent(/no eres un robot/i);
    vi.useRealTimers();
  });

  it("tries the check again when you click after an error", async () => {
    const onSubmit = vi.fn();
    render(<UrlForm busy={false} onSubmit={onSubmit} />);
    act(() => widget.props.onError?.());
    await type("hotel.com");
    await submit();

    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    act(() => widget.props.onSuccess?.("tok2"));
    expect(onSubmit).toHaveBeenCalledWith("hotel.com", "tok2");
  });
});
