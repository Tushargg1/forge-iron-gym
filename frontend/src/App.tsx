import { lazy, Suspense } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import LandingPage from './pages/LandingPage';
import BrandLoader from './components/BrandLoader';
import { getStoredUser, getToken } from './api';

const LoginPage = lazy(() => import('./pages/LoginPage'));
const MemberPortal = lazy(() => import('./pages/MemberPortal'));
const AdminPanel = lazy(() => import('./pages/AdminPanel'));
const StaffPortal = lazy(() => import('./pages/StaffPortal'));
const CheckInPage = lazy(() => import('./pages/CheckInPage'));
const LegalPage = lazy(() => import('./pages/LegalPage'));
const ClassesDirectoryPage = lazy(() => import('./pages/ClassesDirectoryPage'));
const AboutPage = lazy(() => import('./pages/AboutPage'));
const TeamPage = lazy(() => import('./pages/TeamPage'));
const GalleryPage = lazy(() => import('./pages/GalleryPage'));
const ReviewsPage = lazy(() => import('./pages/ReviewsPage'));

function RouteLoader() {
  return <BrandLoader fullScreen label="Forge & Iron" sublabel="Opening module..." />;
}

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
      <Suspense fallback={<RouteLoader />}>
        <Routes>
          <Route path="/" element={<LandingPage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/signup" element={<Navigate to="/login?mode=register" replace />} />
          <Route path="/legal" element={<LegalPage />} />
          <Route path="/classes" element={<ClassesDirectoryPage />} />
          <Route path="/about" element={<AboutPage />} />
          <Route path="/team" element={<TeamPage />} />
          <Route path="/gallery" element={<GalleryPage />} />
          <Route path="/reviews" element={<ReviewsPage />} />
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
      </Suspense>
    </BrowserRouter>
  );
}
