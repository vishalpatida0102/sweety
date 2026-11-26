import { useCallback, useEffect, useState } from 'react';
import { api } from '../api/client';
import Pagination from '../components/Pagination';
import ReadingForm from '../components/ReadingForm';
import ReadingList from '../components/ReadingList';

const PAGE_SIZE = 10;

export default function ReadingsPage() {
  const [readings, setReadings] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1, total: 0 });
  const [page, setPage] = useState(1);
  const [editing, setEditing] = useState(null);
  const [message, setMessage] = useState('');
  const [loadError, setLoadError] = useState('');
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    try {
      const result = await api.listReadings({ page, limit: PAGE_SIZE });
      setReadings(result.data);
      setPagination(result.pagination);
      setLoadError('');
    } catch (err) {
      setLoadError(err.message);
    } finally {
      setLoading(false);
    }
  }, [page]);

  useEffect(() => {
    load();
  }, [load]);

  function flash(text) {
    setMessage(text);
    setTimeout(() => setMessage(''), 3000);
  }

  async function handleCreate(values) {
    await api.createReading(values); // errors are shown by the form
    flash('Reading added.');
    if (page === 1) await load();
    else setPage(1);
  }

  async function handleUpdate(values) {
    await api.updateReading(editing.id, values);
    setEditing(null);
    flash('Reading updated.');
    await load();
  }

  async function handleDelete(reading) {
    if (!window.confirm(`Delete the ${reading.slotLabel} reading of ${reading.value} mg/dl?`)) return;
    try {
      await api.deleteReading(reading.id);
      if (editing?.id === reading.id) setEditing(null);
      flash('Reading deleted.');
      // Step back a page if we just removed the last item on it.
      if (readings.length === 1 && page > 1) setPage(page - 1);
      else await load();
    } catch (err) {
      flash(err.message);
    }
  }

  return (
    <div className="stack">
      <div className="page-header">
        <h1>My readings</h1>
        <p className="muted">Record up to 4 readings a day, one for each time slot.</p>
      </div>

      {editing ? (
        // `key` resets the form when a different reading is picked.
        <ReadingForm key={editing.id} reading={editing} onSubmit={handleUpdate} onCancel={() => setEditing(null)} />
      ) : (
        <ReadingForm onSubmit={handleCreate} />
      )}

      {message && (
        <p className="alert alert-success" role="status">
          {message}
        </p>
      )}

      <section className="card">
        <h2>History {pagination.total > 0 && <span className="muted">({pagination.total})</span>}</h2>
        {loading && <p className="muted">Loading…</p>}
        {loadError && <p className="alert alert-error">{loadError}</p>}
        {!loading && !loadError && (
          <>
            <ReadingList
              readings={readings}
              editingId={editing?.id}
              onEdit={(reading) => {
                setEditing(reading);
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              onDelete={handleDelete}
            />
            <Pagination page={pagination.page} totalPages={pagination.totalPages} onChange={setPage} />
          </>
        )}
      </section>
    </div>
  );
}
