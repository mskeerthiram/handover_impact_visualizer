const express = require("express");
const { SCENARIOS } = require("../config/scenarios");
const { startReplay, stopReplay, getStateSnapshot, resetState } = require("../engine/replayController");

function buildReplayRoutes(io) {
  const router = express.Router();

  router.get("/scenarios", (req, res) => {
    const list = Object.values(SCENARIOS).map(s => ({ id: s.id, label: s.label }));
    res.json(list);
  });

  router.post("/replay/start", (req, res) => {
    const { scenario } = req.body;
    if (!scenario || !SCENARIOS[scenario]) {
      return res.status(400).json({ message: "Invalid or missing scenario" });
    }

    try {
      startReplay(scenario, io);
      res.json({ message: "Replay started", scenario });
    } catch (err) {
      res.status(500).json({ message: err.message });
    }
  });

  router.post("/replay/stop", (req, res) => {
    stopReplay(io);
    res.json({ message: "Replay stopped" });
  });

  router.post("/replay/reset", (req, res) => {
    resetState();
    io.emit("replay:status", { running: false, scenario: null });
    res.json({ message: "State reset" });
  });

  router.get("/state", (req, res) => {
    res.json(getStateSnapshot());
  });

  return router;
}

module.exports = buildReplayRoutes;
