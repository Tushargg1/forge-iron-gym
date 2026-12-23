import { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Eye, EyeOff, ShieldCheck, UserCheck, Wrench, Award } from 'lucide-react';
import { apiFetch, setAuth } from '../api';
import PublicHeader from '../components/PublicHeader';
import CookieConsentCard from '../components/CookieConsentCard';

function getHomePathForRole(role?: string) {
  if (role === 'admin') return '/admin';
  if (role === 'trainer' || role === 'worker') return '/staff';
  return '/portal';
}

export default function LoginPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialMode = searchParams.get('mode') === 'register' ? 'register' : 'login';
  const initialPlan = searchParams.get('plan') || '';
  const redirectPath = searchParams.get('redirect');
  const [mode, setMode] = useState<'login' | 'register'>(initialMode);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [membershipPlan, setMembershipPlan] = useState(initialPlan);
  const [goal, setGoal] = useState('');
  const [emergencyContactName, setEmergencyContactName] = useState('');
  const [emergencyContactPhone, setEmergencyContactPhone] = useState('');
  const [medicalNotes, setMedicalNotes] = useState('');
  const [waiverAccepted, setWaiverAccepted] = useState(true);
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [postSignupTarget, setPostSignupTarget] = useState<string | null>(null);
  const [postSignupName, setPostSignupName] = useState('');
  const navigate = useNavigate();

  useEffect(() => {
    setMode(searchParams.get('mode') === 'register' ? 'register' : 'login');
    setMembershipPlan(searchParams.get('plan') || '');
    setError('');
  }, [searchParams]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const endpoint = mode === 'login' ? '/auth/login' : '/auth/register';
      const payload =
        mode === 'login'
          ? { email, password }
          : {
              name,
              email,
              phone,
              password,
              membershipPlan,
              goal,
              emergencyContactName,
              emergencyContactPhone,
              medicalNotes,
              waiverAccepted,
            };

      const res = await apiFetch<{ token: string; user: any }>(endpoint, {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      setAuth(res.token, res.user);
      const target = redirectPath || getHomePathForRole(res.user.role);
      if (mode === 'register') {
        setPostSignupName(res.user.name || name);
        setPostSignupTarget(target);
      } else {
        navigate(target);
      }
    } catch (err: any) {
      setError(err.message || 'Authentication failed');
    } finally {
      setLoading(false);
    }
  }

  async function quickLogin(demoEmail: string, demoPassword: string) {
    setError('');
    setLoading(true);
    try {
      const res = await apiFetch<{ token: string; user: any }>('/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email: demoEmail, password: demoPassword }),
      });
      setAuth(res.token, res.user);
      navigate(redirectPath || getHomePathForRole(res.user.role));
    } catch (err: any) {
      setError(err.message || 'Quick login failed');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
      <PublicHeader />

      <main className="auth-split">
        <section className="auth-visual-pane">
          <div style={{ fontSize: '0.85rem', color: 'rgba(245, 242, 235, 0.78)', fontWeight: 500 }}>
            Indiranagar, Bengaluru · Est. 2024
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14, maxWidth: 440 }}>
            <h2 style={{ fontSize: 'clamp(1.8rem, 3.2vw, 2.8rem)', fontWeight: 700, color: 'var(--text-on-obsidian)' }}>
              Built for lifters who{' '}
              <span style={{ fontFamily: 'var(--font-serif)', fontWeight: 400, color: 'var(--accent)' }}>
                never miss
              </span>{' '}
              a session.
            </h2>
            <p style={{ color: 'rgba(245, 242, 235, 0.8)', fontSize: '0.95rem' }}>
              QR check-in streaks, intelligent body-tailored workout plans, class reservations, and transparent billing.
            </p>
          </div>
          <div style={{ fontSize: '0.82rem', color: 'rgba(245, 242, 235, 0.72)' }}>
            Mon–Sat 5:30 AM – 10:30 PM · Sun 6:30 AM – 9:00 PM
          </div>
        </section>

        <div
          style={{
            display: 'grid',
            placeItems: 'center',
            padding: '20px 14px 48px',
          }}
        >
        <div
          className="panel"
          style={{
            width: '100%',
            maxWidth: 480,
            padding: '22px 18px',
            display: 'flex',
            flexDirection: 'column',
            gap: 18,
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div>
              <h1 style={{ fontSize: '1.5rem', fontWeight: 700 }}>
                {mode === 'login' ? 'Portal Sign In' : 'Join Forge & Iron'}
              </h1>
              <p style={{ color: 'var(--text-secondary)', fontSize: '0.875rem', marginTop: 4 }}>
                {mode === 'login'
                  ? 'Sign in as Member, Trainer, Floor Staff, or Admin.'
                  : 'Create your member profile and start tracking attendance today.'}
              </p>
            </div>
          </div>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: '1fr 1fr',
              gap: 6,
              padding: 4,
              borderRadius: 'var(--radius-md)',
              backgroundColor: 'var(--bg-canvas)',
              border: '1px solid var(--border-subtle)',
            }}
          >
            <button
              type="button"
              onClick={() => {
                setMode('login');
                setError('');
                setSearchParams(redirectPath ? { redirect: redirectPath } : {});
              }}
              className={`btn btn-sm ${mode === 'login' ? 'btn-primary' : 'btn-ghost'}`}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('register');
                setError('');
                setSearchParams(
                  redirectPath ? { mode: 'register', redirect: redirectPath } : { mode: 'register' }
                );
              }}
              className={`btn btn-sm ${mode === 'register' ? 'btn-primary' : 'btn-ghost'}`}
            >
              New Member
            </button>
          </div>

          {error && (
            <div
              role="alert"
              style={{
                padding: '10px 12px',
                borderRadius: 'var(--radius-sm)',
                backgroundColor: 'var(--status-danger-soft)',
                border: '1px solid rgba(225, 75, 75, 0.35)',
                color: 'var(--status-danger)',
                fontSize: '0.875rem',
              }}
            >
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            {mode === 'register' && (
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 175px), 1fr))', gap: 10, alignItems: 'end' }}>
                <label className="field">
                  <span className="field-label">Full Name</span>
                  <input
                    className="input"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Rohan Kulkarni"
                  />
                </label>
                <label className="field">
                  <span className="field-label">Phone Number</span>
                  <input
                    className="input"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+91 98204 31290"
                  />
                </label>
              </div>
            )}

            <label className="field">
              <span className="field-label">Email Address</span>
              <input
                className="input"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@forgeiron.gym"
              />
            </label>

            <label className="field">
              <span className="field-label">Password</span>
              <div style={{ position: 'relative' }}>
                <input
                  className="input"
                  type={showPassword ? 'text' : 'password'}
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Min 6 characters"
                  style={{ paddingRight: 40 }}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  style={{
                    position: 'absolute',
                    right: 8,
                    top: '50%',
                    transform: 'translateY(-50%)',
                    border: 'none',
                    background: 'transparent',
                    color: 'var(--text-muted)',
                    padding: 4,
                    display: 'grid',
                    placeItems: 'center',
                  }}
                >
                  {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </label>

            {mode === 'register' && (
              <>
                <div
                  style={{
                    paddingTop: 10,
                    borderTop: '1px solid var(--border-subtle)',
                    fontSize: '0.72rem',
                    fontWeight: 700,
                    letterSpacing: '0.08em',
                    textTransform: 'uppercase',
                    color: 'var(--accent)',
                  }}
                >
                  Membership &amp; Safety Details
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 230px), 1fr))', gap: 10, alignItems: 'end' }}>
                  <label className="field">
                    <span className="field-label">Membership Plan</span>
                    <select
                      className="select"
                      required
                      value={membershipPlan}
                      onChange={(e) => setMembershipPlan(e.target.value)}
                    >
                      <option value="" disabled>
                        Select membership plan...
                      </option>
                      <option value="Monthly Iron">Monthly Iron (₹1,999 / 30d)</option>
                      <option value="Quarterly Performance">Quarterly Performance (₹4,999 / 90d)</option>
                      <option value="Annual Elite">Annual Elite (₹14,999 / 365d)</option>
                      <option value="Personal Coaching">Personal Coaching (₹6,999 / 30d)</option>
                    </select>
                  </label>

                  <label className="field">
                    <span className="field-label">Training Goal</span>
                    <input
                      className="input"
                      required
                      value={goal}
                      onChange={(e) => setGoal(e.target.value)}
                      placeholder="e.g. Strength & Hypertrophy"
                    />
                  </label>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 155px), 1fr))', gap: 10, alignItems: 'end' }}>
                  <label className="field">
                    <span className="field-label">Emergency Name</span>
                    <input
                      className="input"
                      required
                      value={emergencyContactName}
                      onChange={(e) => setEmergencyContactName(e.target.value)}
                      placeholder="Parent / Spouse"
                    />
                  </label>
                  <label className="field">
                    <span className="field-label">Emergency Phone</span>
                    <input
                      className="input"
                      required
                      value={emergencyContactPhone}
                      onChange={(e) => setEmergencyContactPhone(e.target.value)}
                      placeholder="+91 98..."
                    />
                  </label>
                </div>

                <label className="field">
                  <span className="field-label">Medical / Injury Notes (optional)</span>
                  <input
                    className="input"
                    value={medicalNotes}
                    onChange={(e) => setMedicalNotes(e.target.value)}
                    placeholder="e.g. None, or lower back / asthma note"
                  />
                </label>

                <label style={{ display: 'flex', alignItems: 'flex-start', gap: 8, fontSize: '0.8rem', color: 'var(--text-secondary)', cursor: 'pointer' }}>
                  <input
                    type="checkbox"
                    required
                    checked={waiverAccepted}
                    onChange={(e) => setWaiverAccepted(e.target.checked)}
                    style={{ marginTop: 3 }}
                  />
                  <span>
                    I accept the{' '}
                    <Link to="/legal#terms" target="_blank" style={{ color: 'var(--accent)', fontWeight: 600 }}>
                      Terms
                    </Link>
                    ,{' '}
                    <Link to="/legal#privacy" target="_blank" style={{ color: 'var(--accent)', fontWeight: 600 }}>
                      DPDP Privacy Policy
                    </Link>
                    , and{' '}
                    <Link to="/legal#waiver" target="_blank" style={{ color: 'var(--accent)', fontWeight: 600 }}>
                      Medical Liability Waiver
                    </Link>
                    .
                  </span>
                </label>
              </>
            )}

            <button type="submit" className="btn btn-primary" disabled={loading} style={{ marginTop: 6 }}>
              {loading
                ? 'Authenticating...'
                : mode === 'login'
                ? 'Sign In to Portal'
                : 'Create Member Account'}
            </button>
          </form>

          {/* Instant Demo Access */}
          <div
            style={{
              paddingTop: 16,
              borderTop: '1px solid var(--border-subtle)',
              display: 'flex',
              flexDirection: 'column',
              gap: 10,
            }}
          >
            <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', fontWeight: 500 }}>
              Quick Demo Login (1-Click)
            </span>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 126px), 1fr))', gap: 8 }}>
              <button
                type="button"
                className="btn btn-secondary"
                disabled={loading}
                onClick={() => quickLogin('aarav@forgeiron.gym', 'member123')}
                style={{
                  flexDirection: 'column',
                  gap: 2,
                  padding: '9px 10px',
                  height: 'auto',
                  minWidth: 0,
                }}
              >
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: '0.84rem' }}>
                  <UserCheck size={14} color="var(--status-ok)" />
                  Demo Member
                </span>
                <span className="mono" style={{ fontSize: '0.68rem', color: 'var(--text-muted)', fontWeight: 400, maxWidth: '100%', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                  aarav@forgeiron.gym
                </span>
              </button>
              <button
                type="button"
                className="btn btn-secondary"
                disabled={loading}
                onClick={() => quickLogin('admin@forgeiron.gym', 'admin123')}
                style={{
                  flexDirection: 'column',
                  gap: 2,
                  padding: '9px 10px',
                  height: 'auto',
                  minWidth: 0,
                }}
              >
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: '0.84rem' }}>
                  <ShieldCheck size={14} color="var(--accent)" />
                  Demo Admin
                </span>
                <span className="mono" style={{ fontSize: '0.68rem', color: 'var(--text-muted)', fontWeight: 400, maxWidth: '100%', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                  admin@forgeiron.gym
                </span>
              </button>
              <button
                type="button"
                className="btn btn-secondary"
                disabled={loading}
                onClick={() => quickLogin('vikram@forgeiron.gym', 'trainer123')}
                style={{
                  flexDirection: 'column',
                  gap: 2,
                  padding: '9px 10px',
                  height: 'auto',
                  minWidth: 0,
                }}
              >
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: '0.84rem' }}>
                  <Award size={14} color="var(--accent)" />
                  Demo Trainer
                </span>
                <span className="mono" style={{ fontSize: '0.68rem', color: 'var(--text-muted)', fontWeight: 400, maxWidth: '100%', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                  vikram@forgeiron.gym
                </span>
              </button>
              <button
                type="button"
                className="btn btn-secondary"
                disabled={loading}
                onClick={() => quickLogin('suresh@forgeiron.gym', 'worker123')}
                style={{
                  flexDirection: 'column',
                  gap: 2,
                  padding: '9px 10px',
                  height: 'auto',
                  minWidth: 0,
                }}
              >
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: '0.84rem' }}>
                  <Wrench size={14} color="var(--status-ok)" />
                  Demo Worker
                </span>
                <span className="mono" style={{ fontSize: '0.68rem', color: 'var(--text-muted)', fontWeight: 400, maxWidth: '100%', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                  suresh@forgeiron.gym
                </span>
              </button>
            </div>
          </div>
        </div>
        </div>
      </main>

      {postSignupTarget && (
        <CookieConsentCard
          userName={postSignupName}
          onAccept={() => navigate(postSignupTarget)}
        />
      )}
    </div>
  );
}
