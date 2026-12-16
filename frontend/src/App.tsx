import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import LandingPage from './pages/LandingPage';
import LoginPage from './pages/LoginPage';
import MemberPortal from './pages/MemberPortal';
import AdminPanel from './pages/AdminPanel';
import StaffPortal from './pages/StaffPortal';
import CheckInPage from './pages/CheckInPage';
import LegalPage from './pages/LegalPage';
import { getStoredUser, getToken } from './api';

function RequireAuth({
  children,
  allowedRoles,
}: {
  children: React.ReactNode;
  allowedRoles?: string[];
}) {
  const token = getToken();
  const user = getStoredUser();

  if (!token || !user) {
    return <Navigate to="/login" replace />;
  }
  if (allowedRoles && !allowedRoles.includes(user.role)) {
    if (user.role === 'admin') return <Navigate to="/admin" replace />;
    if (user.role === 'trainer' || user.role === 'worker') return <Navigate to="/staff" replace />;
    return <Navigate to="/portal" replace />;
  }
  return <>{children}</>;
}

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<LandingPage />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/signup" element={<Navigate to="/login?mode=register" replace />} />
        <Route path="/legal" element={<LegalPage />} />
        <Route path="/checkin" element={<CheckInPage />} />
        <Route
          path="/portal"
          element={
            <RequireAuth allowedRoles={['member', 'admin']}>
              <MemberPortal />
            </RequireAuth>
          }
        />
        <Route
          path="/staff"
          element={
            <RequireAuth allowedRoles={['trainer', 'worker', 'admin']}>
              <StaffPortal />
            </RequireAuth>
          }
        />
        <Route
          path="/admin"
          element={
            <RequireAuth allowedRoles={['admin']}>
              <AdminPanel />
            </RequireAuth>
          }
        />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
