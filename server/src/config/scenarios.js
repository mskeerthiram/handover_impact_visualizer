// Scenario scripts. Each second (tick) has a deterministic-ish target
// range for GEO/LEO metrics, plus optional handover instructions.
// Values include small random jitter around the blueprint's numbers
// so charts don't look perfectly linear, but stay within documented ranges.

function rand(min, max) {
  return min + Math.random() * (max - min);
}

// Linear interpolation between two values based on progress (0..1)
function lerp(a, b, t) {
  return a + (b - a) * t;
}

const SCENARIOS = {
  CONGESTION: {
    id: "CONGESTION",
    label: "Congestion",
    durationSeconds: 45,
    // handovers: { atSecond, fromLinkId, toLinkId, reason }
    handovers: [
      {
        atSecond: 26,
        fromLinkId: "geo-1",
        toLinkId: "leo-1",
        reason: "GEO latency exceeded 800ms for 3 consecutive samples"
      }
    ],
    getMetrics(tick) {
      let geo, leo;

      if (tick <= 10) {
        geo = { latencyMs: rand(640, 660), packetLossPercent: rand(0.9, 1.1), jitterMs: rand(23, 27) };
        leo = { latencyMs: rand(55, 65), packetLossPercent: rand(0.15, 0.25), jitterMs: rand(7, 9) };
      } else if (tick <= 25) {
        const t = (tick - 10) / 15;
        geo = {
          latencyMs: lerp(650, 900, t) + rand(-8, 8),
          packetLossPercent: lerp(1, 10, t) + rand(-0.3, 0.3),
          jitterMs: lerp(25, 90, t) + rand(-3, 3)
        };
        leo = { latencyMs: rand(55, 65), packetLossPercent: rand(0.15, 0.25), jitterMs: rand(7, 9) };
      } else {
        // After handover, session is on LEO; GEO stays degraded/recovering slowly, LEO stable.
        geo = { latencyMs: rand(850, 920), packetLossPercent: rand(8, 10.5), jitterMs: rand(80, 95) };
        leo = { latencyMs: rand(55, 80), packetLossPercent: rand(0.2, 0.7), jitterMs: rand(5, 14) };
      }

      return {
        "geo-1": { type: "GEO", ...geo },
        "leo-1": { type: "LEO", ...leo }
      };
    }
  },

  WEATHER_FADE: {
    id: "WEATHER_FADE",
    label: "Weather Fade",
    durationSeconds: 45,
    handovers: [
      {
        atSecond: 12,
        fromLinkId: "geo-1",
        toLinkId: "leo-1",
        reason: "Sudden GEO weather-fade degradation detected"
      },
      {
        atSecond: 26,
        fromLinkId: "leo-1",
        toLinkId: "geo-1",
        reason: "LEO instability triggered fallback to GEO"
      },
      {
        atSecond: 37,
        fromLinkId: "geo-1",
        toLinkId: "leo-1",
        reason: "GEO still degraded; switched back to LEO"
      }
    ],
    getMetrics(tick) {
      let geo, leo;

      if (tick <= 10) {
        geo = { latencyMs: rand(640, 660), packetLossPercent: rand(0.9, 1.1), jitterMs: rand(23, 27) };
        leo = { latencyMs: rand(55, 65), packetLossPercent: rand(0.15, 0.25), jitterMs: rand(7, 9) };
      } else if (tick <= 19) {
        // Sudden GEO fade
        geo = { latencyMs: rand(1050, 1150), packetLossPercent: rand(13, 16), jitterMs: rand(110, 130) };
        leo = { latencyMs: rand(60, 75), packetLossPercent: rand(0.2, 0.6), jitterMs: rand(6, 12) };
      } else if (tick <= 25) {
        // LEO degrading
        const t = (tick - 19) / 6;
        geo = { latencyMs: rand(1050, 1150), packetLossPercent: rand(13, 16), jitterMs: rand(110, 130) };
        leo = {
          latencyMs: lerp(70, 350, t) + rand(-10, 10),
          packetLossPercent: lerp(0.5, 8, t) + rand(-0.3, 0.3),
          jitterMs: lerp(10, 60, t) + rand(-3, 3)
        };
      } else if (tick <= 31) {
        // Back on GEO, still degraded
        geo = { latencyMs: rand(1050, 1150), packetLossPercent: rand(13, 16), jitterMs: rand(110, 130) };
        leo = { latencyMs: rand(300, 350), packetLossPercent: rand(7, 8.5), jitterMs: rand(55, 65) };
      } else {
        // Back on LEO again (still not great, hence flapping)
        geo = { latencyMs: rand(1000, 1100), packetLossPercent: rand(12, 15), jitterMs: rand(100, 120) };
        leo = { latencyMs: rand(280, 330), packetLossPercent: rand(6, 8), jitterMs: rand(50, 60) };
      }

      return {
        "geo-1": { type: "GEO", ...geo },
        "leo-1": { type: "LEO", ...leo }
      };
    }
  }
};

module.exports = { SCENARIOS };
