import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";

export default function MetricsChart({ title, data, seriesKey, unit }) {
  return (
    <div className="panel">
      <h2>{title}</h2>
      {data.length === 0 ? (
        <p className="empty-state">No data yet — start a scenario.</p>
      ) : (
        <ResponsiveContainer width="100%" height={200}>
          <LineChart data={data} margin={{ top: 5, right: 10, left: 0, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
            <XAxis dataKey="tick" tick={{ fontSize: 11 }} />
            <YAxis tick={{ fontSize: 11 }} unit={unit} />
            <Tooltip />
            <Line type="monotone" dataKey="geo" name="GEO" stroke="#2f6fed" dot={false} strokeWidth={2} />
            <Line type="monotone" dataKey="leo" name="LEO" stroke="#d9822b" dot={false} strokeWidth={2} />
          </LineChart>
        </ResponsiveContainer>
      )}
    </div>
  );
}
