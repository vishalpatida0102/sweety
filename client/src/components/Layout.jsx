import { NavLink, Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

/** Page shell with the top bar. Only for logged-in users with the given role. */
export default function Layout({ role }) {
  const { user, loading, logout } = useAuth();

  if (loading) return <p className="page-loading">Loading…</p>;
  if (!user) return <Navigate to="/login" replace />;
  if (role && user.role !== role) return <Navigate to="/" replace />;

  return (
    <>
      <header className="topbar">
        <div className="topbar-inner">
          <span className="brand">🩸 Sweety</span>
          <nav>
            {user.role === 'patient' ? (
              <>
                <NavLink to="/readings">Readings</NavLink>
                <NavLink to="/reports">Reports</NavLink>
                <NavLink to="/settings">Settings</NavLink>
              </>
            ) : (
              <NavLink to="/doctor">My patients</NavLink>
            )}
          </nav>
          <div className="user-menu">
            <span className="muted">{user.name}</span>
            <button type="button" className="btn btn-small" onClick={logout}>
              Log out
            </button>
          </div>
        </div>
      </header>
      <main className="container">
        <Outlet />
      </main>
    </>
  );
}
