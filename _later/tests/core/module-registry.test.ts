import { ModuleRegistrationError, createModuleRegistry, moduleRegistry, type ModuleDefinition } from "@/core/module-registry";
import { sampleModule } from "@/features/sample/module";

function mod(id: string, extra: Partial<ModuleDefinition> = {}): ModuleDefinition {
  return { id, name: id.toUpperCase(), ...extra };
}

describe("createModuleRegistry", () => {
  it("registers and retrieves modules", () => {
    const r = createModuleRegistry();
    r.register(mod("b"));
    r.register(mod("a"));
    expect(r.get("a")?.name).toBe("A");
    expect(r.get("zzz")).toBeUndefined();
    expect(r.list().map((m) => m.id)).toEqual(["a", "b"]);
    expect(Object.isFrozen(r.list())).toBe(true);
  });

  it("rejects duplicate ids, empty ids and bad paths", () => {
    const r = createModuleRegistry();
    r.register(mod("a", { routes: [{ path: "/a", label: "A" }] }));
    expect(() => r.register(mod("a"))).toThrow(ModuleRegistrationError);
    expect(() => r.register(mod(""))).toThrow(/non-empty/);
    expect(() => r.register(mod("c", { routes: [{ path: "c", label: "C" }] }))).toThrow(/must start with "\/"/);
    expect(() => r.register(mod("d", { routes: [{ path: "/a", label: "Dup" }] }))).toThrow(/already registered by module "a"/);
    expect(() => r.register(mod("e", { routes: [{ path: "/e", label: "E" }, { path: "/e", label: "E2" }] }))).toThrow(/declared twice/);
    expect(r.list().map((m) => m.id)).toEqual(["a"]); // failed registrations leave no trace
  });

  it("rejects duplicate quick-action ids across and within modules", () => {
    const r = createModuleRegistry();
    r.register(mod("a", { quickActions: [{ id: "x.go", label: "Go" }] }));
    expect(() => r.register(mod("b", { quickActions: [{ id: "x.go", label: "Go" }] }))).toThrow(/quick action "x.go"/);
    expect(() =>
      r.register(mod("c", { quickActions: [{ id: "c.1", label: "1" }, { id: "c.1", label: "1" }] })),
    ).toThrow(/declared twice/);
  });

  it("orders routes and quick actions by order then label, with moduleId", () => {
    const r = createModuleRegistry();
    r.register(mod("m1", {
      routes: [{ path: "/z", label: "Zeta" }, { path: "/b", label: "Beta", order: 2 }],
      quickActions: [{ id: "m1.b", label: "Bravo" }, { id: "m1.a", label: "Alpha" }],
    }));
    r.register(mod("m2", { routes: [{ path: "/a", label: "Alpha" }, { path: "/first", label: "Last label", order: 1 }] }));
    expect(r.routes().map((x) => `${x.moduleId}${x.path}`)).toEqual(["m2/first", "m1/b", "m2/a", "m1/z"]);
    expect(r.quickActions().map((q) => q.id)).toEqual(["m1.a", "m1.b"]);
    expect(r.quickActions()[0]!.moduleId).toBe("m1");
  });

  it("aggregates providers, reminder sources, relation types and widgets", () => {
    const r = createModuleRegistry();
    const Widget = () => null;
    r.register(mod("x", {
      searchProvider: { moduleId: "x", search: () => [] },
      relationTypes: [{ id: "x->y", from: "x", to: "y", label: "links" }],
      dashboardWidgets: [{ id: "x.w", title: "W", component: Widget }],
    }));
    expect(r.searchProviders()).toHaveLength(1);
    expect(r.reminderSources()).toHaveLength(0);
    expect(r.relationTypes().map((t) => t.id)).toEqual(["x->y"]);
    expect(r.dashboardWidgets()[0]).toMatchObject({ id: "x.w", moduleId: "x" });
  });

  it("normalises route paths so /x and /x/ collide (CR-17)", () => {
    const r = createModuleRegistry();
    r.register(mod("a", { routes: [{ path: "/x/", label: "X" }, { path: "/", label: "Home" }] }));
    expect(r.routes().map((x) => x.path).sort()).toEqual(["/", "/x"]);
    expect(() => r.register(mod("b", { routes: [{ path: "/x", label: "X2" }] }))).toThrow('route path "/x" is already registered by module "a"');
    expect(() => r.register(mod("c", { routes: [{ path: "/y", label: "Y" }, { path: "/y//", label: "Y2" }] }))).toThrow(/declared twice/);
  });

  it("rejects duplicate dashboard widget ids across and within modules (CR-17)", () => {
    const r = createModuleRegistry();
    const W = () => null;
    r.register(mod("a", { dashboardWidgets: [{ id: "w.1", title: "W", component: W }] }));
    expect(() => r.register(mod("b", { dashboardWidgets: [{ id: "w.1", title: "W", component: W }] }))).toThrow(/dashboard widget "w.1" is already registered by module "a"/);
    expect(() =>
      r.register(mod("c", { dashboardWidgets: [{ id: "c.w", title: "1", component: W }, { id: "c.w", title: "2", component: W }] })),
    ).toThrow(/declared twice/);
    expect(r.list().map((m) => m.id)).toEqual(["a"]);
  });

  it("rejects duplicate relation type ids across and within modules (CR-17)", () => {
    const r = createModuleRegistry();
    r.register(mod("a", { relationTypes: [{ id: "a->b", from: "a", to: "b", label: "links" }] }));
    expect(() => r.register(mod("b", { relationTypes: [{ id: "a->b", from: "b", to: "a", label: "x" }] }))).toThrow(/relation type "a->b" is already registered by module "a"/);
    expect(() =>
      r.register(mod("c", { relationTypes: [{ id: "c->d", from: "c", to: "d", label: "1" }, { id: "c->d", from: "c", to: "d", label: "2" }] })),
    ).toThrow(/declared twice/);
  });

  it("re-registering the exact same definition object is a no-op; a different one with the same id throws", () => {
    const r = createModuleRegistry();
    const listener = jest.fn();
    r.subscribe(listener);
    const def = mod("hmr", { routes: [{ path: "/hmr", label: "HMR" }], quickActions: [{ id: "hmr.go", label: "Go" }] });
    r.register(def);
    expect(() => r.register(def)).not.toThrow();
    expect(r.list()).toHaveLength(1);
    expect(r.routes()).toHaveLength(1);
    expect(listener).toHaveBeenCalledTimes(1);
    expect(() => r.register({ ...def })).toThrow(/already registered/);
  });

  it("notifies subscribers on register and supports unsubscribe", () => {
    const r = createModuleRegistry();
    const listener = jest.fn();
    const off = r.subscribe(listener);
    r.register(mod("a"));
    expect(listener).toHaveBeenCalledTimes(1);
    expect(() => r.register(mod("a"))).toThrow();
    expect(listener).toHaveBeenCalledTimes(1);
    off();
    r.register(mod("b"));
    expect(listener).toHaveBeenCalledTimes(1);
  });
});

describe("sample module (no core edits)", () => {
  it("registers into the app-wide registry by import", async () => {
    expect(moduleRegistry.get("sample")).toBeUndefined();
    await import("@/features/sample");
    expect(moduleRegistry.get("sample")).toBe(sampleModule);
    expect(moduleRegistry.routes()).toEqual(
      expect.arrayContaining([expect.objectContaining({ path: "/sample", label: "Sample", moduleId: "sample" })]),
    );
    expect(moduleRegistry.quickActions().map((q) => q.id)).toContain("sample.hello");
  });

  it("search provider returns one static result for hello", async () => {
    const r = createModuleRegistry();
    r.register(sampleModule);
    const [provider] = r.searchProviders();
    const results = await provider!.search({ text: "hello" });
    expect(results).toHaveLength(1);
    expect(results[0]).toMatchObject({ moduleId: "sample", title: "Hello", href: "/sample" });
    expect(await provider!.search({ text: "goodbye" })).toEqual([]);
    expect(await provider!.search({ text: "" })).toEqual([]);
  });
});
