import { createModuleRegistry, moduleRegistry } from "@/core/module-registry";
import { ensureModulesRegistered } from "@/features/registry";
import { HOME, MAX_MOBILE_MODULES, buildNavModel, isActivePath } from "@/shared/ui/shell/nav-model";

describe("buildNavModel", () => {
  it("puts Home first, splits primary/secondary and caps the mobile bar", () => {
    const registry = createModuleRegistry();
    registry.register({
      id: "m",
      name: "M",
      routes: [
        { path: "/a", label: "A", primaryNav: true, order: 1 },
        { path: "/b", label: "B", primaryNav: true, order: 2 },
        { path: "/c", label: "C", primaryNav: true, order: 3 },
        { path: "/d", label: "D", order: 4 },
      ],
    });
    const nav = buildNavModel(registry.routes());
    expect(nav.primary.map((d) => d.href)).toEqual(["/", "/a", "/b", "/c"]);
    expect(nav.secondary.map((d) => d.href)).toEqual(["/d"]);
    expect(nav.mobile).toHaveLength(MAX_MOBILE_MODULES);
    expect(nav.mobile.map((d) => d.href)).toEqual(["/a", "/b"]);
    expect(nav.more.map((d) => d.href)).toEqual(["/c", "/d"]);
    expect(nav.primary[0]).toBe(HOME);
  });

  it("ignores a module route that collides with the shell-owned Home", () => {
    const nav = buildNavModel([{ path: "/", label: "Other home", moduleId: "x" }]);
    expect(nav.primary).toEqual([HOME]);
    expect(nav.more).toEqual([]);
  });
});

describe("isActivePath", () => {
  it.each([
    ["/", "/", true],
    ["/sample", "/", false],
    ["/sample", "/sample", true],
    ["/sample/1", "/sample", true],
    ["/samples", "/sample", false],
    [null, "/", false],
  ] as const)("%s vs %s → %s", (pathname, href, expected) => {
    expect(isActivePath(pathname, href)).toBe(expected);
  });
});

describe("feature composition root (CR-07)", () => {
  it("registers every feature module and is idempotent (HMR / repeated calls)", () => {
    expect(() => {
      ensureModulesRegistered();
      ensureModulesRegistered();
    }).not.toThrow();
    expect(ensureModulesRegistered()).toBe(moduleRegistry);
    expect(moduleRegistry.get("sample")).toBeDefined();
    expect(moduleRegistry.routes().map((r) => r.path)).toContain("/sample");
  });
});
