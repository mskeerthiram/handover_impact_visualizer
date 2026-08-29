import { useEffect, useRef, useState } from "react";
import { useSocket } from "./hooks/useSocket";
import ScenarioControls from "./components/ScenarioControls";
import LinkStatusCards from "./components/LinkStatusCards";
import MetricsChart from "./components/MetricsChart";
import HandoverLog from "./components/HandoverLog";
import FlappingAlert from "./components/FlappingAlert";

const MAX_CHART_POINTS = 60;

export default function App() {
  const { dashboardState, setDashboardState } = useSocket();
  const [chartData, setChartData] = useState([]);
  const lastTickRef = useRef(-1);

  // Build rolling chart series from each metrics:update tick.
  useEffect(() => {
    const ct = dashboardState.chartTick;
    if (!ct || ct.tick === lastTickRef.current) return;
    lastTickRef.current = ct.tick;

    const geo = ct.links.find(l => l.type === "GEO");
    const leo = ct.links.find(l => l.type === "LEO");

    setChartData(prev => {
      const next = [
        ...prev,
        {
          tick: ct.tick,
          geoLatency: geo?.latencyMs,
          leoLatency: leo?.latencyMs,
          geoLoss: geo?.packetLossPercent,
          leoLoss: leo?.packetLossPercent
        }
      ];
      return next.length > MAX_CHART_POINTS ? next.slice(-MAX_CHART_POINTS) : next;
    });
  }, [dashboardState.chartTick]);

  const handleReset = () => {
    setChartData([]);
    lastTickRef.current = -1;
    setDashboardState(prev => ({
      ...prev,
      links: [],
      session: {},
      handoverEvents: [],
      flappingAlerts: [],
      replay: { running: false, scenario: null, tick: 0 }
    }));
  };

  const latencyData = chartData.map(d => ({ tick: d.tick, geo: d.geoLatency, leo: d.leoLatency }));
  const lossData = chartData.map(d => ({ tick: d.tick, geo: d.geoLoss, leo: d.leoLoss }));

  const running = dashboardState.replay?.running;

  return (
    <>
      <header className="app-header">
        <h1>Real-Time Network Incident Replay &amp; Handover-Impact Visualizer</h1>
        <span className={`status-pill ${running ? "running" : ""}`}>
          {running
            ? `Running: ${dashboardState.replay.scenario} (t+${dashboardState.replay.tick}s)`
            : "Idle"}
        </span>
      </header>

      <ScenarioControls running={running} onReset={handleReset} />

      <FlappingAlert alerts={dashboardState.flappingAlerts} />

      <LinkStatusCards links={dashboardState.links} session={dashboardState.session} />

      <div className="charts-row">
        <MetricsChart title="Latency (ms)" data={latencyData} unit="ms" />
        <MetricsChart title="Packet Loss (%)" data={lossData} unit="%" />
      </div>

      <HandoverLog events={dashboardState.handoverEvents} />
    </>
  );
}
