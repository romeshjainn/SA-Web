import { render, screen } from "@testing-library/react";
import { axe, toHaveNoViolations } from "jest-axe";
import * as Icons from "@/design-system/icons";
import { cx } from "@/design-system/utils/cx";

expect.extend(toHaveNoViolations);

const iconEntries = Object.entries(Icons).filter(([name]) => /^[A-Z][A-Za-z]*Icon$/.test(name)) as [
  string,
  Icons.IconComponent,
][];

describe("icons", () => {
  it("ships the full requested set", () => {
    const required = [
      "Search", "Plus", "Lock", "Unlock", "Eye", "EyeOff", "Copy", "Check", "X", "ChevronLeft", "ChevronRight",
      "ChevronDown", "MoreHorizontal", "Menu", "Home", "Key", "Card", "Bank", "File", "Car", "Chart", "Bell", "Note",
      "Settings", "Sun", "Moon", "Monitor", "Scan", "Qr", "Trash", "Archive", "Star", "StarFilled", "Alert", "Info",
      "WifiOff", "Refresh", "ExternalLink", "User", "Shield", "Calendar", "Filter", "Sort", "ArrowUpRight", "LogOut",
      "Download", "Upload", "Link", "Dot", "Clock", "Inbox", "Branch", "CloudCheck", "CloudOff",
    ];
    const names = iconEntries.map(([n]) => n.replace(/Icon$/, ""));
    expect(names).toEqual(expect.arrayContaining(required));
  });

  it.each(iconEntries)("%s: 24px grid, 1.5 stroke, currentColor, aria-hidden by default", (_name, Icon) => {
    const { container } = render(<Icon />);
    const svg = container.querySelector("svg");
    expect(svg).toHaveAttribute("viewBox", "0 0 24 24");
    expect(svg).toHaveAttribute("stroke", "currentColor");
    expect(svg).toHaveAttribute("stroke-width", "1.5");
    expect(svg).toHaveAttribute("aria-hidden", "true");
    expect(svg).toHaveAttribute("focusable", "false");
    expect(svg?.querySelector("title")).toBeNull();
    expect(container.innerHTML).not.toMatch(/#[0-9a-f]{3,6}/i);
  });

  it("is labelled when given a title", async () => {
    const { container } = render(<Icons.LockIcon title="Locked" size={16} />);
    const img = screen.getByRole("img", { name: "Locked" });
    expect(img).not.toHaveAttribute("aria-hidden");
    expect(img).toHaveAttribute("width", "16");
    expect(await axe(container)).toHaveNoViolations();
  });
});

describe("getIcon", () => {
  it("resolves names case-insensitively (with or without the Icon suffix, kebab-case too)", () => {
    expect(Icons.getIcon("Lock")).toBe(Icons.LockIcon);
    expect(Icons.getIcon("lock")).toBe(Icons.LockIcon);
    expect(Icons.getIcon("LockIcon")).toBe(Icons.LockIcon);
    expect(Icons.getIcon("chevron-right")).toBe(Icons.ChevronRightIcon);
    expect(Icons.getIcon("CloudOff")).toBe(Icons.CloudOffIcon);
  });

  it("returns undefined for unknown or empty names", () => {
    expect(Icons.getIcon("definitely-not-an-icon")).toBeUndefined();
    expect(Icons.getIcon("")).toBeUndefined();
    expect(Icons.getIcon(undefined)).toBeUndefined();
    expect(Icons.getIcon("create")).toBeUndefined();
  });
});

describe("cx", () => {
  it("joins truthy class names", () => {
    expect(cx("a", false, null, undefined, 0, "", "b")).toBe("a b");
    expect(cx()).toBe("");
  });
});
