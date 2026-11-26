import { useState } from 'react';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';

/** A patient can share their reports with a doctor (bonus feature). */
export default function SettingsPage() {
  const { user, setUser } = useAuth();
  const [doctorEmail, setDoctorEmail] = useState(user.doctorEmail || '');
  const [status, setStatus] = useState({ type: '', text: '' });

  async function save(email) {
    try {
      const result = await api.setDoctor(email);
      setUser(result.user);
      setDoctorEmail(result.user.doctorEmail || '');
      setStatus({ type: 'success', text: email ? 'Your doctor can now see your reports.' : 'Doctor removed.' });
    } catch (err) {
      setStatus({ type: 'error', text: err.message });
    }
  }

  return (
    <div className="stack">
      <div className="page-header">
        <h1>Settings</h1>
      </div>

      <section className="card">
        <h2>Profile</h2>
        <p>
          <strong>{user.name}</strong> <span className="muted">· {user.email}</span>
        </p>
      </section>

      <form
        className="card"
        onSubmit={(event) => {
          event.preventDefault();
          save(doctorEmail.trim());
        }}
        noValidate
      >
        <h2>My doctor</h2>
        <p className="muted">
          {user.doctorName
            ? `Shared with ${user.doctorName} (${user.doctorEmail}).`
            : 'Enter your doctor’s Sweety email so they can view your reports.'}
        </p>
        {status.text && (
          <p className={`alert alert-${status.type}`} role={status.type === 'error' ? 'alert' : 'status'}>
            {status.text}
          </p>
        )}
        <div className="field">
          <label htmlFor="doctor-email">Doctor’s email</label>
          <input
            id="doctor-email"
            type="email"
            value={doctorEmail}
            onChange={(event) => setDoctorEmail(event.target.value)}
            placeholder="doctor@example.com"
          />
        </div>
        <div className="form-actions">
          <button type="submit" className="btn btn-primary">
            Save
          </button>
          {user.doctorId && (
            <button type="button" className="btn btn-danger" onClick={() => save('')}>
              Stop sharing
            </button>
          )}
        </div>
      </form>
    </div>
  );
}
