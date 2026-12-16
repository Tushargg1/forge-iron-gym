import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Dumbbell, ArrowLeft, ShieldCheck, UserCheck, Wrench, Award } from 'lucide-react';
import { apiFetch, setAuth } from '../api';
import ThemeToggle from '../components/ThemeToggle';

function getHomePathForRole(role?: string) {
  if (role === 'admin') return '/admin';
  if (role === 'trainer' || role === 'worker') return '/staff';
  return '/portal';
}

export default function LoginPage() {
  const [searchParams] = useSearchParams();
  const initialMode = searchParams.get('mode') === 'register' ? 'register' : 'login';
  const redirectPath = searchParams.get('redirect');
  const [mode, setMode] = useState<'login' | 'register'>(initialMode);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [membershipPlan, setMembershipPlan] = useState('Quarterly Performance');
  const [goal, setGoal] = useState('Strength & Hypertrophy');
  const [emergencyContactName, setEmergencyContactName] = useState('');
  const [emergencyContactPhone, setEmergencyContactPhone] = useState('');
  const [medicalNotes, setMedicalNotes] = useState('');
  const [waiverAccepted, setWaiverAccepted] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const navigate = useNavigate();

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
      navigate(redirectPath || getHomePathForRole(res.user.role));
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
      <header className="topbar">
        <div className="container topbar-inner">
          <Link to="/" className="brand-mark">
            <span className="brand-icon">
              <Dumbbell size={18} />
            </span>
            <span>FORGE &amp; IRON</span>
          </Link>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <ThemeToggle />
            <Link to="/" className="btn btn-ghost btn-sm">
              <ArrowLeft size={15} />
              Back to Club
            </Link>
          </div>
        </div>
      </header>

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
            padding: '32px 20px',
          }}
        >
        <div
          className="panel"
          style={{
            width: '100%',
            maxWidth: 460,
            padding: 30,
            display: 'flex',
            flexDirection: 'column',
            gap: 22,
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
              <>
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
              </>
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
              <input
                className="input"
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
              />
            </label>

            {mode === 'register' && (
              <>
                <label className="field">
                  <span className="field-label">Membership Plan</span>
                  <select
                    className="select"
                    value={membershipPlan}
                    onChange={(e) => setMembershipPlan(e.target.value)}
                  >
                    <option value="Monthly Iron">Monthly Iron (₹1,999 / 30 days)</option>
                    <option value="Quarterly Performance">Quarterly Performance (₹4,999 / 90 days)</option>
                    <option value="Annual Elite">Annual Elite (₹14,999 / 365 days)</option>
                    <option value="Personal Coaching">Personal Coaching (₹6,999 / 30 days)</option>
                  </select>
                </label>

                <label className="field">
                  <span className="field-label">Primary Training Goal</span>
                  <input
                    className="input"
                    value={goal}
                    onChange={(e) => setGoal(e.target.value)}
                    placeholder="Strength & Hypertrophy"
                  />
                </label>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                  <label className="field">
                    <span className="field-label">Emergency Contact Name</span>
                    <input
                      className="input"
                      required
                      value={emergencyContactName}
                      onChange={(e) => setEmergencyContactName(e.target.value)}
                      placeholder="Parent / Spouse Name"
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
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
              <button
                type="button"
                className="btn btn-secondary"
                disabled={loading}
                onClick={() => quickLogin('aarav@forgeiron.gym', 'member123')}
                style={{
                  flexDirection: 'column',
                  gap: 2,
                  padding: '10px 12px',
                  height: 'auto',
                }}
              >
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: '0.875rem' }}>
                  <UserCheck size={15} color="var(--status-ok)" />
                  Demo Member
                </span>
                <span className="mono" style={{ fontSize: '0.7rem', color: 'var(--text-muted)', fontWeight: 400 }}>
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
                  padding: '10px 12px',
                  height: 'auto',
                }}
              >
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: '0.875rem' }}>
                  <ShieldCheck size={15} color="var(--accent)" />
                  Demo Admin
                </span>
                <span className="mono" style={{ fontSize: '0.7rem', color: 'var(--text-muted)', fontWeight: 400 }}>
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
                  padding: '10px 12px',
                  height: 'auto',
                }}
              >
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: '0.875rem' }}>
                  <Award size={15} color="var(--accent)" />
                  Demo Trainer
                </span>
                <span className="mono" style={{ fontSize: '0.7rem', color: 'var(--text-muted)', fontWeight: 400 }}>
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
                  padding: '10px 12px',
                  height: 'auto',
                }}
              >
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: '0.875rem' }}>
                  <Wrench size={15} color="var(--status-ok)" />
                  Demo Worker
                </span>
                <span className="mono" style={{ fontSize: '0.7rem', color: 'var(--text-muted)', fontWeight: 400 }}>
                  suresh@forgeiron.gym
                </span>
              </button>
            </div>
          </div>
        </div>
        </div>
      </main>
    </div>
  );
}
