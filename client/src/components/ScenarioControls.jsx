const SERVER_URL = "http://localhost:5000";

async function postJson(path, body) {
  const res = await fetch(`${SERVER_URL}${path}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: body ? JSON.stringify(body) : undefined
  });
  return res.json();
}

export default function ScenarioControls({ running, onReset }) {
  const start = scenario => postJson("/api/replay/start", { scenario });
  const stop = () => postJson("/api/replay/stop");
  const reset = () => postJson("/api/replay/reset").then(onReset);

  return (
    <div className="controls">
      <button className="primary" disabled={running} onClick={() => start("CONGESTION")}>
        Start Congestion
      </button>
      <button className="primary" disabled={running} onClick={() => start("WEATHER_FADE")}>
        Start Weather Fade
      </button>
      <button disabled={!running} onClick={stop}>
        Stop
      </button>
      <button onClick={reset}>Reset</button>
    </div>
  );
}
