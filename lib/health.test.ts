import { describe, expect, it } from "vitest";

import { healthCheck } from "./health";

describe("healthCheck", () => {
  it("returns ok: true", () => {
    expect(healthCheck().ok).toBe(true);
  });

  it("returns a timestamp that parses as a valid date", () => {
    const { timestamp } = healthCheck();

    expect(Number.isNaN(new Date(timestamp).getTime())).toBe(false);
  });
});
