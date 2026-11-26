import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { ApiError } from '../api/client';
import { useAuth } from '../context/AuthContext';

/** Login and sign-up share one page; `mode` is 'login' or 'register'. */
export default function AuthPage({ mode }) {
  const isRegister = mode === 'register';
  const { user, login, register } = useAuth();
  const navigate = useNavigate();

  const [values, setValues] = useState({ name: '', email: '', password: '', role: 'patient' });
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [busy, setBusy] = useState(false);

  if (user) return <Navigate to="/" replace />;

  function handleChange(event) {
    const { name, value } = event.target;
    setValues((prev) => ({ ...prev, [name]: value }));
    setErrors((prev) => ({ ...prev, [name]: undefined }));
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setFormError('');
    setErrors({});
    setBusy(true);
    try {
      if (isRegister) await register(values);
      else await login({ email: values.email, password: values.password });
      navigate('/', { replace: true });
    } catch (err) {
      if (err instanceof ApiError) {
        setErrors(err.errors);
        setFormError(err.message);
      } else {
        setFormError('Something went wrong. Please try again.');
      }
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="auth-page">
      <form className="card auth-card" onSubmit={handleSubmit} noValidate>
        <h1 className="brand-large">🩸 Sweety</h1>
        <p className="muted">{isRegister ? 'Create your account' : 'Log in to track your blood glucose'}</p>

        {formError && (
          <p className="alert alert-error" role="alert">
            {formError}
          </p>
        )}

        {isRegister && (
          <div className="field">
            <label htmlFor="name">Name</label>
            <input id="name" name="name" value={values.name} onChange={handleChange} autoComplete="name" />
            {errors.name && <span className="field-error">{errors.name}</span>}
          </div>
        )}

        <div className="field">
          <label htmlFor="email">Email</label>
          <input id="email" name="email" type="email" value={values.email} onChange={handleChange} autoComplete="email" />
          {errors.email && <span className="field-error">{errors.email}</span>}
        </div>

        <div className="field">
          <label htmlFor="password">Password</label>
          <input
            id="password"
            name="password"
            type="password"
            value={values.password}
            onChange={handleChange}
            autoComplete={isRegister ? 'new-password' : 'current-password'}
          />
          {errors.password && <span className="field-error">{errors.password}</span>}
          {isRegister && !errors.password && <span className="hint">At least 8 characters.</span>}
        </div>

        {isRegister && (
          <div className="field">
            <label htmlFor="role">I am a</label>
            <select id="role" name="role" value={values.role} onChange={handleChange}>
              <option value="patient">Patient</option>
              <option value="doctor">Doctor</option>
            </select>
          </div>
        )}

        <button type="submit" className="btn btn-primary btn-block" disabled={busy}>
          {busy ? 'Please wait…' : isRegister ? 'Sign up' : 'Log in'}
        </button>

        <p className="switch-auth">
          {isRegister ? (
            <>Already have an account? <Link to="/login">Log in</Link></>
          ) : (
            <>New to Sweety? <Link to="/register">Create an account</Link></>
          )}
        </p>
      </form>
    </div>
  );
}
