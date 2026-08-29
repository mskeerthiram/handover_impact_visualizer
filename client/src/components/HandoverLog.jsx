function formatTime(ts) {
  return new Date(ts).toLocaleTimeString();
}

function linkLabel(id) {
  if (!id) return "-";
  return id.toUpperCase().replace("-1", "").replace("-2", "");
}

export default function HandoverLog({ events }) {
  return (
    <div className="panel">
      <h2>Handover Event Log</h2>
      {events.length === 0 ? (
        <p className="empty-state">No handovers yet.</p>
      ) : (
        <table className="event-log">
          <thead>
            <tr>
              <th>Time</th>
              <th>Route</th>
              <th>Reason</th>
              <th>QoS delta</th>
              <th>Outcome</th>
            </tr>
          </thead>
          <tbody>
            {events
              .slice()
              .reverse()
              .map(event => (
                <tr key={event.id}>
                  <td>{formatTime(event.timestamp)}</td>
                  <td>
                    {linkLabel(event.fromLinkId)} → {linkLabel(event.toLinkId)}
                  </td>
                  <td>{event.reason}</td>
                  <td>
                    {event.improvementPercent > 0 ? "+" : ""}
                    {event.improvementPercent}%
                  </td>
                  <td className={`result-tag ${event.result}`}>{event.result}</td>
                </tr>
              ))}
          </tbody>
        </table>
      )}
    </div>
  );
}
