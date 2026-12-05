import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { axe, toHaveNoViolations } from "jest-axe";
import {
  BarChart,
  ChartFrame,
  DataTable,
  LineChart,
  MoneyText,
  linearScale,
  type DataTableColumn,
} from "@/design-system/primitives";

expect.extend(toHaveNoViolations);

interface Txn {
  id: string;
  name: string;
  date: string;
  amount: number;
}

const ROWS: Txn[] = [
  { id: "1", name: "Groceries", date: "2026-11-01", amount: -2450 },
  { id: "2", name: "Salary", date: "2026-11-02", amount: 120000 },
];

const COLUMNS: DataTableColumn<Txn>[] = [
  { id: "name", header: "Name", cell: (r) => r.name, isRowHeader: true },
  { id: "date", header: "Date", cell: (r) => r.date },
  { id: "amount", header: "Amount", cell: (r) => <MoneyText amount={r.amount} />, align: "end" },
];

describe("DataTable", () => {
  it("stack layout: a real table (≥ md) plus a labelled stacked list (< md) with the same data", () => {
    render(<DataTable caption="Recent transactions" columns={COLUMNS} rows={ROWS} getRowKey={(r) => r.id} />);
    const table = screen.getByRole("table", { name: "Recent transactions" });
    expect(table.className).toContain("hidden md:table");
    expect(within(table).getAllByRole("columnheader").map((h) => h.textContent)).toEqual(["Name", "Date", "Amount"]);
    expect(within(table).getByRole("rowheader", { name: "Groceries" })).toBeInTheDocument();
    const amount = within(table).getAllByRole("cell")[1];
    expect(amount?.className).toContain("text-right tabular");

    const list = screen.getByRole("list", { name: "Recent transactions" });
    expect(list.parentElement?.className).toContain("md:hidden");
    const items = within(list).getAllByRole("listitem");
    expect(items).toHaveLength(2);
    expect(within(items[0] as HTMLElement).getByText("Date").tagName).toBe("DT");
    expect(within(items[0] as HTMLElement).getByText("2026-11-01").tagName).toBe("DD");
  });

  it("scroll layout: table inside its own focusable, labelled scroll region", () => {
    render(<DataTable caption="Holdings" columns={COLUMNS} rows={ROWS} getRowKey={(r) => r.id} layout="scroll" />);
    const region = screen.getByRole("region", { name: "Holdings" });
    expect(region).toHaveAttribute("tabindex", "0");
    expect(region.className).toContain("overflow-x-auto");
    expect(screen.queryByRole("list")).not.toBeInTheDocument();
  });

  it("shows an empty message", () => {
    render(<DataTable caption="Empty" columns={COLUMNS} rows={[]} getRowKey={(r) => r.id} emptyMessage="No transactions yet." />);
    expect(screen.getAllByText("No transactions yet.")).toHaveLength(2);
  });

  it("has no axe violations in both layouts", async () => {
    const { container } = render(
      <div>
        <DataTable caption="A" columns={COLUMNS} rows={ROWS} getRowKey={(r) => r.id} />
        <DataTable caption="B" columns={COLUMNS} rows={ROWS} getRowKey={(r) => r.id} layout="scroll" />
      </div>,
    );
    expect(await axe(container)).toHaveNoViolations();
  });
});

describe("linearScale", () => {
  it("includes zero and produces nice ticks", () => {
    const s = linearScale([120, 340, 90]);
    expect(s.min).toBe(0);
    expect(s.ticks[0]).toBe(0);
    expect(s.max).toBeGreaterThanOrEqual(340);
    expect(s.toY(s.max)).toBe(0);
    expect(s.toY(0)).toBe(100);
  });

  it("handles negatives and an all-zero series", () => {
    const neg = linearScale([-50, 100]);
    expect(neg.min).toBeLessThan(0);
    expect(neg.ticks).toContain(0);
    const flat = linearScale([0, 0]);
    expect(flat.max).toBeGreaterThan(flat.min);
  });
});

const SPEND = [
  { label: "Aug", value: 42000 },
  { label: "Sep", value: 38500 },
  { label: "Oct", value: 51000 },
  { label: "Nov", value: -1200 },
];

describe("BarChart / LineChart", () => {
  it("bar chart is an image named by <title> and described by <desc>, one bar per datum", () => {
    const { container } = render(<BarChart data={SPEND} title="Monthly spend" description="October was highest." highlightIndex={2} />);
    const img = screen.getByRole("img", { name: "Monthly spend" });
    expect(img).toHaveAccessibleDescription("October was highest.");
    const rects = container.querySelectorAll("rect");
    expect(rects).toHaveLength(4);
    expect(rects[2]?.getAttribute("class")).toBe("fill-accent");
    expect(rects[0]?.getAttribute("class")).toBe("fill-border-strong");
    expect(container.innerHTML).not.toMatch(/#[0-9a-f]{3,6}/i);
  });

  it("line chart draws one polyline with a point per datum", () => {
    const { container } = render(<LineChart data={SPEND} title="Net worth" />);
    expect(screen.getByRole("img", { name: "Net worth" })).toBeInTheDocument();
    const points = container.querySelector("polyline")?.getAttribute("points")?.split(" ");
    expect(points).toHaveLength(4);
  });

  it("line chart handles a single point", () => {
    const { container } = render(<LineChart data={[{ label: "Now", value: 10 }]} title="One" />);
    expect(container.querySelector("polyline")).toBeNull();
    expect(container.querySelector("line.stroke-accent")).not.toBeNull();
  });
});

describe("ChartFrame", () => {
  it("toggles an accessible data table fallback", async () => {
    const user = userEvent.setup();
    render(
      <ChartFrame
        title="Monthly spend"
        description="Last four months."
        data={SPEND}
        labelHeader="Month"
        valueHeader="Spend"
        format={{ style: "currency", currency: "INR", maximumFractionDigits: 0 }}
      >
        <BarChart data={SPEND} title="Monthly spend" />
      </ChartFrame>,
    );
    expect(screen.getByRole("heading", { level: 3, name: "Monthly spend" })).toBeInTheDocument();
    const toggle = screen.getByRole("button", { name: "Show data table" });
    expect(toggle).toHaveAttribute("aria-expanded", "false");
    expect(screen.queryByRole("table")).not.toBeInTheDocument();
    await user.click(toggle);
    expect(toggle).toHaveAttribute("aria-expanded", "true");
    expect(toggle).toHaveAccessibleName("Hide data table");
    const table = screen.getByRole("table", { name: "Monthly spend" });
    expect(document.getElementById(toggle.getAttribute("aria-controls") ?? "")).toContainElement(table);
    expect(within(table).getByRole("rowheader", { name: "Oct" })).toBeInTheDocument();
    expect(within(table).getByText("₹51,000")).toBeInTheDocument();
  });

  it("has no axe violations with the table open", async () => {
    const user = userEvent.setup();
    const { container } = render(
      <ChartFrame title="Trend" data={SPEND}>
        <LineChart data={SPEND} title="Trend" description="Mostly flat." />
      </ChartFrame>,
    );
    expect(await axe(container)).toHaveNoViolations();
    await user.click(screen.getByRole("button", { name: "Show data table" }));
    expect(await axe(container)).toHaveNoViolations();
  });
});
