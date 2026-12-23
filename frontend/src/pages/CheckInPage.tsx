import { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { CheckCircle2, Dumbbell, Flame, QrCode, AlertTriangle, LogOut } from 'lucide-react';
import { apiFetch, getStoredUser, getToken } from '../api';
import ThemeToggle from '../components/ThemeToggle';
import CheckInTicketOverlay, { type CheckInTicketData } from '../components/CheckInTicketOverlay';
import { formatClockTime, formatDuration } from '../utils/timeFormat';

export default function CheckInPage() {
  const [searchParams] = useSearchParams();
  const code = searchParams.get('code') || '';
  const storedUser = getStoredUser();
  const isStaff = storedUser?.role === 'trainer' || storedUser?.role === 'worker';
  const [workoutType, setWorkoutType] = useState(
    isStaff ? storedUser?.designation || 'Shift Duty' : 'Strength'
  );
  const [note, setNote] = useState('');
  const [todayRecord, setTodayRecord] = useState<any>(null);
  const [status, setStatus] = useState<'ready' | 'submitting' | 'done' | 'error'>('ready');
  const [message, setMessage] = useState('');
  const [streak, setStreak] = useState<number | null>(null);
  const [ticket, setTicket] = useState<CheckInTicketData | null>(null);
  const [nextRoute, setNextRoute] = useState<string | null>(null);
  const navigate = useNavigate();

  const portalHome =
    storedUser?.role === 'admin'
      ? '/admin'
      : isStaff
      ? '/staff'
      : '/portal';

  useEffect(() => {
    if (!getToken()) {
      const target = `/checkin${code ? `?code=${encodeURIComponent(code)}` : ''}`;
      navigate(`/login?redirect=${encodeURIComponent(target)}`, { replace: true });
      return;
    }
    apiFetch<{ todayAttendance?: any }>('/member/dashboard')
      .then((res) => {
        if (res.todayAttendance) setTodayRecord(res.todayAttendance);
      })
      .catch(() => {});
  }, [code, navigate]);

  const isExitScan = Boolean(todayRecord && !todayRecord.checkOutTime);
  const alreadyCompleted = Boolean(todayRecord && todayRecord.checkOutTime);

  async function handleConfirm(e: React.FormEvent) {
    e.preventDefault();
    setStatus('submitting');
    setMessage('');
    try {
      const res = await apiFetch<{
        action: 'checkin' | 'checkout';
        record: any;
        streaks: { currentStreak: number };
      }>('/member/checkin', {
        method: 'POST',
        body: JSON.stringify({ workoutType, note, qrCode: code, action: 'auto' }),
      });
      setStreak(res.streaks.currentStreak);
      setTodayRecord(res.record);
      setStatus('done');
      const target =
        res.action === 'checkout'
          ? portalHome
          : isStaff || storedUser?.role === 'admin'
          ? portalHome
          : '/portal?tab=workouts';
      setNextRoute(target);
      setTicket({
        action: res.action,
        userName: storedUser?.name || 'Member',
        date: res.record?.date || new Date().toISOString().slice(0, 10),
        timeIso: res.action === 'checkout' ? res.record?.checkOutTime : res.record?.checkInTime,
        workoutType: res.record?.workoutType || workoutType,
        streakDays: res.streaks?.currentStreak ?? null,
        durationMinutes: res.record?.durationMinutes ?? null,
      });
      if (res.action === 'checkout') {
        setMessage(
          `Exit marked at ${formatClockTime(res.record.checkOutTime)} (${formatDuration(
            res.record.durationMinutes
          )}).`
        );
      } else {
        setMessage(
          isStaff
            ? `Entry attendance marked at ${formatClockTime(res.record.checkInTime)}!`
            : 'QR verified and entry marked!'
        );
      }
    } catch (err: any) {
      setStatus('error');
      setMessage(err.message || 'QR verification failed');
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
            <Link to={portalHome} className="btn btn-secondary btn-sm">
              {isStaff ? 'Staff Portal' : 'Member Portal'}
            </Link>
          </div>
        </div>
      </header>

      <main className="container hero-backdrop page-main" style={{ flex: 1, display: 'grid', placeItems: 'center' }}>
        <div className="panel" style={{ width: '100%', maxWidth: 450, padding: 28, display: 'flex', flexDirection: 'column', gap: 18 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <span className="stat-icon-chip">
              <QrCode size={18} />
            </span>
            <div>
              <h1 style={{ fontSize: '1.35rem', fontWeight: 700 }}>
                {isExitScan ? 'Gym QR Exit Marker' : 'Gym QR Entry & Attendance'}
              </h1>
              <p style={{ fontSize: '0.84rem', color: 'var(--text-secondary)' }}>
                {storedUser?.name} ({storedUser?.role}) · Code:{' '}
                <span className="mono">{code || 'Missing'}</span>
              </p>
            </div>
          </div>

          {alreadyCompleted && status !== 'done' ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div
                style={{
                  padding: 16,
                  borderRadius: 'var(--radius-md)',
                  backgroundColor: 'var(--status-ok-soft)',
                  color: 'var(--status-ok)',
                }}
              >
                <strong>Entry &amp; Exit already completed today.</strong>
                <div className="mono tabular" style={{ fontSize: '0.85rem', marginTop: 4 }}>
                  In: {formatClockTime(todayRecord.checkInTime)} · Out:{' '}
                  {formatClockTime(todayRecord.checkOutTime)} (
                  {formatDuration(todayRecord.durationMinutes)})
                </div>
              </div>
              <Link to={portalHome} className="btn btn-primary" style={{ width: '100%' }}>
                Return to Portal
              </Link>
            </div>
          ) : status === 'done' ? (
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
              <Link to={portalHome} className="btn btn-primary" style={{ width: '100%' }}>
                Continue to Portal
              </Link>
            </div>
          ) : (
            <form onSubmit={handleConfirm} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              {isExitScan && (
                <div
                  style={{
                    padding: '10px 12px',
                    borderRadius: 'var(--radius-sm)',
                    backgroundColor: 'var(--accent-soft)',
                    color: 'var(--accent)',
                    fontSize: '0.85rem',
                    fontWeight: 600,
                  }}
                >
                  Entry logged today at {formatClockTime(todayRecord.checkInTime)}. Confirm below to mark your Exit.
                </div>
              )}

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

              {!isExitScan && !isStaff && (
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
              )}

              {!isExitScan && isStaff && (
                <label className="field">
                  <span className="field-label">Shift / Role Assignment</span>
                  <input
                    className="input"
                    value={workoutType}
                    onChange={(e) => setWorkoutType(e.target.value)}
                    placeholder="Coaching / Operations Shift"
                  />
                </label>
              )}

              <label className="field">
                <span className="field-label">{isExitScan ? 'Exit Note (optional)' : 'Note (optional)'}</span>
                <input
                  className="input"
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder={isExitScan ? 'e.g. Closing checklists completed' : 'e.g. Heavy squat 5x5 or morning shift'}
                />
              </label>

              <button type="submit" className="btn btn-primary" disabled={status === 'submitting' || !code}>
                {isExitScan ? <LogOut size={17} /> : <CheckCircle2 size={17} />}
                {status === 'submitting'
                  ? 'Verifying QR...'
                  : isExitScan
                  ? 'Confirm Exit Check-Out'
                  : 'Confirm Entry Attendance'}
              </button>
            </form>
          )}
        </div>
      </main>

      {ticket && (
        <CheckInTicketOverlay
          ticket={ticket}
          onClose={() => {
            setTicket(null);
            if (nextRoute) navigate(nextRoute, { replace: true });
          }}
        />
      )}
    </div>
  );
}
