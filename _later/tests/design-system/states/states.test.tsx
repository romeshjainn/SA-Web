import { fireEvent, render, screen } from "@testing-library/react";
import { axe, toHaveNoViolations } from "jest-axe";
import type { ReactElement } from "react";
import type { UiState, UiStatus } from "@/core/state/ui-state";
import type { SyncStatus } from "@/core/sync/types";
import {
  ConflictNotice,
  EmptyState,
  ErrorState,
  LoadingState,
  LockedState,
  OfflineBanner,
  PartialFailureNotice,
  SaveIndicator,
  SessionExpiredState,
  StateView,
  SuccessState,
  SyncStatusPill,
  UnauthorizedState,
  ValidationSummary,
} from "@/design-system/states";

expect.extend(toHaveNoViolations);

async function expectAxeClean(ui: ReactElement) {
  const { container } = render(ui);
  expect(await axe(container)).toHaveNoViolations();
}

describe("individual state components", () => {
  it("LoadingState: spinner is a busy status with a label", async () => {
    render(<LoadingState />);
    const status = screen.getByRole("status");
    expect(status).toHaveAttribute("aria-busy", "true");
    expect(status).toHaveTextContent("Loading…");
  });

  it("LoadingState: skeleton slot is hidden from AT, label kept", () => {
    render(
      <LoadingState label="Loading passwords">
        <div data-testid="skeleton" />
      </LoadingState>,
    );
    expect(screen.getByRole("status")).toHaveTextContent("Loading passwords");
    expect(screen.getByTestId("skeleton").parentElement).toHaveAttribute("aria-hidden", "true");
  });

  it("EmptyState: heading, description, one action", () => {
    render(
      <EmptyState
        title="No passwords yet"
        description="Add one and it stays encrypted on this device."
        action={<button type="button">Add a password</button>}
      />,
    );
    expect(screen.getByRole("heading", { level: 2, name: "No passwords yet" })).toBeInTheDocument();
    expect(screen.getAllByRole("button")).toHaveLength(1);
  });

  it("ErrorState: alert with safe message and working Retry", () => {
    const retry = jest.fn();
    render(<ErrorState message="We couldn't load your cards." onRetry={retry} />);
    expect(screen.getByRole("alert")).toHaveTextContent("We couldn't load your cards.");
    fireEvent.click(screen.getByRole("button", { name: "Try again" }));
    expect(retry).toHaveBeenCalledTimes(1);
  });

  it("ErrorState without onRetry renders no button", () => {
    render(<ErrorState />);
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
  });

  it("SuccessState is a status", () => {
    render(<SuccessState title="Vault exported" />);
    expect(screen.getByRole("status")).toHaveTextContent("Vault exported");
  });

  it("SaveIndicator: live region persists across states, text only, no emoji", () => {
    const { rerender } = render(<SaveIndicator status="idle" />);
    const region = screen.getByRole("status");
    expect(region).toHaveAttribute("aria-live", "polite");
    expect(region).toHaveTextContent("");
    rerender(<SaveIndicator status="saving" />);
    expect(screen.getByRole("status")).toBe(region);
    expect(region).toHaveTextContent("Saving…");
    rerender(<SaveIndicator status="saved" />);
    expect(region).toHaveTextContent("Saved");
    expect(region.textContent).not.toMatch(/\p{Extended_Pictographic}/u);
    rerender(<SaveIndicator status="failed" />);
    expect(region).toHaveTextContent("Not saved");
  });

  it("OfflineBanner: reassuring copy with pending count", () => {
    render(<OfflineBanner pending={2} />);
    expect(screen.getByRole("status")).toHaveTextContent("You're offline");
    expect(screen.getByRole("status")).toHaveTextContent("2 changes are saved on this device");
  });

  it.each<[SyncStatus, number, string]>([
    ["online", 0, "Synced"],
    ["offline", 0, "Offline"],
    ["offline", 4, "Offline · 4 waiting"],
    ["pending", 3, "3 waiting to sync"],
    ["pending", 0, "Syncing…"],
    ["failed", 0, "Sync failed"],
    ["conflict", 0, "Needs review"],
    ["partial", 0, "Partly synced"],
  ])("SyncStatusPill %s (%i pending) → %s", (status, pending, label) => {
    render(<SyncStatusPill status={status} pending={pending} />);
    expect(screen.getByRole("status")).toHaveTextContent(label);
  });

  it("PartialFailureNotice: count copy (singular/plural) + Review", () => {
    const review = jest.fn();
    const { rerender } = render(<PartialFailureNotice failed={3} onReview={review} />);
    expect(screen.getByRole("status")).toHaveTextContent("3 items couldn't sync");
    fireEvent.click(screen.getByRole("button", { name: "Review" }));
    expect(review).toHaveBeenCalled();
    rerender(<PartialFailureNotice failed={1} />);
    expect(screen.getByRole("status")).toHaveTextContent("1 item couldn't sync");
  });

  it("ConflictNotice: both versions kept + Review", () => {
    render(<ConflictNotice onReview={() => {}} />);
    expect(screen.getByRole("status")).toHaveTextContent("We kept both versions");
    expect(screen.getByRole("button", { name: "Review" })).toBeInTheDocument();
  });

  it("ValidationSummary: focused on show, links focus fields by id", () => {
    render(
      <>
        <ValidationSummary
          issues={[
            { path: "title", message: "Enter a title" },
            { path: "url", message: "Enter a web address like example.com" },
          ]}
          getFieldId={(path) => `field-${path}`}
        />
        <input id="field-title" aria-label="Title" />
        <input id="field-url" aria-label="Web address" />
      </>,
    );
    const summary = screen.getByRole("alert");
    expect(summary).toHaveFocus();
    expect(summary).toHaveAccessibleName("Check 2 fields");
    const link = screen.getByRole("link", { name: "Enter a web address like example.com" });
    expect(link).toHaveAttribute("href", "#field-url");
    fireEvent.click(link);
    expect(screen.getByLabelText("Web address")).toHaveFocus();
  });

  it("ValidationSummary renders nothing without issues", () => {
    const { container } = render(<ValidationSummary issues={[]} />);
    expect(container).toBeEmptyDOMElement();
  });

  it("UnauthorizedState / SessionExpiredState / LockedState copy and actions", () => {
    const signIn = jest.fn();
    const unlock = jest.fn();
    render(
      <>
        <UnauthorizedState level={3} />
        <SessionExpiredState onSignIn={signIn} level={3} />
        <LockedState onUnlock={unlock} level={3} />
      </>,
    );
    expect(screen.getByRole("heading", { name: "You don't have access to this" })).toBeInTheDocument();
    expect(screen.getByText("Your session ended.")).toBeInTheDocument();
    expect(screen.getByText("Sign in again to continue.")).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Locked." })).toBeInTheDocument();
    expect(screen.getByText("Your vault is encrypted on this device.")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Sign in again" }));
    fireEvent.click(screen.getByRole("button", { name: "Unlock" }));
    expect(signIn).toHaveBeenCalled();
    expect(unlock).toHaveBeenCalled();
  });

  it.each<[string, ReactElement]>([
    ["LoadingState", <LoadingState key="l" />],
    ["EmptyState", <EmptyState key="e" title="Nothing here yet" action={<button type="button">Add</button>} />],
    ["ErrorState", <ErrorState key="x" onRetry={() => {}} />],
    ["SuccessState", <SuccessState key="s" title="Done" />],
    ["SaveIndicator", <SaveIndicator key="si" status="saved" />],
    ["OfflineBanner", <OfflineBanner key="o" />],
    ["SyncStatusPill", <SyncStatusPill key="p" status="conflict" />],
    ["PartialFailureNotice", <PartialFailureNotice key="pf" failed={2} onReview={() => {}} />],
    ["ConflictNotice", <ConflictNotice key="c" onReview={() => {}} />],
    [
      "ValidationSummary",
      <div key="v">
        <ValidationSummary issues={[{ path: "f", message: "Enter a name" }]} />
        <input id="f" aria-label="Name" />
      </div>,
    ],
    ["UnauthorizedState", <UnauthorizedState key="u" />],
    ["SessionExpiredState", <SessionExpiredState key="se" onSignIn={() => {}} />],
    ["LockedState", <LockedState key="lk" onUnlock={() => {}} />],
  ])("%s has no axe violations", async (_name, ui) => {
    await expectAxeClean(ui);
  });
});

describe("StateView", () => {
  type Item = { names: string[] };
  const data: Item = { names: ["Alpha", "Beta"] };
  const renderData = (d: Item) => <ul aria-label="Items">{d.names.map((n) => <li key={n}>{n}</li>)}</ul>;

  const cases: [UiState<Item>, (utils: typeof screen) => void][] = [
    [{ status: "idle" }, (s) => expect(s.queryByRole("status")).not.toBeInTheDocument()],
    [{ status: "loading" }, (s) => expect(s.getByRole("status")).toHaveAttribute("aria-busy", "true")],
    [{ status: "empty" }, (s) => expect(s.getByRole("heading", { name: "Nothing here yet" })).toBeInTheDocument()],
    [{ status: "success", data }, (s) => expect(s.getByRole("list", { name: "Items" })).toBeInTheDocument()],
    [{ status: "saving" }, (s) => expect(s.getByRole("status")).toHaveTextContent("Saving…")],
    [{ status: "saved" }, (s) => expect(s.getByRole("status")).toHaveTextContent("Saved")],
    [{ status: "offline" }, (s) => expect(s.getByRole("status")).toHaveTextContent("You're offline")],
    [{ status: "pending_sync" }, (s) => expect(s.getByRole("status")).toHaveTextContent("Syncing…")],
    [{ status: "error", message: "We couldn't load this." }, (s) => expect(s.getByRole("alert")).toHaveTextContent("We couldn't load this.")],
    [{ status: "sync_failed", message: "Check your connection." }, (s) => expect(s.getByRole("alert")).toHaveTextContent("Couldn't sync")],
    [{ status: "unauthorized", message: "x" }, (s) => expect(s.getByRole("alert")).toHaveTextContent("You don't have access to this")],
    [{ status: "session_expired", message: "x" }, (s) => expect(s.getByRole("alert")).toHaveTextContent("Your session ended.")],
    [
      { status: "partial_failure", data, failed: 3, message: "The rest is saved." },
      (s) => {
        expect(s.getByRole("status")).toHaveTextContent("3 items couldn't sync");
        expect(s.getByRole("list", { name: "Items" })).toBeInTheDocument();
      },
    ],
    [{ status: "conflict", message: "Kept both versions of Bank login." }, (s) => expect(s.getByRole("status")).toHaveTextContent("Changed on another device")],
    [{ status: "validation_error", issues: [{ path: "name", message: "Enter a name" }] }, (s) => expect(s.getByRole("link", { name: "Enter a name" })).toBeInTheDocument()],
  ];

  it("covers every UiStatus", () => {
    const all: UiStatus[] = [
      "idle", "loading", "empty", "error", "success", "saving", "saved", "offline", "pending_sync",
      "sync_failed", "partial_failure", "conflict", "validation_error", "unauthorized", "session_expired",
    ];
    expect(new Set(cases.map(([state]) => state.status))).toEqual(new Set(all));
  });

  it.each(cases)("renders %o", (state, check) => {
    render(<StateView state={state}>{renderData}</StateView>);
    check(screen);
  });

  it("passes retry through to Try again / Sign in again", () => {
    const retry = jest.fn();
    const { rerender } = render(<StateView<Item> state={{ status: "error", message: "Nope", retry }}>{renderData}</StateView>);
    fireEvent.click(screen.getByRole("button", { name: "Try again" }));
    rerender(<StateView<Item> state={{ status: "session_expired", message: "x", retry }}>{renderData}</StateView>);
    fireEvent.click(screen.getByRole("button", { name: "Sign in again" }));
    expect(retry).toHaveBeenCalledTimes(2);
  });

  it("per-status views override the defaults with a typed state", () => {
    render(
      <StateView<Item>
        state={{ status: "conflict", message: "Bank login changed" }}
        views={{
          empty: () => <p>custom empty</p>,
          conflict: (s) => <ConflictNotice message={s.message} onReview={() => {}} />,
        }}
      >
        {renderData}
      </StateView>,
    );
    expect(screen.getByRole("status")).toHaveTextContent("Bank login changed");
    expect(screen.getByRole("button", { name: "Review" })).toBeInTheDocument();
  });
});
