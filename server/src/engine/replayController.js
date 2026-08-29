const { state, keepRecentMetrics, resetState } = require("../state/store");
const { SCENARIOS } = require("../config/scenarios");
const { generateSamples, deriveLinkStatus } = require("./metricGenerator");
const { analyzeHandover } = require("./handoverAnalyzer");
const { detectFlapping } = require("./flappingDetector");

const SESSION_ID = "session-001";
const TICK_MS = 1000;

function initLinksAndSession() {
  state.links.set("geo-1", {
    id: "geo-1",
    type: "GEO",
    status: "HEALTHY",
    latencyMs: 650,
    packetLossPercent: 1,
    jitterMs: 25,
    updatedAt: new Date().toISOString()
  });
  state.links.set("leo-1", {
    id: "leo-1",
    type: "LEO",
    status: "HEALTHY",
    latencyMs: 60,
    packetLossPercent: 0.2,
    jitterMs: 8,
    updatedAt: new Date().toISOString()
  });

  state.sessions.set(SESSION_ID, {
    id: SESSION_ID,
    applicationType: "VIDEO_CALL",
    currentLinkId: "geo-1",
    state: "ACTIVE",
    interruptions: [],
    startedAt: new Date().toISOString()
  });
}

function startReplay(scenarioId, io) {
  const scenario = SCENARIOS[scenarioId];
  if (!scenario) {
    throw new Error(`Unknown scenario: ${scenarioId}`);
  }

  resetState();
  initLinksAndSession();

  state.replay.running = true;
  state.replay.scenario = scenarioId;
  state.replay.tick = 0;

  state.replay.timerId = setInterval(() => {
    runTick(scenario, io);
  }, TICK_MS);

  io.emit("replay:status", { running: true, scenario: scenarioId });
}

function stopReplay(io) {
  if (state.replay.timerId) {
    clearInterval(state.replay.timerId);
  }
  state.replay.running = false;
  state.replay.timerId = null;
  io.emit("replay:status", { running: false, scenario: state.replay.scenario });
}

function runTick(scenario, io) {
  state.replay.tick += 1;
  const tick = state.replay.tick;

  const samples = generateSamples(scenario.id, tick);
  state.metricHistory.push(...samples);
  state.metricHistory = keepRecentMetrics(state.metricHistory);

  // Update link snapshots
  samples.forEach(sample => {
    const link = state.links.get(sample.linkId);
    if (!link) return;
    link.latencyMs = sample.latencyMs;
    link.packetLossPercent = sample.packetLossPercent;
    link.jitterMs = sample.jitterMs;
    link.status = deriveLinkStatus(sample);
    link.updatedAt = new Date(sample.timestamp).toISOString();
  });

  const session = state.sessions.get(SESSION_ID);

  io.emit("metrics:update", {
    timestamp: Date.now(),
    tick,
    links: Array.from(state.links.values()),
    session
  });

  // Check for a scripted handover at this tick
  const scripted = scenario.handovers.find(h => h.atSecond === tick);
  if (scripted) {
    triggerHandover(scripted, io);
  }

  // Auto-stop when scenario duration is reached
  if (tick >= scenario.durationSeconds) {
    stopReplay(io);
  }
}

function triggerHandover(scripted, io) {
  const timestamp = Date.now();
  const session = state.sessions.get(SESSION_ID);

  io.emit("handover:started", {
    timestamp,
    fromLinkId: scripted.fromLinkId,
    toLinkId: scripted.toLinkId,
    reason: scripted.reason
  });

  if (session) {
    session.currentLinkId = scripted.toLinkId;
  }

  const handoverBase = {
    id: `handover-${state.handoverEvents.length + 1}`,
    timestamp,
    sessionId: SESSION_ID,
    fromLinkId: scripted.fromLinkId,
    toLinkId: scripted.toLinkId,
    reason: scripted.reason,
    interruptionMs: 800
  };

  // Analyze immediately using whatever history exists; as more "after"
  // samples arrive on subsequent ticks the window naturally fills in.
  // We schedule a short delay so the after-window has samples to compare,
  // mirroring the blueprint's "calculate after result 5s after handover".
  setTimeout(() => {
    const analyzed = analyzeHandover({
      handover: handoverBase,
      metricHistory: state.metricHistory
    });

    state.handoverEvents.push(analyzed);
    io.emit("handover:completed", analyzed);

    const flapResult = detectFlapping(state.handoverEvents, Date.now());
    if (flapResult.flapping) {
      const alert = {
        id: `flap-${state.flappingAlerts.length + 1}`,
        sessionId: SESSION_ID,
        detectedAt: Date.now(),
        windowSeconds: 60,
        handoverCount: flapResult.handoverCount,
        averageImprovementPercent: flapResult.averageImprovementPercent,
        pingPongDetected: flapResult.pingPongDetected,
        message: `Route flapping detected: ${flapResult.handoverCount} handovers in 60 seconds with no QoS improvement.`
      };
      state.flappingAlerts.push(alert);
      io.emit("flapping:detected", alert);
    }
  }, 5 * TICK_MS);
}

function getStateSnapshot() {
  return {
    links: Array.from(state.links.values()),
    session: state.sessions.get(SESSION_ID) || {},
    metricHistory: state.metricHistory,
    handoverEvents: state.handoverEvents,
    flappingAlerts: state.flappingAlerts,
    replay: {
      running: state.replay.running,
      scenario: state.replay.scenario,
      tick: state.replay.tick
    }
  };
}

module.exports = { startReplay, stopReplay, getStateSnapshot, resetState, SESSION_ID };
