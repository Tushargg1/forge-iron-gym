import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Award,
  Calendar,
  Dumbbell,
  FileText,
  Home,
  Image as ImageIcon,
  Info,
  LogIn,
  LogOut,
  MapPin,
  Menu,
  QrCode,
  Trophy,
  UserPlus,
  X,
} from 'lucide-react';
import { clearAuth, getStoredUser } from '../api';
import ThemeToggle from './ThemeToggle';

interface PublicHeaderProps {
  gymName?: string;
  openHours?: string;
}

export default function PublicHeader({
  gymName = 'FORGE & IRON',
  openHours = 'MON–SAT 5:30 AM – 10:30 PM',
}: PublicHeaderProps) {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();
  const user = getStoredUser();

  const portalPath =
    user?.role === 'admin'
      ? '/admin'
      : user?.role === 'trainer' || user?.role === 'worker'
      ? '/staff'
      : '/portal';

  const navItems = [
    { to: '/', label: 'Home', Icon: Home },
    { to: '/about', label: 'About Gym', Icon: Info },
    { to: '/team', label: 'Coaching Team', Icon: Award },
    { to: '/gallery', label: 'Gym Gallery', Icon: ImageIcon },
    { to: '/classes', label: 'Classes & Events', Icon: Calendar },
    { to: '/#leaderboard', label: 'Leaderboard', Icon: Trophy },
    { to: '/checkin', label: 'QR Check-In', Icon: QrCode },
    { to: '/legal', label: 'Legal & Safety', Icon: FileText },
  ];

  return (
    <>
      {/* Top Crimson Utility Bar */}
      <div className="utility-bar">
        <div
          className="container"
          style={{
            minHeight: 38,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 12,
            flexWrap: 'wrap',
            paddingBlock: 6,
          }}
        >
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 14, flexWrap: 'wrap' }}>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
              <MapPin size={13} />
              INDIRANAGAR, BENGALURU
            </span>
            <span className="utility-hours" style={{ opacity: 0.85 }}>
              {openHours}
            </span>
          </span>
          <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
            <Link to="/login" style={{ textDecoration: 'underline', textUnderlineOffset: 3 }}>
              My Account
            </Link>
            <Link to="/login?mode=register" style={{ textDecoration: 'underline', textUnderlineOffset: 3 }}>
              Join Today
            </Link>
          </div>
        </div>
      </div>

      {/* Main Header */}
      <header className="topbar">
        <div className="container topbar-inner">
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, minWidth: 0, flex: '1 1 auto' }}>
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              className="btn btn-secondary btn-sm"
              aria-label="Open side navigation"
              style={{ padding: '0 10px', flexShrink: 0 }}
            >
              <Menu size={17} />
            </button>
            <Link
              to="/"
              className="brand-mark"
              style={{
                fontSize: 'clamp(0.9rem, 3.6vw, 1.18rem)',
                letterSpacing: '0.04em',
                whiteSpace: 'nowrap',
                minWidth: 0,
              }}
            >
              <span className="brand-icon" style={{ flexShrink: 0 }}>
                <Dumbbell size={18} />
              </span>
              <span style={{ overflow: 'hidden', textOverflow: 'ellipsis' }}>{gymName}</span>
            </Link>
          </div>

          <nav
            className="nav-links"
            aria-label="Primary"
            style={{ textTransform: 'uppercase', letterSpacing: '0.07em', fontSize: '0.76rem', fontWeight: 700 }}
          >
            <Link to="/about">About</Link>
            <Link to="/team">Team</Link>
            <Link to="/gallery">Gallery</Link>
            <Link to="/classes">Classes</Link>
          </nav>

          <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexShrink: 0 }}>
            {user ? (
              <Link
                to={portalPath}
                className="btn btn-primary btn-sm"
                style={{ whiteSpace: 'nowrap', padding: '0 12px' }}
              >
                {user.role === 'admin'
                  ? 'Admin Panel'
                  : user.role === 'trainer' || user.role === 'worker'
                  ? 'Staff Desk'
                  : 'Member Portal'}
                <ArrowRight size={14} />
              </Link>
            ) : (
              <Link
                to="/login?mode=register"
                className="btn btn-primary btn-sm"
                style={{ whiteSpace: 'nowrap', padding: '0 12px' }}
              >
                Join Club
              </Link>
            )}
          </div>
        </div>
      </header>

      {/* Slide-out Side Navbar Drawer */}
      {drawerOpen && (
        <div
          onClick={() => setDrawerOpen(false)}
          style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: 'rgba(0, 0, 0, 0.52)',
            zIndex: 85,
          }}
        />
      )}

      <aside
        aria-label="Site Side Navigation"
        className={`public-drawer ${drawerOpen ? 'is-open' : ''}`}
        style={{
          position: 'fixed',
          top: 0,
          left: 0,
          bottom: 0,
          width: 290,
          maxWidth: '86vw',
          zIndex: 90,
          backgroundColor: 'var(--bg-elevated)',
          borderRight: '1px solid var(--border-subtle)',
          boxShadow: 'var(--shadow-elevated)',
          padding: '20px 18px',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          gap: 18,
          overflowY: 'auto',
          transform: drawerOpen ? 'translateX(0)' : 'translateX(-100%)',
          transition: 'transform 220ms var(--ease-out)',
        }}
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <Link to="/" onClick={() => setDrawerOpen(false)} className="brand-mark">
              <span className="brand-icon">
                <Dumbbell size={17} />
              </span>
              <span>{gymName}</span>
            </Link>
            <button
              type="button"
              onClick={() => setDrawerOpen(false)}
              className="btn btn-ghost btn-sm"
              aria-label="Close side navigation"
            >
              <X size={17} />
            </button>
          </div>

          <nav style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
            {navItems.map(({ to, label, Icon }) => {
              const active = to.includes('#')
                ? location.pathname === '/' && location.hash === `#${to.split('#')[1]}`
                : location.pathname === to && !location.hash;
              return (
                <Link
                  key={to}
                  to={to}
                  onClick={() => setDrawerOpen(false)}
                  className={`btn sidebar-nav-btn ${active ? 'btn-primary' : 'btn-ghost'}`}
                >
                  <Icon size={16} />
                  <span>{label}</span>
                </Link>
              );
            })}
          </nav>
        </div>

        {/* Theme Switcher + Account Actions Footer */}
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            gap: 12,
            padding: 14,
            borderRadius: 'var(--radius-md)',
            backgroundColor: 'var(--bg-surface)',
            border: '1px solid var(--border-subtle)',
          }}
        >
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            <span
              className="mono"
              style={{
                fontSize: '0.68rem',
                fontWeight: 700,
                letterSpacing: '0.09em',
                textTransform: 'uppercase',
                color: 'var(--text-muted)',
              }}
            >
              Appearance
            </span>
            <ThemeToggle variant="segmented" />
          </div>

          <div style={{ borderTop: '1px solid var(--border-subtle)', paddingTop: 12, display: 'flex', flexDirection: 'column', gap: 8 }}>
            {user ? (
              <>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, marginBottom: 2 }}>
                  <div style={{ minWidth: 0 }}>
                    <div style={{ fontSize: '0.86rem', fontWeight: 700, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                      {user.name}
                    </div>
                    <div style={{ fontSize: '0.72rem', color: 'var(--text-secondary)', textTransform: 'capitalize' }}>
                      {user.role} Account
                    </div>
                  </div>
                </div>
                <Link
                  to={portalPath}
                  onClick={() => setDrawerOpen(false)}
                  className="btn btn-primary btn-sm"
                  style={{ width: '100%' }}
                >
                  Open Dashboard
                  <ArrowRight size={14} />
                </Link>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
                  <span style={{ fontSize: '0.78rem', fontWeight: 600, color: 'var(--text-secondary)' }}>
                    Sign out
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      clearAuth();
                      setDrawerOpen(false);
                      navigate('/login');
                    }}
                    className="expand-pill-btn expand-pill-logout"
                    aria-label="Logout"
                    title="Logout"
                  >
                    <span className="expand-pill-btn__icon">
                      <LogOut size={16} />
                    </span>
                    <span className="expand-pill-btn__text">Logout</span>
                  </button>
                </div>
              </>
            ) : (
              <>
                <Link
                  to="/login?mode=register"
                  onClick={() => setDrawerOpen(false)}
                  className="btn btn-primary btn-sm"
                  style={{ width: '100%' }}
                >
                  <UserPlus size={14} />
                  Join Club
                </Link>
                <Link
                  to="/login"
                  onClick={() => setDrawerOpen(false)}
                  className="btn btn-secondary btn-sm"
                  style={{ width: '100%' }}
                >
                  <LogIn size={14} />
                  Member &amp; Staff Login
                </Link>
              </>
            )}
          </div>
        </div>
      </aside>
    </>
  );
}
