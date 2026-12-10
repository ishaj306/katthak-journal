import { describe, expect, it } from "vitest";
import { computeTihai, LAYAS, tihaiCells } from "./laya";

describe("computeTihai", () => {
  it("finds the whole-count rest for a dumdar tihai", () => {
    // Teentaal, 16 counts: 3 x 4 + 2 x 2 = 16.
    expect(computeTihai(16, 4, "dumdar")).toMatchObject({ gap: 2, totalUsed: 16, landsOnSam: true });
  });

  it("flags a fractional rest", () => {
    const r = computeTihai(16, 5, "dumdar");
    expect(r.gap).toBe(0.5);
    expect(r.landsOnSam).toBe(false);
  });

  it("flags a phrase that overflows the span", () => {
    const r = computeTihai(10, 4, "dumdar");
    expect(r.landsOnSam).toBe(false);
    expect(r.reason).toMatch(/too long/);
  });

  it("lands a bedumdar tihai only when three phrases fill the span", () => {
    expect(computeTihai(12, 4, "bedumdar").landsOnSam).toBe(true);
    expect(computeTihai(12, 5, "bedumdar").reason).toMatch(/phrase of 4 counts/);
  });

  it("does not suggest a fractional phrase when the span is not divisible by three", () => {
    const r = computeTihai(16, 4, "bedumdar");
    expect(r.landsOnSam).toBe(false);
    expect(r.reason).not.toMatch(/\d\.\d/);
    expect(r.reason).toMatch(/dumdar/);
  });

  it("asks for a phrase length when none is given", () => {
    expect(computeTihai(16, 0, "dumdar").reason).toMatch(/phrase length/);
  });
});

describe("tihaiCells", () => {
  it("lays out phrase, rest, phrase, rest, phrase", () => {
    expect(tihaiCells(8, 2, 1)).toEqual(["phrase", "phrase", "gap", "phrase", "phrase", "gap", "phrase", "phrase"]);
  });

  it("never exceeds the span", () => {
    expect(tihaiCells(5, 4, 0)).toHaveLength(5);
  });
});

describe("LAYAS", () => {
  it("are ordered slowest to fastest with unique ids", () => {
    const ratios = LAYAS.map((l) => l.ratio);
    expect([...ratios].sort((a, b) => a - b)).toEqual(ratios);
    expect(new Set(LAYAS.map((l) => l.id)).size).toBe(LAYAS.length);
  });
});
