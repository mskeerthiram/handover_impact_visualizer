const {
  calculateQosPenalty,
  calculateImprovementPercent,
  classifyHandover
} = require("../engine/qosCalculator");

describe("calculateQosPenalty", () => {
  test("high latency and packet loss create a higher penalty than low values", () => {
    const bad = calculateQosPenalty({ latencyMs: 1100, packetLossPercent: 15 });
    const good = calculateQosPenalty({ latencyMs: 60, packetLossPercent: 0.2 });
    expect(bad).toBeGreaterThan(good);
  });

  test("low latency and low packet loss produce a low penalty", () => {
    const good = calculateQosPenalty({ latencyMs: 60, packetLossPercent: 0.2 });
    expect(good).toBeLessThan(0.1);
  });
});

describe("calculateImprovementPercent", () => {
  test("a zero before score does not cause divide-by-zero", () => {
    expect(calculateImprovementPercent(0, 0.5)).toBe(0);
  });

  test("a lower after penalty than before returns a positive improvement", () => {
    const improvement = calculateImprovementPercent(0.6, 0.2);
    expect(improvement).toBeGreaterThan(0);
  });
});

describe("classifyHandover", () => {
  test("improvement above 5% is IMPROVED", () => {
    expect(classifyHandover(10)).toBe("IMPROVED");
  });

  test("improvement between -5% and 5% is NEUTRAL", () => {
    expect(classifyHandover(2)).toBe("NEUTRAL");
    expect(classifyHandover(-3)).toBe("NEUTRAL");
  });

  test("improvement below -5% is WORSENED", () => {
    expect(classifyHandover(-10)).toBe("WORSENED");
  });
});
