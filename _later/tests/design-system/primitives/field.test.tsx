import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { axe, toHaveNoViolations } from "jest-axe";
import { useState } from "react";
import {
  Checkbox,
  Field,
  FieldError,
  FieldHint,
  FieldLabel,
  FieldRoot,
  Input,
  RadioGroup,
  Select,
  Switch,
  Textarea,
} from "@/design-system/primitives";

expect.extend(toHaveNoViolations);

describe("Field", () => {
  it("wires label, hint and error to the control", () => {
    render(
      <Field required>
        <Field.Label>Name</Field.Label>
        <Field.Hint>As on your ID.</Field.Hint>
        <Input name="name" autoComplete="name" />
        <Field.Error>Enter a name.</Field.Error>
      </Field>,
    );
    const input = screen.getByRole("textbox", { name: /Name/ });
    const hint = screen.getByText("As on your ID.");
    const error = screen.getByText("Enter a name.").closest("p");
    expect(input).toHaveAttribute("aria-describedby", `${hint.id} ${error?.id}`);
    expect(input).toHaveAttribute("aria-invalid", "true");
    expect(input).toBeRequired();
    expect(input).toHaveAccessibleDescription("As on your ID. Enter a name.");
    expect(error).toHaveAttribute("aria-live", "polite");
  });

  it("is valid with only a hint, and becomes invalid when an error appears", async () => {
    const user = userEvent.setup();
    function Demo() {
      const [err, setErr] = useState(false);
      return (
        <>
          <FieldRoot>
            <FieldLabel>Email</FieldLabel>
            <FieldHint>We never share it.</FieldHint>
            <Input type="email" name="email" autoComplete="email" />
            {err ? <FieldError>Enter a valid email.</FieldError> : null}
          </FieldRoot>
          <button type="button" onClick={() => setErr(true)}>
            validate
          </button>
        </>
      );
    }
    render(<Demo />);
    const input = screen.getByRole("textbox", { name: "Email" });
    expect(input).not.toHaveAttribute("aria-invalid");
    expect(input).toHaveAccessibleDescription("We never share it.");
    await user.click(screen.getByRole("button", { name: "validate" }));
    expect(input).toHaveAttribute("aria-invalid", "true");
    expect(input).toHaveAccessibleDescription("We never share it. Enter a valid email.");
  });

  it("passes disabled to the control and an explicit id wins", () => {
    render(
      <Field disabled id="custom-id">
        <Field.Label>Notes</Field.Label>
        <Textarea name="notes" />
      </Field>,
    );
    const textarea = screen.getByRole("textbox", { name: "Notes" });
    expect(textarea).toHaveAttribute("id", "custom-id");
    expect(textarea).toBeDisabled();
  });

  it("works for a native Select", async () => {
    const user = userEvent.setup();
    render(
      <Field>
        <Field.Label>Category</Field.Label>
        <Select name="category" defaultValue="bank">
          <option value="bank">Bank</option>
          <option value="card">Card</option>
        </Select>
      </Field>,
    );
    const select = screen.getByRole("combobox", { name: "Category" });
    await user.selectOptions(select, "card");
    expect(select).toHaveValue("card");
  });

  it("has no axe violations (valid and invalid)", async () => {
    const { container } = render(
      <form>
        <Field>
          <Field.Label>Title</Field.Label>
          <Field.Hint>Short and specific.</Field.Hint>
          <Input name="title" autoComplete="off" />
        </Field>
        <Field required>
          <Field.Label>Amount</Field.Label>
          <Input name="amount" inputMode="decimal" autoComplete="off" />
          <Field.Error>Enter an amount.</Field.Error>
        </Field>
        <Field>
          <Field.Label>Type</Field.Label>
          <Select name="type">
            <option>One</option>
          </Select>
        </Field>
      </form>,
    );
    expect(await axe(container)).toHaveNoViolations();
  });
});

describe("Checkbox", () => {
  it("label and box share one target; description is linked", async () => {
    const user = userEvent.setup();
    render(<Checkbox label="Remember this device" description="For 30 days." name="remember" />);
    const box = screen.getByRole("checkbox", { name: "Remember this device" });
    expect(box).toHaveAccessibleDescription("For 30 days.");
    await user.click(screen.getByText("Remember this device"));
    expect(box).toBeChecked();
  });
});

describe("Switch", () => {
  it("toggles by click, label click, and Space/Enter; reports aria-checked", async () => {
    const user = userEvent.setup();
    const onChange = jest.fn();
    render(<Switch label="Auto-lock" description="Lock after 5 minutes idle." onCheckedChange={onChange} />);
    const sw = screen.getByRole("switch", { name: "Auto-lock" });
    expect(sw).toHaveAttribute("aria-checked", "false");
    expect(sw).toHaveAccessibleDescription("Lock after 5 minutes idle.");
    await user.click(sw);
    expect(sw).toHaveAttribute("aria-checked", "true");
    await user.click(screen.getByText("Auto-lock"));
    expect(sw).toHaveAttribute("aria-checked", "false");
    sw.focus();
    await user.keyboard(" ");
    expect(sw).toHaveAttribute("aria-checked", "true");
    await user.keyboard("{Enter}");
    expect(sw).toHaveAttribute("aria-checked", "false");
    expect(onChange.mock.calls.map((c) => c[0])).toEqual([true, false, true, false]);
  });

  it("respects controlled checked and disabled", async () => {
    const user = userEvent.setup();
    const onChange = jest.fn();
    const { rerender } = render(<Switch label="Sync" checked onCheckedChange={onChange} />);
    const sw = screen.getByRole("switch", { name: "Sync" });
    await user.click(sw);
    expect(onChange).toHaveBeenCalledWith(false);
    expect(sw).toHaveAttribute("aria-checked", "true");
    rerender(<Switch label="Sync" checked={false} disabled onCheckedChange={onChange} />);
    expect(sw).toBeDisabled();
    await user.click(sw);
    expect(onChange).toHaveBeenCalledTimes(1);
  });
});

describe("RadioGroup", () => {
  const options = [
    { value: "system", label: "System" },
    { value: "light", label: "Light" },
    { value: "dark", label: "Dark", description: "Easier at night." },
  ];

  it("renders a fieldset/legend group and reports selection", async () => {
    const user = userEvent.setup();
    const onChange = jest.fn();
    render(<RadioGroup legend="Theme" name="theme" options={options} defaultValue="system" onValueChange={onChange} />);
    expect(screen.getByRole("group", { name: "Theme" })).toBeInTheDocument();
    expect(screen.getByRole("radio", { name: "System" })).toBeChecked();
    await user.click(screen.getByText("Dark"));
    expect(screen.getByRole("radio", { name: "Dark" })).toBeChecked();
    expect(screen.getByRole("radio", { name: "Dark" })).toHaveAccessibleDescription("Easier at night.");
    expect(onChange).toHaveBeenCalledWith("dark");
  });

  it("links a group error and has no axe violations", async () => {
    const { container } = render(
      <div>
        <RadioGroup legend="Theme" name="theme" options={options} error="Pick a theme." />
        <Checkbox label="Agree" name="agree" />
        <Switch label="Alerts" />
      </div>,
    );
    expect(screen.getByRole("group", { name: "Theme" })).toHaveAccessibleDescription("Pick a theme.");
    expect(await axe(container)).toHaveNoViolations();
  });
});
