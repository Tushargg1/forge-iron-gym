import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Dumbbell,
  Flame,
  CheckCircle2,
  Trophy,
  Calendar,
  CreditCard,
  Bell,
  LogOut,
  Clock,
  Users,
  AlertTriangle,
  X,
  User,
  QrCode,
  MessageCircle,
  Activity,
} from 'lucide-react';
import { apiFetch, clearAuth } from '../api';
import ThemeToggle from '../components/ThemeToggle';
import QrScannerModal from '../components/QrScannerModal';
import WorkoutPlanner from '../components/WorkoutPlanner';
import { buildWhatsAppUrl } from '../utils/whatsapp';

type Tab = 'overview' | 'workouts' | 'leaderboard' | 'classes' | 'fees' | 'profile';

function buildLast30Days(): string[] {
  const days: string[] = [];
  const now = new Date();
  for (let i = 29; i >= 0; i--) {
    const d = new Date(now);
    d.setDate(now.getDate() - i);
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    days.push(`${y}-${m}-${day}`);
  }
  return days;
}

export default function MemberPortal() {
  const [tab, setTab] = useState<Tab>('overview');
  const [dashboard, setDashboard] = useState<any>(null);
  const [leaderboard, setLeaderboard] = useState<any[]>([]);
  const [classes, setClasses] = useState<any[]>([]);
  const [payments, setPayments] = useState<any[]>([]);
  const [workoutType, setWorkoutType] = useState('Strength');
  const [note, setNote] = useState('');
  const [loading, setLoading] = useState(true);
  const [checkingIn, setCheckingIn] = useState(false);
  const [showQrScanner, setShowQrScanner] = useState(false);
  const [togglingClassId, setTogglingClassId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [classFilter, setClassFilter] = useState<'All' | 'Class' | 'Event' | 'Workshop'>('All');
  const navigate = useNavigate();

  async function loadAll() {
    try {
      const [dashRes, lbRes, clsRes, payRes] = await Promise.all([
        apiFetch('/member/dashboard'),
        apiFetch('/member/leaderboard'),
        apiFetch('/member/classes'),
        apiFetch('/member/payments'),
      ]);
      setDashboard(dashRes);
      setLeaderboard(lbRes.leaderboard || []);
      setClasses(clsRes.classes || []);
      setPayments(payRes.payments || []);
    } catch (err: any) {
      if (err.message.toLowerCase().includes('auth') || err.message.includes('401')) {
        clearAuth();
        navigate('/login');
      } else {
        setFeedback({ type: 'err', text: err.message });
      }
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadAll();
  }, []);

  async function handleCheckInWithQr(qrCode: string) {
    setShowQrScanner(false);
    setCheckingIn(true);
    setFeedback(null);
    try {
      await apiFetch('/member/checkin', {
        method: 'POST',
        body: JSON.stringify({ workoutType, note, qrCode }),
      });
      setNote('');
      setFeedback({ type: 'ok', text: 'Gym QR verified! Daily attendance logged and streak updated.' });
      await loadAll();
    } catch (err: any) {
      setFeedback({ type: 'err', text: err.message });
    } finally {
      setCheckingIn(false);
    }
  }

  async function handleToggleClass(id: string) {
    setTogglingClassId(id);
    setFeedback(null);
    try {
      const res = await apiFetch<{ id: string; isBooked: boolean; enrolledCount: number }>(
        `/member/classes/${id}/toggle`,
        { method: 'POST' }
      );
      setClasses((prev) =>
        prev.map((c) =>
          c.id === id
            ? { ...c, isBooked: res.isBooked, enrolledCount: res.enrolledCount }
            : c
        )
      );
      setFeedback({
        type: 'ok',
        text: res.isBooked ? 'Spot reserved!' : 'Reservation cancelled.',
      });
    } catch (err: any) {
      setFeedback({ type: 'err', text: err.message });
    } finally {
      setTogglingClassId(null);
    }
  }

  async function handleDismissReminder(id: string) {
    try {
      await apiFetch(`/member/reminders/${id}/read`, { method: 'POST' });
      setDashboard((prev: any) => ({
        ...prev,
        reminders: prev.reminders.map((r: any) => (r.id === id ? { ...r, read: true } : r)),
      }));
    } catch {
      // ignore
    }
  }

  function handleLogout() {
    clearAuth();
    navigate('/login');
  }

  if (loading) {
    return (
      <div className="container" style={{ padding: '64px 24px', color: 'var(--text-secondary)' }}>
        Loading your member portal...
      </div>
    );
  }

  if (!dashboard) return null;

  const { user, streaks, feeInfo, attendanceDates, recentAttendance, reminders } = dashboard;
  const unreadReminders = (reminders || []).filter((r: any) => !r.read);
  const last30 = buildLast30Days();
  const dateSet = new Set<string>(attendanceDates || []);

  const filteredClasses = classes.filter((c) =>
    classFilter === 'All' ? true : c.category === classFilter
  );

  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
      {/* Topbar */}
      <header className="topbar">
        <div className="container topbar-inner">
          <Link to="/" className="brand-mark">
            <span className="brand-icon">
              <Dumbbell size={18} />
            </span>
            <span>FORGE &amp; IRON</span>
          </Link>

          <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
            <ThemeToggle />
            {user.role === 'admin' && (
              <Link to="/admin" className="btn btn-secondary btn-sm">
                Admin Panel
              </Link>
            )}
            <span style={{ fontSize: '0.875rem', color: 'var(--text-secondary)' }}>
              {user.name}
            </span>
            <button type="button" onClick={handleLogout} className="btn btn-ghost btn-sm">
              <LogOut size={15} />
              Sign Out
            </button>
          </div>
        </div>
      </header>

      <main className="container" style={{ padding: '28px 24px 64px', display: 'flex', flexDirection: 'column', gap: 24 }}>
        {/* Fee Due / Overdue Alert Banner */}
        {(feeInfo.status === 'overdue' || feeInfo.status === 'due_soon') && (
          <div
            role="status"
            style={{
              padding: '14px 18px',
              borderRadius: 'var(--radius-md)',
              backgroundColor:
                feeInfo.status === 'overdue'
                  ? 'var(--status-danger-soft)'
                  : 'var(--status-warn-soft)',
              border: `1px solid ${
                feeInfo.status === 'overdue'
                  ? 'rgba(225, 75, 75, 0.4)'
                  : 'rgba(229, 160, 13, 0.4)'
              }`,
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: 12,
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
              <AlertTriangle
                size={20}
                color={
                  feeInfo.status === 'overdue' ? 'var(--status-danger)' : 'var(--status-warn)'
                }
              />
              <div>
                <strong style={{ display: 'block', fontSize: '0.95rem' }}>
                  {feeInfo.status === 'overdue'
                    ? `Membership Fee Overdue by ${Math.abs(feeInfo.daysUntilDue)} days`
                    : `Membership Fee Due in ${feeInfo.daysUntilDue} days`}
                </strong>
                <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
                  {user.membershipPlan} (₹{Number(user.feeAmount).toLocaleString('en-IN')}) · Due date: {user.feeDueDate}
                </span>
              </div>
            </div>
            <button type="button" onClick={() => setTab('fees')} className="btn btn-secondary btn-sm">
              View Billing &amp; Receipts
            </button>
          </div>
        )}

        {/* Unread Admin Reminders */}
        {unreadReminders.length > 0 && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {unreadReminders.map((rem: any) => (
              <div
                key={rem.id}
                className="panel"
                style={{
                  padding: '12px 16px',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: 12,
                  borderColor: 'var(--border-strong)',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                  <Bell size={17} color="var(--accent)" />
                  <div>
                    <div style={{ fontWeight: 600, fontSize: '0.9rem' }}>{rem.title}</div>
                    <div style={{ fontSize: '0.83rem', color: 'var(--text-secondary)' }}>
                      {rem.message}
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => handleDismissReminder(rem.id)}
                  className="btn btn-ghost btn-sm"
                  aria-label="Dismiss reminder"
                >
                  <X size={15} />
                </button>
              </div>
            ))}
          </div>
        )}

        {/* Tab Bar */}
        <div
          style={{
            display: 'flex',
            gap: 8,
            flexWrap: 'wrap',
            borderBottom: '1px solid var(--border-subtle)',
            paddingBottom: 14,
          }}
        >
          <button
            type="button"
            onClick={() => setTab('overview')}
            className={`btn btn-sm ${tab === 'overview' ? 'btn-primary' : 'btn-secondary'}`}
          >
            <Flame size={15} />
            Attendance &amp; Streaks
          </button>
          <button
            type="button"
            onClick={() => setTab('workouts')}
            className={`btn btn-sm ${tab === 'workouts' ? 'btn-primary' : 'btn-secondary'}`}
          >
            <Activity size={15} />
            Workout Plan &amp; Calories
          </button>
          <button
            type="button"
            onClick={() => setTab('leaderboard')}
            className={`btn btn-sm ${tab === 'leaderboard' ? 'btn-primary' : 'btn-secondary'}`}
          >
            <Trophy size={15} />
            Leaderboard
          </button>
          <button
            type="button"
            onClick={() => setTab('classes')}
            className={`btn btn-sm ${tab === 'classes' ? 'btn-primary' : 'btn-secondary'}`}
          >
            <Calendar size={15} />
            Classes &amp; Events
          </button>
          <button
            type="button"
            onClick={() => setTab('fees')}
            className={`btn btn-sm ${tab === 'fees' ? 'btn-primary' : 'btn-secondary'}`}
          >
            <CreditCard size={15} />
            Fees &amp; Reminders
          </button>
          <button
            type="button"
            onClick={() => setTab('profile')}
            className={`btn btn-sm ${tab === 'profile' ? 'btn-primary' : 'btn-secondary'}`}
          >
            <User size={15} />
            My Profile &amp; Logs
          </button>
        </div>

        {feedback && (
          <div
            role="status"
            style={{
              padding: '10px 14px',
              borderRadius: 'var(--radius-sm)',
              backgroundColor:
                feedback.type === 'ok' ? 'var(--status-ok-soft)' : 'var(--status-danger-soft)',
              color: feedback.type === 'ok' ? 'var(--status-ok)' : 'var(--status-danger)',
              fontSize: '0.875rem',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
            }}
          >
            <span>{feedback.text}</span>
            <button type="button" onClick={() => setFeedback(null)} className="btn btn-ghost btn-sm">
              <X size={14} />
            </button>
          </div>
        )}

        {/* OVERVIEW TAB */}
        {tab === 'overview' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 22 }}>
            {/* 4 Key Metrics */}
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 210px), 1fr))',
                gap: 14,
              }}
            >
              <div className="panel" style={{ padding: 20 }}>
                <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>Current Streak</div>
                <div className="mono tabular" style={{ fontSize: '2rem', fontWeight: 700, color: 'var(--accent)', marginTop: 4 }}>
                  {streaks.currentStreak} days
                </div>
              </div>
              <div className="panel" style={{ padding: 20 }}>
                <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>Longest Streak</div>
                <div className="mono tabular" style={{ fontSize: '2rem', fontWeight: 700, marginTop: 4 }}>
                  {streaks.longestStreak} days
                </div>
              </div>
              <div className="panel" style={{ padding: 20 }}>
                <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>Last 30 Days</div>
                <div className="mono tabular" style={{ fontSize: '2rem', fontWeight: 700, marginTop: 4 }}>
                  {streaks.last30Days} / 30
                </div>
              </div>
              <div className="panel" style={{ padding: 20 }}>
                <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>Total Check-Ins</div>
                <div className="mono tabular" style={{ fontSize: '2rem', fontWeight: 700, marginTop: 4 }}>
                  {streaks.totalCheckIns}
                </div>
              </div>
            </div>

            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 360px), 1fr))',
                gap: 20,
              }}
            >
              {/* Daily Check-In Card */}
              <div className="panel" style={{ padding: 24, display: 'flex', flexDirection: 'column', gap: 18 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div>
                    <h2 style={{ fontSize: '1.25rem', fontWeight: 600 }}>Daily Attendance</h2>
                    <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginTop: 2 }}>
                      Mark your session to extend your streak
                    </p>
                  </div>
                  {streaks.checkedInToday ? (
                    <span className="badge badge-ok">
                      <CheckCircle2 size={14} />
                      Checked In Today
                    </span>
                  ) : (
                    <span className="badge badge-warn">Not Checked In</span>
                  )}
                </div>

                {streaks.checkedInToday ? (
                  <div
                    style={{
                      padding: 18,
                      borderRadius: 'var(--radius-md)',
                      backgroundColor: 'var(--status-ok-soft)',
                      border: '1px solid rgba(46, 158, 107, 0.3)',
                      color: 'var(--text-primary)',
                    }}
                  >
                    <strong>Session logged for today.</strong>
                    <p style={{ fontSize: '0.875rem', color: 'var(--text-secondary)', marginTop: 4 }}>
                      Great work, {user.name}. Come back tomorrow to keep your{' '}
                      <span className="mono tabular">{streaks.currentStreak}-day</span> streak alive.
                    </p>
                  </div>
                ) : (
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      setShowQrScanner(true);
                    }}
                    style={{ display: 'flex', flexDirection: 'column', gap: 14 }}
                  >
                    <label className="field">
                      <span className="field-label">Workout Focus</span>
                      <select
                        className="select"
                        value={workoutType}
                        onChange={(e) => setWorkoutType(e.target.value)}
                      >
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
                        placeholder="e.g. Heavy squat 5x5 + sled push"
                      />
                    </label>
                    <button type="submit" className="btn btn-primary" disabled={checkingIn}>
                      <QrCode size={17} />
                      {checkingIn ? 'Verifying Gym QR...' : 'Scan Gym QR to Check In'}
                    </button>
                  </form>
                )}
              </div>

              {/* 30-Day Consistency Grid */}
              <div className="panel" style={{ padding: 24, display: 'flex', flexDirection: 'column', gap: 16 }}>
                <div>
                  <h2 style={{ fontSize: '1.25rem', fontWeight: 600 }}>30-Day Consistency Grid</h2>
                  <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginTop: 2 }}>
                    Each highlighted block marks a verified gym check-in
                  </p>
                </div>

                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(10, 1fr)',
                    gap: 8,
                  }}
                >
                  {last30.map((d) => {
                    const active = dateSet.has(d);
                    return (
                      <div
                        key={d}
                        title={`${d}${active ? ' — Checked in' : ' — Rest / Missed'}`}
                        style={{
                          aspectRatio: '1',
                          borderRadius: 'var(--radius-sm)',
                          backgroundColor: active ? 'var(--accent)' : 'var(--bg-surface)',
                          border: `1px solid ${
                            active ? 'var(--accent)' : 'var(--border-subtle)'
                          }`,
                          display: 'grid',
                          placeItems: 'center',
                          fontSize: '0.7rem',
                          fontFamily: 'var(--font-mono)',
                          color: active ? 'var(--accent-contrast)' : 'var(--text-muted)',
                          fontWeight: active ? 700 : 400,
                        }}
                      >
                        {d.slice(8)}
                      </div>
                    );
                  })}
                </div>

                <div style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
                  Recent sessions:{' '}
                  {(recentAttendance || [])
                    .slice(0, 3)
                    .map((a: any) => `${a.date} (${a.workoutType})`)
                    .join(', ') || 'No sessions yet'}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* WORKOUT PLAN & CALORIES TAB */}
        {tab === 'workouts' && <WorkoutPlanner />}

        {/* LEADERBOARD TAB */}
        {tab === 'leaderboard' && (
          <div className="panel table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Rank</th>
                  <th>Member</th>
                  <th>Plan</th>
                  <th>Current Streak</th>
                  <th>Longest Streak</th>
                  <th>Last 30 Days</th>
                  <th>Total Check-Ins</th>
                </tr>
              </thead>
              <tbody>
                {leaderboard.map((m, idx) => {
                  const isMe = m.id === user.id;
                  return (
                    <tr
                      key={m.id}
                      style={{
                        backgroundColor: isMe ? 'var(--accent-soft)' : undefined,
                      }}
                    >
                      <td className="mono tabular" style={{ fontWeight: 700 }}>
                        #{idx + 1}
                      </td>
                      <td>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                          <span style={{ fontWeight: 600 }}>{m.name}</span>
                          {isMe && <span className="badge badge-accent">You</span>}
                        </div>
                      </td>
                      <td style={{ color: 'var(--text-secondary)' }}>{m.membershipPlan}</td>
                      <td>
                        <span className="badge badge-accent mono tabular">
                          <Flame size={13} />
                          {m.currentStreak}d
                        </span>
                      </td>
                      <td className="mono tabular">{m.longestStreak}d</td>
                      <td className="mono tabular">{m.last30Days}</td>
                      <td className="mono tabular">{m.totalCheckIns}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {/* CLASSES & EVENTS TAB */}
        {tab === 'classes' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              {(['All', 'Class', 'Event', 'Workshop'] as const).map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setClassFilter(cat)}
                  className={`btn btn-sm ${classFilter === cat ? 'btn-primary' : 'btn-secondary'}`}
                >
                  {cat}
                </button>
              ))}
            </div>

            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 330px), 1fr))',
                gap: 16,
              }}
            >
              {filteredClasses.map((cls) => {
                const isFull = cls.enrolledCount >= cls.capacity && !cls.isBooked;
                return (
                  <div
                    key={cls.id}
                    className="panel panel-interactive"
                    style={{
                      padding: 20,
                      display: 'flex',
                      flexDirection: 'column',
                      justifyContent: 'space-between',
                      gap: 16,
                      borderLeft: cls.category !== 'Class' ? '3px solid var(--accent)' : undefined,
                    }}
                  >
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <span className="badge badge-neutral">{cls.category}</span>
                        <span className="mono tabular" style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
                          {cls.dayOfWeek} {cls.date ? `· ${cls.date}` : ''}
                        </span>
                      </div>
                      <h3 style={{ fontSize: '1.1rem', fontWeight: 600 }}>{cls.title}</h3>
                      <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
                        {cls.description}
                      </p>
                      <div style={{ fontSize: '0.83rem', color: 'var(--text-secondary)', display: 'flex', gap: 14, flexWrap: 'wrap', paddingTop: 4 }}>
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                          <Clock size={14} color="var(--accent)" />
                          <span className="mono tabular">{cls.startTime}–{cls.endTime}</span>
                        </span>
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                          <Users size={14} color="var(--accent)" />
                          <span className="mono tabular">{cls.enrolledCount}/{cls.capacity}</span>
                        </span>
                      </div>
                      <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>
                        Coach: {cls.trainer} · {cls.location}
                      </div>
                      <div className="capacity-track" aria-hidden="true">
                        <div
                          className="capacity-fill"
                          style={{
                            width: `${Math.min(100, Math.round((cls.enrolledCount / Math.max(1, cls.capacity)) * 100))}%`,
                          }}
                        />
                      </div>
                    </div>

                    <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                      <button
                        type="button"
                        disabled={togglingClassId === cls.id || isFull}
                        onClick={() => handleToggleClass(cls.id)}
                        className={`btn btn-sm ${cls.isBooked ? 'btn-secondary' : 'btn-primary'}`}
                        style={{ width: '100%' }}
                      >
                        {togglingClassId === cls.id
                          ? 'Updating...'
                          : cls.isBooked
                          ? 'Cancel Reservation'
                          : isFull
                          ? 'Class Full'
                          : 'Reserve Spot'}
                      </button>

                      {cls.isBooked && (
                        <a
                          href={buildWhatsAppUrl(
                            user.phone,
                            `Forge & Iron Session Reminder: "${cls.title}" (${cls.category}) on ${cls.dayOfWeek}${cls.date ? ` (${cls.date})` : ''} at ${cls.startTime}–${cls.endTime} with Coach ${cls.trainer} at ${cls.location}.`
                          )}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="btn btn-secondary btn-sm"
                          style={{ width: '100%', color: 'var(--status-ok)', borderColor: 'rgba(29, 122, 79, 0.35)' }}
                        >
                          <MessageCircle size={15} />
                          WhatsApp Session Reminder
                        </a>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* FEES & REMINDERS TAB */}
        {tab === 'fees' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
            <div
              className="panel"
              style={{
                padding: 24,
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 200px), 1fr))',
                gap: 18,
              }}
            >
              <div>
                <div style={{ fontSize: '0.83rem', color: 'var(--text-secondary)' }}>Active Plan</div>
                <div style={{ fontWeight: 700, fontSize: '1.15rem', marginTop: 4 }}>
                  {user.membershipPlan}
                </div>
              </div>
              <div>
                <div style={{ fontSize: '0.83rem', color: 'var(--text-secondary)' }}>Plan Fee</div>
                <div className="mono tabular" style={{ fontWeight: 700, fontSize: '1.15rem', marginTop: 4 }}>
                  ₹{Number(user.feeAmount).toLocaleString('en-IN')}
                </div>
              </div>
              <div>
                <div style={{ fontSize: '0.83rem', color: 'var(--text-secondary)' }}>Next Due Date</div>
                <div className="mono tabular" style={{ fontWeight: 700, fontSize: '1.15rem', marginTop: 4 }}>
                  {user.feeDueDate}
                </div>
              </div>
              <div>
                <div style={{ fontSize: '0.83rem', color: 'var(--text-secondary)' }}>Status</div>
                <div style={{ marginTop: 6 }}>
                  <span
                    className={`badge ${
                      feeInfo.status === 'paid'
                        ? 'badge-ok'
                        : feeInfo.status === 'due_soon'
                        ? 'badge-warn'
                        : 'badge-danger'
                    }`}
                  >
                    {feeInfo.status === 'paid'
                      ? 'Paid & Active'
                      : feeInfo.status === 'due_soon'
                      ? `Due in ${feeInfo.daysUntilDue}d`
                      : `Overdue (${Math.abs(feeInfo.daysUntilDue)}d)`}
                  </span>
                </div>
              </div>
            </div>

            <div className="panel table-wrap">
              <div style={{ padding: '16px 18px', borderBottom: '1px solid var(--border-subtle)' }}>
                <h2 style={{ fontSize: '1.1rem', fontWeight: 600 }}>Payment History</h2>
              </div>
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Paid Date</th>
                    <th>Plan</th>
                    <th>Amount</th>
                    <th>Method</th>
                    <th>Next Due Date</th>
                    <th>Note</th>
                  </tr>
                </thead>
                <tbody>
                  {payments.length === 0 ? (
                    <tr>
                      <td colSpan={6} style={{ color: 'var(--text-secondary)' }}>
                        No payment receipts recorded yet.
                      </td>
                    </tr>
                  ) : (
                    payments.map((p) => (
                      <tr key={p.id}>
                        <td className="mono tabular">{p.paidDate}</td>
                        <td>{p.plan}</td>
                        <td className="mono tabular">₹{Number(p.amount).toLocaleString('en-IN')}</td>
                        <td>{p.method}</td>
                        <td className="mono tabular">{p.nextDueDate}</td>
                        <td style={{ color: 'var(--text-secondary)' }}>{p.note}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* PROFILE & LOGS TAB */}
        {tab === 'profile' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
            <div className="panel" style={{ padding: 24, display: 'flex', flexDirection: 'column', gap: 18 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 16, flexWrap: 'wrap' }}>
                <div
                  style={{
                    width: 56,
                    height: 56,
                    borderRadius: 'var(--radius-pill)',
                    backgroundColor: user.avatarColor || 'var(--accent)',
                    display: 'grid',
                    placeItems: 'center',
                    fontWeight: 700,
                    fontSize: '1.25rem',
                    color: '#fff',
                  }}
                >
                  {user.name
                    .split(' ')
                    .map((n: string) => n[0])
                    .join('')
                    .slice(0, 2)}
                </div>
                <div>
                  <h2 style={{ fontSize: '1.35rem', fontWeight: 700 }}>{user.name}</h2>
                  <div style={{ fontSize: '0.875rem', color: 'var(--text-secondary)' }}>
                    {user.email} · Member ID: <span className="mono">{user.id}</span>
                  </div>
                </div>
              </div>

              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 190px), 1fr))',
                  gap: 16,
                  paddingTop: 16,
                  borderTop: '1px solid var(--border-subtle)',
                }}
              >
                <div>
                  <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>Phone</div>
                  <div className="mono" style={{ fontWeight: 600, marginTop: 4 }}>{user.phone || 'Not provided'}</div>
                </div>
                <div>
                  <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>Training Goal</div>
                  <div style={{ fontWeight: 600, marginTop: 4 }}>{user.goal}</div>
                </div>
                <div>
                  <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>Joined Date</div>
                  <div className="mono tabular" style={{ fontWeight: 600, marginTop: 4 }}>{user.joinedAt}</div>
                </div>
                <div>
                  <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>Membership Plan</div>
                  <div style={{ fontWeight: 600, marginTop: 4 }}>{user.membershipPlan}</div>
                </div>
                <div>
                  <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>Last Paid</div>
                  <div className="mono tabular" style={{ fontWeight: 600, marginTop: 4 }}>{user.lastPaidDate}</div>
                </div>
                <div>
                  <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>Next Fee Due</div>
                  <div className="mono tabular" style={{ fontWeight: 600, marginTop: 4 }}>{user.feeDueDate}</div>
                </div>
              </div>
            </div>

            <div className="panel table-wrap">
              <div style={{ padding: '16px 18px', borderBottom: '1px solid var(--border-subtle)' }}>
                <h3 style={{ fontSize: '1.1rem', fontWeight: 600 }}>Recent Workout Check-In Logs</h3>
              </div>
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Date</th>
                    <th>Workout Type</th>
                    <th>Session Note</th>
                    <th>Logged By</th>
                  </tr>
                </thead>
                <tbody>
                  {(recentAttendance || []).length === 0 ? (
                    <tr>
                      <td colSpan={4} style={{ color: 'var(--text-secondary)' }}>No check-ins logged yet.</td>
                    </tr>
                  ) : (
                    (recentAttendance || []).map((a: any) => (
                      <tr key={a.id}>
                        <td className="mono tabular">{a.date}</td>
                        <td style={{ fontWeight: 600 }}>{a.workoutType}</td>
                        <td style={{ color: 'var(--text-secondary)' }}>{a.note || '—'}</td>
                        <td><span className="badge badge-neutral">{a.markedBy}</span></td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </main>

      {showQrScanner && (
        <QrScannerModal
          onScan={handleCheckInWithQr}
          onClose={() => setShowQrScanner(false)}
        />
      )}
    </div>
  );
}
