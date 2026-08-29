export default function LinkStatusCards({ links, session }) {
  return (
    <div className="cards-row">
      {links.map(link => (
        <div className="link-card" key={link.id}>
          <div className="link-title">
            <span>{link.type}</span>
            <span className={`badge ${link.status}`}>{link.status}</span>
          </div>
          <div className="metric-row">
            <span>Latency</span>
            <span>{link.latencyMs?.toFixed(1)} ms</span>
          </div>
          <div className="metric-row">
            <span>Packet loss</span>
            <span>{link.packetLossPercent?.toFixed(2)}%</span>
          </div>
          <div className="metric-row">
            <span>Jitter</span>
            <span>{link.jitterMs?.toFixed(1)} ms</span>
          </div>
        </div>
      ))}

      <div className="link-card">
        <div className="link-title">
          <span>Session</span>
        </div>
        <div className="metric-row">
          <span>Type</span>
          <span>{session?.applicationType || "-"}</span>
        </div>
        <div className="metric-row">
          <span>Active link</span>
          <span>{session?.currentLinkId ? session.currentLinkId.toUpperCase() : "-"}</span>
        </div>
        <div className="metric-row">
          <span>State</span>
          <span>{session?.state || "-"}</span>
        </div>
      </div>
    </div>
  );
}
