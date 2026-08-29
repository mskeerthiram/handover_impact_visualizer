const { analyzeHandover, getBeforeWindow, getAfterWindow } = require("../engine/handoverAnalyzer");

function makeSamples(linkId, count, startTs, stepMs, values) {
  const samples = [];
  for (let i = 0; i < count; i++) {
    samples.push({
      timestamp: startTs + i * stepMs,
      linkId,
      latencyMs: values.latencyMs,
      packetLossPercent: values.packetLossPercent,
      jitterMs: values.jitterMs || 10
    });
  }
  return samples;
}

describe("window extraction", () => {
  test("getBeforeWindow returns only the last 5 samples before the handover", () => {
    const before = makeSamples("geo-1", 10, 1000, 1000, { latencyMs: 900, packetLossPercent: 9 });
    const history = before;
    const handoverTs = 1000 + 10 * 1000;
    const window = getBeforeWindow(history, "geo-1", handoverTs);
    expect(window.length).toBe(5);
  });

  test("getAfterWindow returns samples at or after the handover timestamp", () => {
    const after = makeSamples("leo-1", 5, 20000, 1000, { latencyMs: 60, packetLossPercent: 0.3 });
    const window = getAfterWindow(after, "leo-1", 20000);
    expect(window.length).toBe(5);
  });
});

describe("analyzeHandover", () => {
  test("GEO congestion -> LEO recovery produces IMPROVED with positive improvement", () => {
    const handoverTs = 30000;
    const before = makeSamples("geo-1", 5, handoverTs - 5000, 1000, {
      latencyMs: 900,
      packetLossPercent: 9
    });
    const after = makeSamples("leo-1", 5, handoverTs, 1000, {
      latencyMs: 65,
      packetLossPercent: 0.3
    });

    const result = analyzeHandover({
      handover: {
        id: "h1",
        timestamp: handoverTs,
        sessionId: "session-001",
        fromLinkId: "geo-1",
        toLinkId: "leo-1",
        reason: "test",
        interruptionMs: 800
      },
      metricHistory: [...before, ...after]
    });

    expect(result.result).toBe("IMPROVED");
    expect(result.improvementPercent).toBeGreaterThan(5);
  });

  test("switching to a link with similar or worse quality does not produce IMPROVED", () => {
    const handoverTs = 40000;
    const before = makeSamples("geo-1", 5, handoverTs - 5000, 1000, {
      latencyMs: 900,
      packetLossPercent: 9
    });
    const after = makeSamples("leo-1", 5, handoverTs, 1000, {
      latencyMs: 950,
      packetLossPercent: 9.5
    });

    const result = analyzeHandover({
      handover: {
        id: "h2",
        timestamp: handoverTs,
        sessionId: "session-001",
        fromLinkId: "geo-1",
        toLinkId: "leo-1",
        reason: "test",
        interruptionMs: 800
      },
      metricHistory: [...before, ...after]
    });

    expect(result.result).not.toBe("IMPROVED");
  });
});
