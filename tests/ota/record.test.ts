// @vitest-environment jsdom
import { beforeEach, describe, expect, it } from "vitest";
import { formatUpdatedAt } from "@/components/settings/app-update";
import { installedAt, markNotified, OTA_RECORD_KEY, readInstallRecord, recordInstall } from "@/lib/ota/record";

const a = { id: "aaaaaaa-1", version: "0.1.0", commit: "aaaaaaa", builtAt: "2026-12-01T10:00:00.000Z" };
const b = { ...a, id: "bbbbbbb-2", commit: "bbbbbbb", builtAt: "2026-12-02T10:00:00.000Z" };

beforeEach(() => window.localStorage.clear());

describe("install record", () => {
  it("shows the build time on a fresh install, then each confirmed install time", () => {
    const first = recordInstall(a, "2026-12-05T00:00:00.000Z");
    expect(installedAt(first, undefined)).toBe(a.builtAt);
    expect(installedAt(first, "2026-12-01T12:00:00.000Z")).toBe("2026-12-01T12:00:00.000Z");
    expect(installedAt(first, "2026-11-01T12:00:00.000Z")).toBe(a.builtAt);
    const second = recordInstall(b, "2026-12-06T00:00:00.000Z");
    expect(installedAt(second, "2026-12-01T12:00:00.000Z")).toBe("2026-12-06T00:00:00.000Z");
    expect(installedAt(second, "2026-12-08T00:00:00.000Z")).toBe("2026-12-08T00:00:00.000Z");
  });

  it("keeps the original time when the same build is confirmed again", () => {
    recordInstall(a);
    recordInstall(b, "2026-12-06T00:00:00.000Z");
    recordInstall(b, "2026-12-09T00:00:00.000Z");
    expect(readInstallRecord()?.installedAt).toBe("2026-12-06T00:00:00.000Z");
  });

  it("ignores a damaged record", () => {
    window.localStorage.setItem(OTA_RECORD_KEY, "{");
    expect(readInstallRecord()).toBeNull();
  });

  it("notifies once per build", () => {
    expect(markNotified("x")).toBe(true);
    expect(markNotified("x")).toBe(false);
    expect(markNotified("y")).toBe(true);
  });
});

describe("formatUpdatedAt", () => {
  it("formats in local time", () => {
    expect(formatUpdatedAt(new Date(2026, 11, 1, 19, 45).toISOString())).toBe("01-12-2026, 7:45 pm");
    expect(formatUpdatedAt(null)).toBe("Not available");
    expect(formatUpdatedAt("nope")).toBe("Not available");
  });
});
