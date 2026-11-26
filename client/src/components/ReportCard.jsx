import { formatRange } from '../utils/readings';

/** Highest / lowest / average / count for one report, or a friendly empty state. */
export default function ReportCard({ title, report }) {
  const range = formatRange(report.from, report.to);

  return (
    <section className="card report-card" aria-label={title}>
      <header>
        <h3>{title}</h3>
        <span className="muted">{range}</span>
      </header>

      {report.count === 0 ? (
        <div className="empty-state small">
          <p>No readings for this period.</p>
          <p className="muted">Readings you add will show up here.</p>
        </div>
      ) : (
        <dl className="stats">
          <div>
            <dt>Highest</dt>
            <dd>{report.highest}</dd>
          </div>
          <div>
            <dt>Lowest</dt>
            <dd>{report.lowest}</dd>
          </div>
          <div>
            <dt>Average</dt>
            <dd>{report.average.toFixed(1)}</dd>
          </div>
          <div>
            <dt>Readings</dt>
            <dd>{report.count}</dd>
          </div>
        </dl>
      )}
    </section>
  );
}
