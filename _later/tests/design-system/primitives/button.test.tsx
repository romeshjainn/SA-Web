import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { axe, toHaveNoViolations } from "jest-axe";
import { Button, IconButton } from "@/design-system/primitives";
import { PlusIcon, TrashIcon } from "@/design-system/icons";

expect.extend(toHaveNoViolations);

describe("Button", () => {
  it.each(["primary", "secondary", "ghost", "danger"] as const)("renders the %s variant as a type=button", (variant) => {
    render(<Button variant={variant}>Save</Button>);
    const button = screen.getByRole("button", { name: "Save" });
    expect(button).toHaveAttribute("type", "button");
    expect(button.className).toMatch(/rounded-md/);
  });

  it("uses ≥ 44px heights for md and lg, and grows sm on coarse pointers", () => {
    render(
      <>
        <Button size="sm">S</Button>
        <Button size="md">M</Button>
        <Button size="lg">L</Button>
      </>,
    );
    expect(screen.getByRole("button", { name: "S" }).className).toContain("pointer-coarse:h-touch");
    expect(screen.getByRole("button", { name: "M" }).className).toContain("h-touch");
    expect(screen.getByRole("button", { name: "L" }).className).toContain("h-12");
  });

  it("calls onClick when enabled", async () => {
    const user = userEvent.setup();
    const onClick = jest.fn();
    render(<Button onClick={onClick}>Go</Button>);
    await user.click(screen.getByRole("button", { name: "Go" }));
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it("does not fire when disabled", async () => {
    const user = userEvent.setup();
    const onClick = jest.fn();
    render(
      <Button disabled onClick={onClick}>
        Go
      </Button>,
    );
    await user.click(screen.getByRole("button", { name: "Go" }));
    expect(onClick).not.toHaveBeenCalled();
  });

  it("loading: shows a spinner, sets aria-busy, stays focusable and ignores clicks", async () => {
    const user = userEvent.setup();
    const onClick = jest.fn();
    render(
      <Button loading onClick={onClick} leadingIcon={<PlusIcon data-testid="lead" />}>
        Saving…
      </Button>,
    );
    const button = screen.getByRole("button", { name: "Saving…" });
    expect(button).toHaveAttribute("aria-busy", "true");
    expect(button).toHaveAttribute("aria-disabled", "true");
    expect(button).not.toBeDisabled();
    expect(screen.queryByTestId("lead")).not.toBeInTheDocument();
    expect(button.querySelector("svg.animate-spin")).not.toBeNull();
    await user.click(button);
    expect(onClick).not.toHaveBeenCalled();
    button.focus();
    expect(button).toHaveFocus();
  });

  it("renders leading and trailing icons hidden from AT", () => {
    render(
      <Button leadingIcon={<PlusIcon />} trailingIcon={<TrashIcon />}>
        Add
      </Button>,
    );
    const svgs = screen.getByRole("button", { name: "Add" }).querySelectorAll("svg");
    expect(svgs).toHaveLength(2);
    svgs.forEach((svg) => expect(svg).toHaveAttribute("aria-hidden", "true"));
  });

  it("renders a link styled as a button when href is given", () => {
    render(
      <Button href="/vault" variant="secondary">
        Open vault
      </Button>,
    );
    const link = screen.getByRole("link", { name: "Open vault" });
    expect(link).toHaveAttribute("href", "/vault");
    expect(link.className).toContain("border-border-strong");
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
  });

  it("has no axe violations", async () => {
    const { container } = render(
      <div>
        <Button>Primary</Button>
        <Button variant="danger">Delete</Button>
        <Button loading>Saving…</Button>
        <Button href="/x">Link</Button>
      </div>,
    );
    expect(await axe(container)).toHaveNoViolations();
  });
});

describe("IconButton", () => {
  it("requires and applies an accessible label with a 44×44 target", async () => {
    const user = userEvent.setup();
    const onClick = jest.fn();
    render(<IconButton label="Add item" icon={<PlusIcon />} onClick={onClick} />);
    const button = screen.getByRole("button", { name: "Add item" });
    expect(button.className).toContain("size-touch");
    await user.click(button);
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it("has no axe violations", async () => {
    const { container } = render(<IconButton label="Delete" variant="danger" icon={<TrashIcon />} />);
    expect(await axe(container)).toHaveNoViolations();
  });
});
