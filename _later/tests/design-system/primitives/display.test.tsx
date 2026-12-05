import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { axe, toHaveNoViolations } from "jest-axe";
import {
  Avatar,
  Badge,
  Card,
  Divider,
  Kbd,
  ListRow,
  Monogram,
  MoneyText,
  PaymentCard,
  SecretText,
  Skeleton,
  Spinner,
  VisuallyHidden,
  formatMoney,
  initials,
  tintIndex,
} from "@/design-system/primitives";
import { ChevronRightIcon, KeyIcon } from "@/design-system/icons";
import type { CardNetwork } from "@/design-system/primitives";

expect.extend(toHaveNoViolations);

describe("Badge", () => {
  it.each([
    ["neutral", "bg-sunken"],
    ["accent", "bg-accent-soft"],
    ["success", "bg-success-soft"],
    ["warning", "bg-warning-soft"],
    ["danger", "bg-danger-soft"],
  ] as const)("%s tone uses semantic tokens", (tone, cls) => {
    render(<Badge tone={tone}>Status</Badge>);
    expect(screen.getByText("Status").className).toContain(cls);
  });
});

describe("Card", () => {
  it("composes header/title/body/footer with a configurable heading level", () => {
    render(
      <Card as="section" aria-labelledby="t">
        <Card.Header>
          <Card.Title as="h2" id="t">
            Accounts
          </Card.Title>
        </Card.Header>
        <Card.Body>Body</Card.Body>
        <Card.Footer>Footer</Card.Footer>
      </Card>,
    );
    expect(screen.getByRole("region", { name: "Accounts" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { level: 2, name: "Accounts" })).toBeInTheDocument();
  });
});

describe("ListRow", () => {
  it("renders as a link with href", () => {
    render(<ListRow href="/items/1" title="Netbanking" subtitle="HDFC" meta="2d" leading={<KeyIcon />} trailing={<ChevronRightIcon />} />);
    const link = screen.getByRole("link", { name: /Netbanking/ });
    expect(link).toHaveAttribute("href", "/items/1");
    expect(link.className).toContain("min-h-14");
  });

  it("renders as a button with onClick", async () => {
    const user = userEvent.setup();
    const onClick = jest.fn();
    render(<ListRow title="Open" onClick={onClick} />);
    await user.click(screen.getByRole("button", { name: "Open" }));
    expect(onClick).toHaveBeenCalled();
  });

  it("renders as a static row otherwise; long titles truncate", () => {
    render(<ListRow title={"A very long title ".repeat(20)} />);
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.getByText(/A very long title/).className).toContain("truncate");
  });
});

describe("Skeleton / Spinner / Kbd / Divider / VisuallyHidden", () => {
  it("skeleton is decorative and stops pulsing under reduced motion", () => {
    const { container } = render(<Skeleton shape="circle" className="size-10" />);
    const el = container.firstElementChild as HTMLElement;
    expect(el).toHaveAttribute("aria-hidden", "true");
    expect(el.className).toContain("motion-reduce:animate-none");
  });

  it("spinner is a status with a screen-reader label", () => {
    render(<Spinner label="Unlocking…" />);
    expect(screen.getByRole("status")).toHaveTextContent("Unlocking…");
    expect(screen.getByRole("status").querySelector("svg")?.getAttribute("class")).toContain("motion-reduce:animate-none");
  });

  it("renders kbd, separators and sr-only text", () => {
    render(
      <div>
        <Kbd>K</Kbd>
        <Divider />
        <Divider orientation="vertical" />
        <Divider decorative />
        <VisuallyHidden>Only for AT</VisuallyHidden>
      </div>,
    );
    expect(screen.getByText("K").tagName).toBe("KBD");
    expect(screen.getAllByRole("separator")).toHaveLength(2);
    expect(screen.getByText("Only for AT").className).toContain("sr-only");
  });
});

describe("Avatar / Monogram", () => {
  it("derives initials", () => {
    expect(initials("Asha Rao")).toBe("AR");
    expect(initials("  vault  ")).toBe("V");
    expect(initials("Mary Ann Lee")).toBe("ML");
    expect(initials("")).toBe("?");
  });

  it("tint is deterministic and labelled with the full name", () => {
    expect(tintIndex("Asha Rao")).toBe(tintIndex("Asha Rao"));
    render(<Monogram name="Asha Rao" />);
    expect(screen.getByRole("img", { name: "Asha Rao" })).toHaveTextContent("AR");
  });

  it("decorative monogram is hidden; avatar with src renders an img with size", () => {
    const { container } = render(
      <div>
        <Monogram name="Hidden Person" decorative />
        <Avatar name="Asha Rao" src="/avatar.png" size="lg" />
      </div>,
    );
    expect(container.querySelector("[aria-hidden='true']")).toHaveTextContent("HP");
    const img = screen.getByRole("img", { name: "Asha Rao" });
    expect(img).toHaveAttribute("width", "48");
    expect(img).toHaveAttribute("height", "48");
  });
});

