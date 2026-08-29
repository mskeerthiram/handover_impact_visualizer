const { SCENARIOS } = require("../config/scenarios");

function round(value, decimals = 1) {
  const factor = 10 ** decimals;
  return Math.round(value * factor) / factor;
}

// Produces one metric sample per link for the given scenario + tick.
function generateSamples(scenarioId, tick) {
  const scenario = SCENARIOS[scenarioId];
  if (!scenario) throw new Error(`Unknown scenario: ${scenarioId}`);

  const raw = scenario.getMetrics(tick);
  const timestamp = Date.now();

  return Object.entries(raw).map(([linkId, m]) => ({
    timestamp,
    linkId,
    latencyMs: round(m.latencyMs, 1),
    packetLossPercent: round(m.packetLossPercent, 2),
    jitterMs: round(m.jitterMs, 1),
    scenario: scenarioId
  }));
}

function deriveLinkStatus(sample) {
  // Simple thresholding for display purposes only.
  if (sample.latencyMs > 900 || sample.packetLossPercent > 8) return "DOWN";
  if (sample.latencyMs > 700 || sample.packetLossPercent > 2) return "DEGRADED";
  return "HEALTHY";
}

module.exports = { generateSamples, deriveLinkStatus };
