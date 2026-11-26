import { useEffect, useState } from 'react';
import { todayString } from '../utils/readings';
import ReportsView from './ReportsView';

/**
 * Date picker + reports. `fetchReports(date)` returns the API's reports object,
 * so the same component serves patients (own data) and doctors (a patient's data).
 */
export default function ReportsLoader({ fetchReports }) {
  const today = todayString();
  const [date, setDate] = useState(today);
  const [reports, setReports] = useState(null);
  const [error, setError] = useState('');

  function changeDate(value) {
    setDate(value);
    setError('');
  }

  useEffect(() => {
    if (!date) return undefined;
    let cancelled = false;
    fetchReports(date)
      .then((data) => !cancelled && setReports(data))
      .catch((err) => !cancelled && setError(err.message));
    return () => {
      cancelled = true;
    };
  }, [date, fetchReports]);

  return (
    <div className="stack">
      <div className="card date-picker">
        <label htmlFor="report-date">Show reports for</label>
        <input
          id="report-date"
          type="date"
          value={date}
          max={today}
          onChange={(event) => changeDate(event.target.value)}
        />
        {date !== today && (
          <button type="button" className="btn btn-small" onClick={() => changeDate(today)}>
            Today
          </button>
        )}
      </div>

      {error && <p className="alert alert-error">{error}</p>}
      {!reports && !error && <p className="muted">Loading…</p>}
      {reports && <ReportsView reports={reports} />}
    </div>
  );
}
