import { formatDate } from '../utils/readings';
import { glucoseLevel } from '../utils/glucoseLevel';

export default function ReadingList({ readings, onEdit, onDelete, editingId }) {
  if (readings.length === 0) {
    return (
      <div className="empty-state">
        <p>No readings yet.</p>
        <p className="muted">Add your first reading above to start tracking.</p>
      </div>
    );
  }

  return (
    <table className="table">
      <thead>
        <tr>
          <th>Date</th>
          <th>Time slot</th>
          <th className="num">mg/dl</th>
          <th aria-label="Actions" />
        </tr>
      </thead>
      <tbody>
        {readings.map((reading) => (
          <tr key={reading.id} className={reading.id === editingId ? 'row-editing' : undefined}>
            <td>{formatDate(reading.date)}</td>
            <td>{reading.slotLabel}</td>
            <td className="num">
              <span className={`badge badge-${glucoseLevel(reading.value)}`}>{reading.value}</span>
            </td>
            <td className="actions">
              <button type="button" className="btn btn-small" onClick={() => onEdit(reading)}>
                Edit
              </button>
              <button type="button" className="btn btn-small btn-danger" onClick={() => onDelete(reading)}>
                Delete
              </button>
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
