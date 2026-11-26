import { formatDate } from '../utils/readings';
import GlucoseChart from './GlucoseChart';
import ReportCard from './ReportCard';
import { glucoseLevel } from '../utils/glucoseLevel';

/** The three reports + daily list + chart. Used by both patients and doctors. */
export default function ReportsView({ reports }) {
  const { daily, monthToDate, monthly } = reports;

  return (
    <div className="reports">
      <div className="report-grid">
        <ReportCard title="Daily" report={daily} />
        <ReportCard title="Month-to-date" report={monthToDate} />
        <ReportCard title="Previous month" report={monthly} />
      </div>

      <section className="card">
        <h3>Readings on {formatDate(daily.from)}</h3>
        {daily.readings.length === 0 ? (
          <div className="empty-state small">
            <p>Nothing recorded on this day.</p>
          </div>
        ) : (
          <table className="table">
            <thead>
              <tr>
                <th>Time slot</th>
                <th className="num">mg/dl</th>
              </tr>
            </thead>
            <tbody>
              {daily.readings.map((r) => (
                <tr key={r.id}>
                  <td>{r.slotLabel}</td>
                  <td className="num">
                    <span className={`badge badge-${glucoseLevel(r.value)}`}>{r.value}</span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>

      <GlucoseChart readings={monthToDate.readings} />
    </div>
  );
}
