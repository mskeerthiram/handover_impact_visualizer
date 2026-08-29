const express = require("express");
const cors = require("cors");
const buildReplayRoutes = require("./routes/replayRoutes");

function buildApp(io) {
  const app = express();

  app.use(cors({ origin: "http://localhost:5173" }));
  app.use(express.json());

  app.get("/", (req, res) => {
    res.json({ status: "ok", service: "handover-impact-visualizer-server" });
  });

  app.use("/api", buildReplayRoutes(io));

  return app;
}

module.exports = buildApp;
