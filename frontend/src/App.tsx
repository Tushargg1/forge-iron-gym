import { Component, lazy, Suspense, type ComponentType, type ReactNode } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import LandingPage from './pages/LandingPage';
import LoginPage from './pages/LoginPage';
import LegalPage from './pages/LegalPage';
import ClassesDirectoryPage from './pages/ClassesDirectoryPage';
import AboutPage from './pages/AboutPage';
import TeamPage from './pages/TeamPage';
import GalleryPage from './pages/GalleryPage';
import PlansPage from './pages/PlansPage';
import ErrorPage from './pages/ErrorPage';
import BrandLoader from './components/BrandLoader';
import OfflineOverlay from './components/OfflineOverlay';
import FlickeringGrid from './components/FlickeringGrid';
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

const MemberPortal = lazyWithRetry(() => import('./pages/MemberPortal'));
const AdminPanel = lazyWithRetry(() => import('./pages/AdminPanel'));
const StaffPortal = lazyWithRetry(() => import('./pages/StaffPortal'));
const CheckInPage = lazyWithRetry(() => import('./pages/CheckInPage'));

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
        <ErrorPage
          title="Something Went Wrong"
          message="A fresh update is ready or an unexpected error occurred. Reload to load the latest version of FORGE & IRON."
          showReload
          onReload={() => {
            sessionStorage.removeItem('chunk-retry-reloaded');
            window.location.reload();
          }}
        />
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
      <FlickeringGrid
        squareSize={4}
        gridGap={7}
        color="#ea0029"
        maxOpacity={0.11}
        flickerChance={0.22}
        style={{
          position: 'fixed',
          inset: 0,
          zIndex: 0,
          pointerEvents: 'none',
          maskImage: 'radial-gradient(ellipse 95% 95% at 50% 45%, #000 45%, transparent 100%)',
          WebkitMaskImage: 'radial-gradient(ellipse 95% 95% at 50% 45%, #000 45%, transparent 100%)',
        }}
      />
      <div style={{ position: 'relative', zIndex: 1 }}>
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
            <Route path="/plans" element={<PlansPage />} />
            <Route path="/reviews" element={<Navigate to="/#reviews" replace />} />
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
            <Route path="*" element={<ErrorPage />} />
          </Routes>
        </Suspense>
      </AppErrorBoundary>
      </div>
      <OfflineOverlay />
    </BrowserRouter>
  );
}
