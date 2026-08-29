// QoS scoring: higher penalty = worse quality.
// Latency ceiling set to 1500ms (not 1200ms) to avoid early saturation —
// preserves a meaningful gap between degraded GEO (~900ms) and severely
// degraded GEO (~1100-1200ms) instead of both pinning near 1.0.

function clamp(value, min = 0, max = 1) {
  return Math.max(min, Math.min(max, value));
}

function normalizeLatency(latencyMs) {
  // 0 = excellent/low latency, 1 = poor/high latency
  return clamp(latencyMs / 1500);
}

function normalizePacketLoss(packetLossPercent) {
  // Treat 20% loss as worst-case simulation threshold
  return clamp(packetLossPercent / 20);
}

function calculateQosPenalty({ latencyMs, packetLossPercent }) {
  const latencyPenalty = normalizeLatency(latencyMs);
  const packetLossPenalty = normalizePacketLoss(packetLossPercent);

  // 0.7 / 0.3 split is an illustrative simulation policy for a video-call
  // session (latency-sensitive), not a universal network standard.
  return (0.7 * latencyPenalty) + (0.3 * packetLossPenalty);
}

function calculateImprovementPercent(beforePenalty, afterPenalty) {
  if (beforePenalty <= 0) return 0;
  return ((beforePenalty - afterPenalty) / beforePenalty) * 100;
}

function classifyHandover(improvementPercent) {
  if (improvementPercent > 5) return "IMPROVED";
  if (improvementPercent < -5) return "WORSENED";
  return "NEUTRAL";
}

module.exports = {
  clamp,
  normalizeLatency,
  normalizePacketLoss,
  calculateQosPenalty,
  calculateImprovementPercent,
  classifyHandover
};
