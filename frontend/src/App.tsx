import { Component, lazy, Suspense, type ComponentType, type ReactNode } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import LandingPage from './pages/LandingPage';
import BrandLoader from './components/BrandLoader';
import { getStoredUser, getToken } from './api';

function lazyWithRetry<T extends ComponentType<any>>(
  factory: () => Promise<{ default: T }>
) {
  return lazy(async () => {
    try {
      const mod = await factory();
      sessionStorage.removeItem('chunk-retry-reloaded');
      return mod;
    } catch (err) {
      const alreadyRetried = sessionStorage.getItem('chunk-retry-reloaded');
      if (!alreadyRetried) {
        sessionStorage.setItem('chunk-retry-reloaded', '1');
        window.location.reload();
        return new Promise<{ default: T }>(() => {});
      }
      throw err;
    }
  });
}

const LoginPage = lazyWithRetry(() => import('./pages/LoginPage'));
const MemberPortal = lazyWithRetry(() => import('./pages/MemberPortal'));
const AdminPanel = lazyWithRetry(() => import('./pages/AdminPanel'));
const StaffPortal = lazyWithRetry(() => import('./pages/StaffPortal'));
const CheckInPage = lazyWithRetry(() => import('./pages/CheckInPage'));
const LegalPage = lazyWithRetry(() => import('./pages/LegalPage'));
const ClassesDirectoryPage = lazyWithRetry(() => import('./pages/ClassesDirectoryPage'));
const AboutPage = lazyWithRetry(() => import('./pages/AboutPage'));
const TeamPage = lazyWithRetry(() => import('./pages/TeamPage'));
const GalleryPage = lazyWithRetry(() => import('./pages/GalleryPage'));
const ReviewsPage = lazyWithRetry(() => import('./pages/ReviewsPage'));

class AppErrorBoundary extends Component<
  { children: ReactNode },
  { hasError: boolean }
> {
  constructor(props: { children: ReactNode }) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div
          style={{
            minHeight: '100vh',
            display: 'grid',
            placeItems: 'center',
            padding: 24,
            backgroundColor: 'var(--bg-canvas)',
            color: 'var(--text-primary)',
          }}
        >
          <div className="panel" style={{ padding: 28, maxWidth: 400, textAlign: 'center', display: 'flex', flexDirection: 'column', gap: 12 }}>
            <h2 style={{ fontSize: '1.2rem', fontWeight: 700 }}>A fresh update is ready</h2>
            <p style={{ fontSize: '0.88rem', color: 'var(--text-secondary)' }}>
              Reload the page to load the latest version of FORGE &amp; IRON.
            </p>
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => {
                sessionStorage.removeItem('chunk-retry-reloaded');
                window.location.reload();
              }}
            >
              Reload Page
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

function RouteLoader() {
  return <BrandLoader fullScreen label="Forge & Iron" sublabel="Opening module..." />;
}

function RequireAuth({
  children,
  allowedRoles,
}: {
  children: ReactNode;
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
      <AppErrorBoundary>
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
      </AppErrorBoundary>
    </BrowserRouter>
  );
}
