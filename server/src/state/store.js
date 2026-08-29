// In-memory state. Resets on server restart. No database by design.

const state = {
  replay: {
    running: false,
    scenario: null,
    tick: 0,
    timerId: null
  },

  links: new Map(),
  sessions: new Map(),

  metricHistory: [],
  handoverEvents: [],
  flappingAlerts: []
};

function keepRecentMetrics(metrics, max = 300) {
  return metrics.length > max ? metrics.slice(-max) : metrics;
}

function resetState() {
  if (state.replay.timerId) {
    clearInterval(state.replay.timerId);
  }

  state.replay = { running: false, scenario: null, tick: 0, timerId: null };
  state.links = new Map();
  state.sessions = new Map();
  state.metricHistory = [];
  state.handoverEvents = [];
  state.flappingAlerts = [];
}

module.exports = { state, keepRecentMetrics, resetState };
