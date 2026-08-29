export default function FlappingAlert({ alerts }) {
  if (!alerts || alerts.length === 0) return null;

  const latest = alerts[alerts.length - 1];

  return (
    <div className="flap-alert">
      <strong>⚠ Route flapping detected</strong>
      {latest.handoverCount} handovers in {latest.windowSeconds} seconds
      <br />
      Average QoS improvement: {latest.averageImprovementPercent}%
      <br />
      Ping-pong pattern: {latest.pingPongDetected ? "Yes" : "No"}
    </div>
  );
}
