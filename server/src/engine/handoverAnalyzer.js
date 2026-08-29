const {
  calculateQosPenalty,
  calculateImprovementPercent,
  classifyHandover
} = require("./qosCalculator");

const WINDOW_SIZE = 5; // 5 samples = 5 seconds at 1 sample/sec

function average(samples, key) {
  if (!samples.length) return 0;
  return samples.reduce((sum, item) => sum + item[key], 0) / samples.length;
}

function calculateWindowPenalty(samples) {
  return calculateQosPenalty({
    latencyMs: average(samples, "latencyMs"),
    packetLossPercent: average(samples, "packetLossPercent")
  });
}

// Given full metric history and the linkId that was active before/after,
// pull the last WINDOW_SIZE samples before the handover timestamp for the
// fromLink, and (once available) the first WINDOW_SIZE samples after for
// the toLink.
function getBeforeWindow(metricHistory, linkId, handoverTimestamp) {
  return metricHistory
    .filter(m => m.linkId === linkId && m.timestamp < handoverTimestamp)
    .slice(-WINDOW_SIZE);
}

function getAfterWindow(metricHistory, linkId, handoverTimestamp) {
  return metricHistory
    .filter(m => m.linkId === linkId && m.timestamp >= handoverTimestamp)
    .slice(0, WINDOW_SIZE);
}

function analyzeHandover({ handover, metricHistory }) {
  const beforeSamples = getBeforeWindow(metricHistory, handover.fromLinkId, handover.timestamp);
  const afterSamples = getAfterWindow(metricHistory, handover.toLinkId, handover.timestamp);

  const beforeQosScore = calculateWindowPenalty(beforeSamples);
  const afterQosScore = calculateWindowPenalty(afterSamples);

  const improvementPercent = Number(
    calculateImprovementPercent(beforeQosScore, afterQosScore).toFixed(2)
  );
  const result = classifyHandover(improvementPercent);

  return {
    ...handover,
    beforeQosScore: Number(beforeQosScore.toFixed(4)),
    afterQosScore: Number(afterQosScore.toFixed(4)),
    improvementPercent,
    result
  };
}

module.exports = {
  WINDOW_SIZE,
  average,
  calculateWindowPenalty,
  getBeforeWindow,
  getAfterWindow,
  analyzeHandover
};