describe("MoneyText", () => {
  it("formats INR in en-IN with tabular numerals by default", () => {
    render(<MoneyText amount={123456.5} />);
    const el = screen.getByText(formatMoney(123456.5));
    expect(el.textContent).toBe("₹1,23,456.50");
    expect(el.className).toContain("tabular");
    expect(el.className).not.toContain("text-danger");
  });

  it("styles negatives (sign kept) unless tone is neutral; honours currency/locale", () => {
    render(
      <div>
        <MoneyText amount={-42} data-testid="neg" />
        <MoneyText amount={-42} tone="neutral" data-testid="neutral" />
        <MoneyText amount={1000} currency="USD" locale="en-US" data-testid="usd" />
      </div>,
    );
    expect(screen.getByTestId("neg").className).toContain("text-danger");
    expect(screen.getByTestId("neg").textContent).toMatch(/^-/);
    expect(screen.getByTestId("neutral").className).not.toContain("text-danger");
    expect(screen.getByTestId("usd").textContent).toBe("$1,000.00");
  });
});

describe("SecretText", () => {
  const SECRET = "CANARY-SECRET-7f3a-4242";

  it("masked: never puts the secret (or its length) in the DOM", () => {
    const { container } = render(<SecretText value={SECRET} revealed={false} label="Password" />);
    expect(container.textContent).not.toContain("CANARY");
    expect(container.textContent).toContain("••••••••");
    expect(container.textContent).toContain("Password hidden");
  });

  it("masked with last-4 shows only the tail", () => {
    const { container } = render(<SecretText value={SECRET} revealed={false} visibleTail={4} label="Card number" />);
    expect(container.textContent).not.toContain("CANARY");
    expect(container.textContent).toContain("•••• 4242".replace(" ", " "));
    expect(screen.getByText("Card number hidden, ending in 4 2 4 2")).toBeInTheDocument();
  });

  it("revealed (parent-controlled) shows the value in mono", () => {
    const { container, rerender } = render(<SecretText value={SECRET} revealed={false} />);
    rerender(<SecretText value={SECRET} revealed />);
    expect(container.textContent).toBe(SECRET);
    expect((container.firstElementChild as HTMLElement).className).toContain("font-mono");
  });
});

describe("PaymentCard", () => {
  const networks: CardNetwork[] = ["visa", "mastercard", "amex", "rupay", "discover", "unknown"];

  it.each(networks)("%s: masked number, summary label, local palette vars, ISO ratio", (network) => {
    const { container } = render(
      <PaymentCard network={network} last4="4242" holder="Asha Rao" expiry="08/29" bankName="Synthetic Bank" />,
    );
    const card = screen.getByRole("img", { name: /Synthetic Bank .* card ending in 4242, Asha Rao, expires 08\/29/ });
    expect(card).toHaveAttribute("data-network", network);
    expect(card.className).toContain("aspect-[85.6/53.98]");
    expect(card.style.getPropertyValue("--card-bg")).toMatch(/^#[0-9a-f]{6}$/);
    expect(container.textContent).toContain("•••• 4242");
    expect(container.innerHTML).not.toMatch(/gradient/i);
  });

  it("neutral tones override the network palette", () => {
    render(<PaymentCard network="visa" tone="ink" last4="1111" holder="A" expiry="01/30" bankName="B" />);
    expect(screen.getByRole("img").style.getPropertyValue("--card-bg")).toBe("#18191b");
  });
});

describe("display components: axe", () => {
  it("has no violations", async () => {
    const { container } = render(
      <main>
        <Badge tone="success">Synced</Badge>
        <Card>
          <Card.Header>
            <Card.Title>Title</Card.Title>
          </Card.Header>
          <Card.Body>
            <MoneyText amount={-1200} /> <SecretText value="abc123" revealed={false} visibleTail={2} />
          </Card.Body>
        </Card>
        <ul>
          <li>
            <ListRow href="/a" title="Row" subtitle="Sub" leading={<Monogram name="Asha Rao" decorative />} />
          </li>
        </ul>
        <Spinner />
        <Skeleton />
        <Kbd>Ctrl</Kbd>
        <Divider />
        <PaymentCard network="rupay" last4="0001" holder="Asha Rao" expiry="12/28" bankName="Synthetic Bank" />
      </main>,
    );
    expect(await axe(container)).toHaveNoViolations();
  });
});
