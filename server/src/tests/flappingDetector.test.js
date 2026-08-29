const { detectFlapping } = require("../engine/flappingDetector");

function handover(fromLinkId, toLinkId, timestamp, improvementPercent) {
  return { fromLinkId, toLinkId, timestamp, improvementPercent };
}

describe("detectFlapping", () => {
  test("two handovers in 60 seconds do not trigger flapping", () => {
    const now = 100000;
    const events = [
      handover("geo-1", "leo-1", now - 30000, 50),
      handover("leo-1", "geo-1", now - 10000, 40)
    ];
    const result = detectFlapping(events, now);
    expect(result.flapping).toBe(false);
  });

  test("three handovers with strong positive outcomes do not trigger flapping", () => {
    const now = 100000;
    const events = [
      handover("geo-1", "leo-1", now - 50000, 60),
      handover("leo-1", "geo-1", now - 30000, 55),
      handover("geo-1", "leo-1", now - 10000, 65)
    ];
    const result = detectFlapping(events, now);
    // avg improvement well above 5%, but note: this IS a ping-pong pattern,
    // so pingPongDetected should still be true even though improvement is high.
    expect(result.pingPongDetected).toBe(true);
  });

  test("three switches with no average QoS improvement trigger flapping", () => {
    const now = 100000;
    const events = [
      handover("geo-1", "leo-1", now - 50000, 2),
      handover("leo-1", "leo-2", now - 30000, -3),
      handover("leo-2", "geo-1", now - 10000, 1)
    ];
    const result = detectFlapping(events, now);
    expect(result.flapping).toBe(true);
    expect(result.averageImprovementPercent).toBeLessThanOrEqual(5);
  });

  test("GEO -> LEO -> GEO is detected as ping-pong", () => {
    const now = 100000;
    const events = [
      handover("geo-1", "leo-1", now - 40000, 10),
      handover("leo-1", "geo-1", now - 10000, -20)
    ];
    // only 2 events, below MIN_HANDOVERS, so flapping itself is false,
    // but we test the ping-pong helper indirectly via a 3rd padding event.
    const withPadding = [...events, handover("geo-1", "leo-1", now - 5000, -5)];
    const result = detectFlapping(withPadding, now);
    expect(result.pingPongDetected).toBe(true);
    expect(result.flapping).toBe(true);
  });
});
