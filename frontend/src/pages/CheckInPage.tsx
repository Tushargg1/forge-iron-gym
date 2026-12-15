import { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { CheckCircle2, Dumbbell, Flame, QrCode, AlertTriangle } from 'lucide-react';
import { apiFetch, getToken } from '../api';
import ThemeToggle from '../components/ThemeToggle';

export default function CheckInPage() {
  const [searchParams] = useSearchParams();
  const code = searchParams.get('code') || '';
  const [workoutType, setWorkoutType] = useState('Strength');
  const [note, setNote] = useState('');
  const [status, setStatus] = useState<'ready' | 'submitting' | 'done' | 'error'>('ready');
  const [message, setMessage] = useState('');
  const [streak, setStreak] = useState<number | null>(null);
  const navigate = useNavigate();

  useEffect(() => {
    if (!getToken()) {
      const target = `/checkin${code ? `?code=${encodeURIComponent(code)}` : ''}`;
      navigate(`/login?redirect=${encodeURIComponent(target)}`, { replace: true });
    }
  }, [code, navigate]);

  async function handleConfirm(e: React.FormEvent) {
    e.preventDefault();
    setStatus('submitting');
    setMessage('');
    try {
      const res = await apiFetch<{ streaks: { currentStreak: number } }>('/member/checkin', {
        method: 'POST',
        body: JSON.stringify({ workoutType, note, qrCode: code }),
      });
      setStreak(res.streaks.currentStreak);
      setStatus('done');
      setMessage('QR verified and attendance marked! Redirecting to your Workout Plan...');
      setTimeout(() => {
        navigate('/portal?tab=workouts', { replace: true });
      }, 900);
    } catch (err: any) {
      setStatus('error');
      setMessage(err.message || 'Check-in failed');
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
            <Link to="/portal" className="btn btn-secondary btn-sm">
              Member Portal
            </Link>
          </div>
        </div>
      </header>

      <main className="container hero-backdrop" style={{ flex: 1, display: 'grid', placeItems: 'center', padding: '40px 24px' }}>
        <div className="panel" style={{ width: '100%', maxWidth: 440, padding: 28, display: 'flex', flexDirection: 'column', gap: 18 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <span className="stat-icon-chip">
              <QrCode size={18} />
            </span>
            <div>
              <h1 style={{ fontSize: '1.35rem', fontWeight: 700 }}>Gym QR Check-In</h1>
              <p style={{ fontSize: '0.84rem', color: 'var(--text-secondary)' }}>
                Scanned code: <span className="mono">{code || 'Missing'}</span>
              </p>
            </div>
          </div>

          {status === 'done' ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div
                style={{
                  padding: 16,
                  borderRadius: 'var(--radius-md)',
                  backgroundColor: 'var(--status-ok-soft)',
                  color: 'var(--status-ok)',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 10,
                }}
              >
                <CheckCircle2 size={20} />
                <div>
                  <strong>{message}</strong>
                  {streak !== null && (
                    <div className="mono tabular" style={{ fontSize: '0.875rem', marginTop: 2 }}>
                      <Flame size={14} style={{ verticalAlign: 'middle' }} /> Current streak: {streak} days
                    </div>
                  )}
                </div>
              </div>
              <Link to="/portal" className="btn btn-primary" style={{ width: '100%' }}>
                Go to Member Portal
              </Link>
            </div>
          ) : (
            <form onSubmit={handleConfirm} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              {status === 'error' && (
                <div
                  style={{
                    padding: '10px 12px',
                    borderRadius: 'var(--radius-sm)',
                    backgroundColor: 'var(--status-danger-soft)',
                    color: 'var(--status-danger)',
                    fontSize: '0.85rem',
                    display: 'flex',
                    alignItems: 'center',
                    gap: 8,
                  }}
                >
                  <AlertTriangle size={16} />
                  <span>{message}</span>
                </div>
              )}

              <label className="field">
                <span className="field-label">Today&apos;s Workout Focus</span>
                <select className="select" value={workoutType} onChange={(e) => setWorkoutType(e.target.value)}>
                  <option value="Strength">Strength &amp; Barbell</option>
                  <option value="Hypertrophy">Hypertrophy</option>
                  <option value="HIIT">HIIT &amp; Conditioning</option>
                  <option value="Olympic Lifting">Olympic Lifting</option>
                  <option value="Boxing">Boxing</option>
                  <option value="Mobility">Mobility &amp; Recovery</option>
                  <option value="Cardio">Cardio / Endurance</option>
                </select>
              </label>

              <label className="field">
                <span className="field-label">Session Note (optional)</span>
                <input
                  className="input"
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="e.g. Heavy squat 5x5"
                />
              </label>

              <button type="submit" className="btn btn-primary" disabled={status === 'submitting' || !code}>
                <CheckCircle2 size={17} />
                {status === 'submitting' ? 'Verifying QR...' : 'Confirm Attendance'}
              </button>
            </form>
          )}
        </div>
      </main>
    </div>
  );
}
