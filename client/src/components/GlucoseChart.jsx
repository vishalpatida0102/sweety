import {
  CartesianGrid,
  Line,
  LineChart,
  ReferenceArea,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';

/** Groups readings by date into { date, day, average, highest, lowest }. */
function dailySeries(readings) {
  const byDate = new Map();
  for (const r of readings) {
    if (!byDate.has(r.date)) byDate.set(r.date, []);
    byDate.get(r.date).push(r.value);
  }
  return [...byDate.entries()].map(([date, values]) => ({
    date,
    day: Number(date.slice(8, 10)),
    average: Math.round((values.reduce((a, b) => a + b, 0) / values.length) * 10) / 10,
    highest: Math.max(...values),
    lowest: Math.min(...values),
  }));
}

/** Bonus: line chart of daily average / highest / lowest for the month so far. */
export default function GlucoseChart({ readings }) {
  if (readings.length === 0) return null;
  const data = dailySeries(readings);

  return (
    <section className="card">
      <h3>This month at a glance</h3>
      <p className="muted small-text">Daily values in mg/dl. The shaded band is 70–180.</p>
      <div className="chart">
        <ResponsiveContainer width="100%" height={280}>
          <LineChart data={data} margin={{ top: 10, right: 16, bottom: 0, left: -10 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
            <ReferenceArea y1={70} y2={180} fill="#16a34a" fillOpacity={0.06} />
            <XAxis dataKey="day" tickLine={false} />
            <YAxis domain={[40, 'auto']} tickLine={false} />
            <Tooltip labelFormatter={(day) => `Day ${day}`} />
            <Line type="monotone" dataKey="highest" name="Highest" stroke="#dc2626" strokeWidth={1.5} dot={false} />
            <Line type="monotone" dataKey="average" name="Average" stroke="#2563eb" strokeWidth={2.5} dot={{ r: 3 }} />
            <Line type="monotone" dataKey="lowest" name="Lowest" stroke="#d97706" strokeWidth={1.5} dot={false} />
          </LineChart>
        </ResponsiveContainer>
      </div>
      <ul className="legend">
        <li><span className="swatch" style={{ background: '#dc2626' }} /> Highest</li>
        <li><span className="swatch" style={{ background: '#2563eb' }} /> Average</li>
        <li><span className="swatch" style={{ background: '#d97706' }} /> Lowest</li>
      </ul>
    </section>
  );
}
