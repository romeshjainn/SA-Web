import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { axe, toHaveNoViolations } from "jest-axe";
import { captureLogs } from "@/core/logging/testing";
import RootError from "@/app/error";
import ShellError from "@/app/(shell)/error";

expect.extend(toHaveNoViolations);

const CANARY = "CANARY-SECRET-7f3a";

function serverError(): Error & { digest: string } {
  return Object.assign(new Error(`db failed for password=${CANARY}`), { digest: "1234567890" });
}

describe("error boundaries (CR-10)", () => {
  it.each([
    ["root", RootError],
    ["shell", ShellError],
  ] as const)("%s boundary shows generic copy, never the error message", async (boundary, Boundary) => {
    const logs = captureLogs();
    try {
      const retry = jest.fn();
      const { container } = render(<Boundary error={serverError()} retry={retry} />);
      expect(screen.getByRole("alert")).toHaveTextContent("Something went wrong");
      expect(container.textContent).not.toContain(CANARY);
      expect(container.textContent).not.toContain("1234567890");

      await userEvent.click(screen.getByRole("button", { name: "Try again" }));
      expect(retry).toHaveBeenCalledTimes(1);

      // Only the boundary name and digest are logged — no message, no stack.
      expect(logs.records).toEqual([
        expect.objectContaining({ level: "error", event: "ui.error_boundary", context: { boundary, digest: "1234567890" } }),
      ]);
      expect(logs.text()).not.toContain(CANARY);
      expect(await axe(container)).toHaveNoViolations();
    } finally {
      logs.restore();
    }
  });

  it("handles non-Error throwables without crashing or logging them", () => {
    const logs = captureLogs();
    try {
      render(<ShellError error={CANARY} retry={() => {}} />);
      expect(screen.getByRole("alert")).toBeInTheDocument();
      expect(logs.text()).not.toContain(CANARY);
      expect(logs.records[0]?.context).toEqual({ boundary: "shell", digest: undefined });
    } finally {
      logs.restore();
    }
  });
});
