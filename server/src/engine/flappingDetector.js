const FLAP_WINDOW_MS = 60 * 1000;
const MIN_HANDOVERS = 3;
const MAX_MEANINGFUL_IMPROVEMENT = 5;

function getRecentHandovers(events, now) {
  return events.filter(event => now - event.timestamp <= FLAP_WINDOW_MS);
}

function hasPingPong(events) {
  for (let i = 0; i < events.length - 1; i++) {
    const current = events[i];
    const next = events[i + 1];

    if (
      current.fromLinkId === next.toLinkId &&
      current.toLinkId === next.fromLinkId
    ) {
      return true;
    }
  }
  return false;
}

function detectFlapping(events, now) {
  const recent = getRecentHandovers(events, now);

  if (recent.length < MIN_HANDOVERS) {
    return { flapping: false };
  }

  const avgImprovement =
    recent.reduce((sum, event) => sum + event.improvementPercent, 0) / recent.length;

  const pingPong = hasPingPong(recent);

  const flapping = avgImprovement <= MAX_MEANINGFUL_IMPROVEMENT || pingPong;

  return {
    flapping,
    handoverCount: recent.length,
    averageImprovementPercent: Number(avgImprovement.toFixed(2)),
    pingPongDetected: pingPong
  };
}

module.exports = {
  FLAP_WINDOW_MS,
  MIN_HANDOVERS,
  MAX_MEANINGFUL_IMPROVEMENT,
  getRecentHandovers,
  hasPingPong,
  detectFlapping
};
