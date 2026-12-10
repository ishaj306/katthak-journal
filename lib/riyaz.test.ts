import { afterEach, beforeEach, describe, expect, it } from "vitest";
import type { RiyazSession } from "@/lib/db/types";
import {
  buildHeatmap,
  bucketByDay,
  computeStats,
  computeStreak,
  formatHours,
  formatTimer,
  localDateKey,
  milestoneState,
} from "./riyaz";

function session(startedAt: Date, seconds: number | null, ended = true): RiyazSession {
  const iso = startedAt.toISOString();
  return {
    id: iso,
    user_id: "u",
    started_at: iso,
    ended_at: ended ? iso : null,
    duration_seconds: seconds,
    notes: null,
    mood: null,
    created_at: iso,
    updated_at: iso,
  };
}

/** Local noon on a given calendar day, safe from DST edges. */
const day = (y: number, m: number, d: number) => new Date(y, m - 1, d, 12);

describe("bucketByDay", () => {
  it("sums ended sessions per local day and skips open or empty ones", () => {
    const b = bucketByDay([
      session(day(2026, 3, 1), 600),
      session(day(2026, 3, 1), 300),
      session(day(2026, 3, 2), 900, false),
      session(day(2026, 3, 3), null),
    ]);
    expect(b.get("2026-03-01")).toBe(900);
    expect(b.has("2026-03-02")).toBe(false);
    expect(b.has("2026-03-03")).toBe(false);
  });
});

describe("computeStreak", () => {
  const buckets = (...dates: Date[]) => new Map(dates.map((d) => [localDateKey(d), 600]));

  it("counts consecutive days ending today", () => {
    const now = day(2026, 3, 5);
    expect(computeStreak(buckets(day(2026, 3, 3), day(2026, 3, 4), day(2026, 3, 5)), now)).toBe(3);
  });

  it("still counts a streak that ended yesterday", () => {
    expect(computeStreak(buckets(day(2026, 3, 3), day(2026, 3, 4)), day(2026, 3, 5))).toBe(2);
  });

  it("is zero after a missed day", () => {
    expect(computeStreak(buckets(day(2026, 3, 2)), day(2026, 3, 5))).toBe(0);
  });
});

describe("daylight-saving changes", () => {
  const originalTz = process.env.TZ;
  beforeEach(() => {
    process.env.TZ = "America/New_York"; // clocks spring forward on 8 March 2026
  });
  afterEach(() => {
    process.env.TZ = originalTz;
  });

  it("keeps a streak unbroken across the 23-hour day", () => {
    const b = new Map([7, 8, 9, 10].map((d) => [localDateKey(day(2026, 3, d)), 600]));
    expect(computeStreak(b, new Date(2026, 2, 10, 0, 30))).toBe(4);
  });

  it("gives every heatmap cell a distinct date", () => {
    const grid = buildHeatmap(new Map(), day(2026, 11, 10), 53);
    const dates = grid.flat().map((c) => c.date);
    expect(new Set(dates).size).toBe(dates.length);
  });
});

describe("buildHeatmap", () => {
  const now = day(2026, 3, 18); // a Wednesday

  it("returns weeks x 7 cells ending on the Saturday of this week", () => {
    const grid = buildHeatmap(new Map(), now, 53);
    expect(grid).toHaveLength(53);
    expect(grid.every((col) => col.length === 7)).toBe(true);
    expect(grid[52][6].date).toBe("2026-03-21");
    expect(grid[52][6].inFuture).toBe(true);
    expect(grid[52][3].date).toBe("2026-03-18");
    expect(grid[52][3].inFuture).toBe(false);
  });

  it("leaves days without riyaz at intensity 0", () => {
    const grid = buildHeatmap(new Map(), now, 4);
    expect(grid.flat().every((c) => c.intensity === 0)).toBe(true);
  });

  it("grades practice time into four bands", () => {
    const b = new Map([
      ["2026-03-15", 10 * 60],
      ["2026-03-16", 20 * 60],
      ["2026-03-17", 45 * 60],
      ["2026-03-18", 90 * 60],
    ]);
    const cells = buildHeatmap(b, now, 1)[0];
    expect(cells.slice(0, 4).map((c) => c.intensity)).toEqual([1, 2, 3, 4]);
  });
});

describe("computeStats", () => {
  it("buckets durations into today / week / month / year / lifetime", () => {
    const now = day(2026, 3, 18);
    const stats = computeStats(
      [
        session(day(2026, 3, 18), 100),
        session(day(2026, 3, 14), 200),
        session(day(2026, 3, 1), 400),
        session(day(2025, 6, 1), 800),
        session(day(2024, 1, 1), 1600),
      ],
      now
    );
    expect(stats).toMatchObject({ today: 100, week: 300, month: 700, year: 1500, lifetime: 3100 });
    expect(stats.longestSessionSec).toBe(1600);
  });
});

describe("formatting", () => {
  it("formats hours compactly", () => {
    expect(formatHours(0)).toBe("0h");
    expect(formatHours(120)).toBe("2m");
    expect(formatHours(1800)).toBe("30m");
    expect(formatHours(5400)).toBe("1.5h");
  });

  it("formats a running timer as hh:mm:ss", () => {
    expect(formatTimer(3725)).toBe("01:02:05");
    expect(formatTimer(-5)).toBe("00:00:00");
  });
});

describe("milestoneState", () => {
  it("starts with no milestone and progress toward the first", () => {
    const s = milestoneState(5 * 3600);
    expect(s.current).toBeNull();
    expect(s.next?.hours).toBe(10);
    expect(s.progressToNext).toBeCloseTo(0.5);
  });

  it("reports the reached milestone and the next one", () => {
    const s = milestoneState(75 * 3600);
    expect(s.current?.hours).toBe(50);
    expect(s.next?.hours).toBe(100);
    expect(s.progressToNext).toBeCloseTo(0.5);
  });

  it("is complete past the last milestone", () => {
    const s = milestoneState(20000 * 3600);
    expect(s.next).toBeNull();
    expect(s.progressToNext).toBe(1);
  });
});
