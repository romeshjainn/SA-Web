import { useEffect, type ReactNode } from "react";
import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { axe, toHaveNoViolations } from "jest-axe";
import type { Notifier, ToastInput } from "@/core/notifications/types";
import { Dialog, ToastProvider, useToast } from "@/design-system/overlays";
import { installDialogPolyfill } from "./dialog-polyfill";

expect.extend(toHaveNoViolations);
beforeAll(installDialogPolyfill);
beforeEach(() => jest.useFakeTimers());
afterEach(() => jest.useRealTimers());

let notifier: Notifier;
function Capture() {
  const n = useToast();
  useEffect(() => {
    notifier = n;
  }, [n]);
  return null;
}

function setup(children?: ReactNode) {
  return render(
    <ToastProvider>
      <Capture />
      {children}
    </ToastProvider>,
  );
}

function show(input: ToastInput): string {
  let id = "";
  act(() => {
    id = notifier.toast(input);
  });
  return id;
}

const region = () => screen.getByRole("region", { name: "Notifications" });
const live = (mode: "polite" | "assertive") => region().querySelector(`[aria-live="${mode}"]`) as HTMLElement;

describe("Toast system", () => {
  it("throws outside the provider", () => {
    jest.spyOn(console, "error").mockImplementation(() => {});
    expect(() => render(<Capture />)).toThrow(/ToastProvider/);
    jest.mocked(console.error).mockRestore();
  });

  it("renders into a labelled region and announces politely", () => {
    setup();
    show({ title: "Copied", description: "Clears in 30 seconds", tone: "success" });
    expect(within(region()).getByRole("listitem")).toHaveTextContent("Copied");
    expect(live("polite")).toHaveTextContent("Copied. Clears in 30 seconds");
    expect(live("assertive")).toBeEmptyDOMElement();
  });

  it("announces danger assertively", () => {
    setup();
    show({ title: "Sync failed", tone: "danger" });
    expect(live("assertive")).toHaveTextContent("Sync failed");
    expect(live("polite")).toBeEmptyDOMElement();
  });

  it("auto-dismisses after 5s by default; duration 0 is sticky", () => {
    setup();
    show({ title: "Saved" });
    show({ title: "Offline", duration: 0 });
    act(() => jest.advanceTimersByTime(4999));
    expect(screen.getByText("Saved", { selector: "li p" })).toBeInTheDocument();
    act(() => jest.advanceTimersByTime(1));
    expect(screen.queryByText("Saved", { selector: "li p" })).not.toBeInTheDocument();
    act(() => jest.advanceTimersByTime(60_000));
    expect(screen.getByText("Offline", { selector: "li p" })).toBeInTheDocument();
  });

  it("pauses while hovered and resumes with the remaining time", () => {
    setup();
    show({ title: "Saved" });
    act(() => jest.advanceTimersByTime(3000));
    const list = within(region()).getByRole("list");
    fireEvent.pointerEnter(list);
    act(() => jest.advanceTimersByTime(10_000));
    expect(screen.getByText("Saved", { selector: "li p" })).toBeInTheDocument();
    fireEvent.pointerLeave(list);
    act(() => jest.advanceTimersByTime(1999));
    expect(screen.getByText("Saved", { selector: "li p" })).toBeInTheDocument();
    act(() => jest.advanceTimersByTime(1));
    expect(screen.queryByText("Saved", { selector: "li p" })).not.toBeInTheDocument();
  });

  it("pauses while focus is inside the region", () => {
    setup();
    show({ title: "Saved" });
    const dismiss = screen.getByRole("button", { name: "Dismiss notification" });
    act(() => dismiss.focus());
    act(() => jest.advanceTimersByTime(20_000));
    expect(screen.getByText("Saved", { selector: "li p" })).toBeInTheDocument();
  });

  it("runs the action then dismisses; the dismiss button and notifier.dismiss remove toasts", () => {
    setup();
    const run = jest.fn();
    show({ title: "Card archived", action: { label: "Undo", run } });
    fireEvent.click(screen.getByRole("button", { name: "Undo" }));
    expect(run).toHaveBeenCalledTimes(1);
    expect(screen.queryByText("Card archived", { selector: "li p" })).not.toBeInTheDocument();

    show({ title: "One", duration: 0 });
    const two = show({ title: "Two", duration: 0 });
    fireEvent.click(within(screen.getByText("One", { selector: "li p" }).closest("li")!).getByRole("button"));
    expect(screen.queryByText("One", { selector: "li p" })).not.toBeInTheDocument();
    act(() => notifier.dismiss(two));
    expect(screen.queryByText("Two", { selector: "li p" })).not.toBeInTheDocument();
  });

  it("shows at most 3, dropping the oldest", () => {
    setup();
    ["A", "B", "C", "D"].forEach((t) => show({ title: t, duration: 0 }));
    const items = within(region()).getAllByRole("listitem");
    expect(items.map((li) => li.textContent?.slice(0, 1))).toEqual(["B", "C", "D"]);
  });

  it("moves into the top modal dialog so it stays reachable", () => {
    setup(
      <Dialog open onOpenChange={() => {}}>
        <Dialog.Content>
          <Dialog.Title>Card</Dialog.Title>
        </Dialog.Content>
      </Dialog>,
    );
    expect(screen.getByRole("dialog")).toContainElement(region());
  });

  it("has no axe violations", async () => {
    jest.useRealTimers();
    setup();
    show({ title: "Copied", tone: "success", action: { label: "Undo", run: () => {} }, duration: 0 });
    show({ title: "Sync failed", tone: "danger", duration: 0 });
    expect(await axe(document.body)).toHaveNoViolations();
  });
});
