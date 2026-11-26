import { api } from '../api/client';
import ReportsLoader from '../components/ReportsLoader';

export default function ReportsPage() {
  return (
    <div className="stack">
      <div className="page-header">
        <h1>Reports</h1>
        <p className="muted">Highest, lowest and average readings for the day, the month so far and last month.</p>
      </div>
      <ReportsLoader fetchReports={api.getReports} />
    </div>
  );
}
