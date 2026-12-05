import { computePosition } from "@/design-system/overlays/position";
import { fuzzyMatch, highlightSegments } from "@/design-system/overlays/fuzzy";

const viewport = { width: 390, height: 844 };

describe("computePosition", () => {
  it("places below the anchor, start-aligned, with offset", () => {
    const r = computePosition({
      anchor: { top: 100, left: 20, width: 80, height: 40 },
      floating: { width: 200, height: 150 },
      viewport,
    });
    expect(r).toMatchObject({ top: 146, left: 20, side: "bottom" });
  });

  it("flips above when there is no room below", () => {
    const r = computePosition({
      anchor: { top: 760, left: 20, width: 80, height: 40 },
      floating: { width: 200, height: 150 },
      viewport,
    });
    expect(r.side).toBe("top");
    expect(r.top).toBe(760 - 6 - 150);
  });

  it("clamps horizontally into the viewport for end/center alignment", () => {
    const end = computePosition({
      anchor: { top: 10, left: 0, width: 40, height: 40 },
      floating: { width: 200, height: 100 },
      viewport,
      align: "end",
    });
    expect(end.left).toBe(8);
    const center = computePosition({
      anchor: { top: 10, left: 360, width: 30, height: 30 },
      floating: { width: 120, height: 30 },
      viewport,
      align: "center",
    });
    expect(center.left).toBe(390 - 120 - 8);
  });

  it("reports maxHeight for the chosen side", () => {
    const r = computePosition({
      anchor: { top: 400, left: 0, width: 10, height: 44 },
      floating: { width: 100, height: 2000 },
      viewport,
    });
    expect(r.maxHeight).toBe(844 - 444 - 6 - 8);
  });
});

describe("fuzzyMatch", () => {
  it("matches subsequences and rejects out-of-order letters", () => {
    expect(fuzzyMatch("crd", "Cards")?.indices).toEqual([0, 2, 3]);
    expect(fuzzyMatch("dc", "Cards")).toBeNull();
    expect(fuzzyMatch("", "Cards")).toEqual({ score: 0, indices: [] });
  });

  it("ranks prefixes and word starts above scattered hits", () => {
    const prefix = fuzzyMatch("set", "Settings")!.score;
    const scattered = fuzzyMatch("set", "Reset tokens")!.score;
    expect(prefix).toBeGreaterThan(scattered);
    const wordStart = fuzzyMatch("pc", "Add payment card")!.score;
    const inner = fuzzyMatch("pc", "Upcoming")!.score;
    expect(wordStart).toBeGreaterThan(inner);
  });

  it("builds highlight segments", () => {
    expect(highlightSegments("Cards", [0, 2, 3])).toEqual([
      { text: "C", match: true },
      { text: "a", match: false },
      { text: "rd", match: true },
      { text: "s", match: false },
    ]);
  });
});
