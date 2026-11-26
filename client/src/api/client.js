const BASE_URL = import.meta.env.VITE_API_URL || '/api';
const TOKEN_KEY = 'sweety_token';

export const tokenStore = {
  get: () => localStorage.getItem(TOKEN_KEY),
  set: (token) => localStorage.setItem(TOKEN_KEY, token),
  clear: () => localStorage.removeItem(TOKEN_KEY),
};

/** Error thrown for any non-2xx response. `errors` maps form fields to messages. */
export class ApiError extends Error {
  constructor(status, message, errors = {}) {
    super(message);
    this.status = status;
    this.errors = errors;
  }
}

async function request(method, path, body) {
  const headers = { 'Content-Type': 'application/json' };
  const token = tokenStore.get();
  if (token) headers.Authorization = `Bearer ${token}`;

  let response;
  try {
    response = await fetch(`${BASE_URL}${path}`, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    throw new ApiError(0, 'Cannot reach the server. Is it running?');
  }

  if (response.status === 204) return null;
  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    if (response.status === 401 && token) {
      // Token expired or invalid: log out everywhere.
      tokenStore.clear();
      window.dispatchEvent(new Event('sweety:logout'));
    }
    throw new ApiError(response.status, data.message || 'Something went wrong.', data.errors || {});
  }
  return data;
}

export const api = {
  register: (body) => request('POST', '/auth/register', body),
  login: (body) => request('POST', '/auth/login', body),
  me: () => request('GET', '/auth/me'),
  setDoctor: (doctorEmail) => request('PUT', '/auth/me/doctor', { doctorEmail }),

  listReadings: ({ page = 1, limit = 10 } = {}) =>
    request('GET', `/readings?page=${page}&limit=${limit}`),
  createReading: (reading) => request('POST', '/readings', reading),
  updateReading: (id, reading) => request('PUT', `/readings/${id}`, reading),
  deleteReading: (id) => request('DELETE', `/readings/${id}`),

  getReports: (date) => request('GET', `/reports?date=${date}`),

  listPatients: () => request('GET', '/doctor/patients'),
  getPatientReports: (patientId, date) =>
    request('GET', `/doctor/patients/${patientId}/reports?date=${date}`),
};
