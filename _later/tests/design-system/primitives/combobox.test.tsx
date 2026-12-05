import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { axe, toHaveNoViolations } from "jest-axe";
import { EmailField, Field, PhoneField, filterSuggestions } from "@/design-system/primitives";

expect.extend(toHaveNoViolations);

/** Testing a fragment rendered into <body>: the page-level landmark rule does not apply. */
const AXE_PAGE_FRAGMENT = { rules: { region: { enabled: false } } };

const EMAILS = [
  { value: "asha@example.com", label: "Personal" },
  { value: "asha.rao@example.org", label: "Work" },
  { value: "family@example.net" },
];

function renderEmail(onValueChange = jest.fn()) {
  render(
    <Field>
      <Field.Label>Email</Field.Label>
      <EmailField name="email" suggestions={EMAILS} onValueChange={onValueChange} />
    </Field>,
  );
  return { input: screen.getByRole("combobox", { name: "Email" }), onValueChange };
}

describe("filterSuggestions", () => {
  it("matches value or label case-insensitively and drops exact matches", () => {
    expect(filterSuggestions(EMAILS, "ASHA").map((s) => s.value)).toEqual(["asha@example.com", "asha.rao@example.org"]);
    expect(filterSuggestions(EMAILS, "work").map((s) => s.value)).toEqual(["asha.rao@example.org"]);
    expect(filterSuggestions(EMAILS, "family@example.net")).toEqual([]);
    expect(filterSuggestions(EMAILS, "")).toHaveLength(3);
  });
});

describe("EmailField", () => {
  it("is an email input with the right input hints", () => {
    const { input } = renderEmail();
    expect(input).toHaveAttribute("type", "email");
    expect(input).toHaveAttribute("inputmode", "email");
    expect(input).toHaveAttribute("autocomplete", "email");
    expect(input).toHaveAttribute("spellcheck", "false");
    expect(input).toHaveAttribute("aria-autocomplete", "list");
    expect(input).toHaveAttribute("aria-expanded", "false");
    const listbox = document.getElementById(input.getAttribute("aria-controls") ?? "");
    expect(listbox).toHaveAttribute("role", "listbox");
    expect(listbox).not.toBeVisible();
  });

  it("filters suggestions while typing", async () => {
    const user = userEvent.setup();
    const { input } = renderEmail();
    await user.type(input, "asha");
    expect(input).toHaveAttribute("aria-expanded", "true");
    const options = screen.getAllByRole("option");
    expect(options.map((o) => o.textContent)).toEqual(["asha@example.comPersonal", "asha.rao@example.orgWork"]);
    expect(screen.getByRole("listbox", { name: "Email" })).toBeVisible();
  });

  it("supports ArrowDown/ArrowUp with aria-activedescendant, Enter to pick", async () => {
    const user = userEvent.setup();
    const { input, onValueChange } = renderEmail();
    await user.click(input);
    await user.keyboard("{ArrowDown}");
    expect(input).toHaveAttribute("aria-expanded", "true");
    let options = screen.getAllByRole("option");
    expect(options).toHaveLength(3);
    expect(input).toHaveAttribute("aria-activedescendant", options[0]?.id);
    expect(options[0]).toHaveAttribute("aria-selected", "true");
    await user.keyboard("{ArrowDown}{ArrowDown}{ArrowDown}");
    options = screen.getAllByRole("option");
    expect(input).toHaveAttribute("aria-activedescendant", options[0]?.id); // wraps
    await user.keyboard("{ArrowUp}");
    expect(input).toHaveAttribute("aria-activedescendant", options[2]?.id);
    await user.keyboard("{Enter}");
    expect(input).toHaveValue("family@example.net");
    expect(input).toHaveAttribute("aria-expanded", "false");
    expect(input).not.toHaveAttribute("aria-activedescendant");
    expect(onValueChange).toHaveBeenLastCalledWith("family@example.net");
    expect(input).toHaveFocus();
  });

  it("Escape closes the list without changing the value", async () => {
    const user = userEvent.setup();
    const { input } = renderEmail();
    await user.type(input, "as");
    expect(input).toHaveAttribute("aria-expanded", "true");
    await user.keyboard("{Escape}");
    expect(input).toHaveAttribute("aria-expanded", "false");
    expect(input).toHaveValue("as");
  });

  it("picks an option by pointer and keeps focus in the input", async () => {
    const user = userEvent.setup();
    const { input } = renderEmail();
    await user.type(input, "family");
    await user.click(screen.getByRole("option", { name: /family@example.net/ }));
    expect(input).toHaveValue("family@example.net");
    expect(input).toHaveFocus();
    expect(input).toHaveAttribute("aria-expanded", "false");
  });

  it("Enter without an active option does not prevent form submit", async () => {
    const user = userEvent.setup();
    const onSubmit = jest.fn((e: { preventDefault: () => void }) => e.preventDefault());
    render(
      <form onSubmit={onSubmit}>
        <EmailField aria-label="Email" suggestions={EMAILS} />
      </form>,
    );
    await user.type(screen.getByRole("combobox", { name: "Email" }), "x@y.z{Enter}");
    expect(onSubmit).toHaveBeenCalledTimes(1);
  });

  it("renders a plain email input when no suggestions are provided", () => {
    render(<EmailField aria-label="Email" />);
    const input = screen.getByRole("textbox", { name: "Email" });
    expect(input).not.toHaveAttribute("aria-expanded");
    expect(screen.queryByRole("listbox", { hidden: true })).not.toBeInTheDocument();
  });

  it("has no axe violations (closed and open)", async () => {
    const user = userEvent.setup();
    const { input } = renderEmail();
    expect(await axe(document.body, AXE_PAGE_FRAGMENT)).toHaveNoViolations();
    await user.type(input, "a");
    await user.keyboard("{ArrowDown}");
    expect(await axe(document.body, AXE_PAGE_FRAGMENT)).toHaveNoViolations();
  });
});

describe("PhoneField", () => {
  it("is a tel combobox with tel hints and works with the keyboard", async () => {
    const user = userEvent.setup();
    render(
      <Field>
        <Field.Label>Phone</Field.Label>
        <PhoneField name="phone" suggestions={[{ value: "+91 98765 43210", label: "Mobile" }]} />
      </Field>,
    );
    const input = screen.getByRole("combobox", { name: "Phone" });
    expect(input).toHaveAttribute("type", "tel");
    expect(input).toHaveAttribute("inputmode", "tel");
    expect(input).toHaveAttribute("autocomplete", "tel");
    await user.type(input, "+91");
    await user.keyboard("{ArrowDown}{Enter}");
    expect(input).toHaveValue("+91 98765 43210");
  });
});
