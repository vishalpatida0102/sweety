import { useCallback, useEffect, useState } from 'react';
import { api } from '../api/client';
import ReportsLoader from '../components/ReportsLoader';

/** Bonus: a doctor picks one of their patients and views that patient's reports. */
export default function DoctorPage() {
  const [patients, setPatients] = useState(null);
  const [selectedId, setSelectedId] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    api
      .listPatients()
      .then((data) => {
        setPatients(data.patients);
        if (data.patients.length > 0) setSelectedId(data.patients[0].id);
      })
      .catch((err) => setError(err.message));
  }, []);

  const fetchReports = useCallback((date) => api.getPatientReports(selectedId, date), [selectedId]);

  return (
    <div className="stack">
      <div className="page-header">
        <h1>My patients</h1>
        <p className="muted">Patients add you by entering your email in their settings.</p>
      </div>

      {error && <p className="alert alert-error">{error}</p>}
      {patients && patients.length === 0 && (
        <div className="card empty-state">
          <p>No patients yet.</p>
          <p className="muted">When a patient shares their reports with you, they will appear here.</p>
        </div>
      )}

      {patients && patients.length > 0 && (
        <>
          <div className="card date-picker">
            <label htmlFor="patient">Patient</label>
            <select id="patient" value={selectedId ?? ''} onChange={(e) => setSelectedId(Number(e.target.value))}>
              {patients.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name} ({p.email})
                </option>
              ))}
            </select>
          </div>
          {/* key: start fresh when switching patients */}
          <ReportsLoader key={selectedId} fetchReports={fetchReports} />
        </>
      )}
    </div>
  );
}
