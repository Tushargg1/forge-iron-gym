import { lazy, Suspense, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  AlertTriangle,
  Award,
  Bell,
  Calendar,
  CheckCircle2,
  Clock,
  Flame,
  LogIn,
  LogOut,
  Menu,
  Plus,
  QrCode,
  ShieldCheck,
  Trash2,
  Users,
  X,
  MessageSquare,
  HelpCircle,
} from 'lucide-react';
import { apiFetch, clearAuth } from '../api';
import ThemeToggle from '../components/ThemeToggle';
import SidebarToggleButton from '../components/SidebarToggleButton';
import GlassSurface from '../components/official/GlassSurface';
import FlickeringGrid from '../components/FlickeringGrid';
import TrainerShowcase from '../components/TrainerShowcase';

const QrScannerModal = lazy(() => import('../components/QrScannerModal'));
import TrainerChatPanel from '../components/TrainerChatPanel';
import AdminQueryPanel from '../components/AdminQueryPanel';
import InstallAppButton from '../components/InstallAppButton';
import BrandLoader from '../components/BrandLoader';
import { formatClockTime, formatDuration } from '../utils/timeFormat';
import { useTabParam } from '../utils/useTabParam';

type StaffTab = 'attendance' | 'floor' | 'classes' | 'badges' | 'chats' | 'queries' | 'club';

const STAFF_TABS: readonly StaffTab[] = [
  'attendance',
  'floor',
  'classes',
  'badges',
  'chats',
  'queries',
  'club',
];

export default function StaffPortal() {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useTabParam<StaffTab>(STAFF_TABS, 'attendance');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [showQrScanner, setShowQrScanner] = useState(false);
  const [scanMode, setScanMode] = useState<'auto' | 'checkin' | 'checkout'>('auto');
  const [shiftNote, setShiftNote] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [badgeMemberId, setBadgeMemberId] = useState('');
  const [badgePresetId, setBadgePresetId] = useState('squat_100');
  const [badgeCustomLabel, setBadgeCustomLabel] = useState('');
  const [badgeNote, setBadgeNote] = useState('');
  const [badgeSaving, setBadgeSaving] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const navigate = useNavigate();

  async function handleAwardBadge(e: React.FormEvent) {
    e.preventDefault();
    const targetMemberId = badgeMemberId || (data?.activeMembers?.[0]?.id ?? '');
    if (!targetMemberId) {
      setFeedback({ type: 'err', text: 'Select an active gym member first.' });
      return;
    }
    setBadgeSaving(true);
    setFeedback(null);
    try {
      const res = await apiFetch<{ badge: any; awardedBadges: any[] }>('/member/trainer-badges', {
        method: 'POST',
        body: JSON.stringify({
          memberId: targetMemberId,
          badgeId: badgePresetId === '__custom__' ? '' : badgePresetId,
          customLabel: badgePresetId === '__custom__' ? badgeCustomLabel : '',
          note: badgeNote,
        }),
      });
      setData((prev: any) => (prev ? { ...prev, awardedBadges: res.awardedBadges } : prev));
      setBadgeCustomLabel('');
      setBadgeNote('');
      setFeedback({
        type: 'ok',
        text: `Awarded "${res.badge.label}" badge in person!`,
      });
    } catch (err: any) {
      setFeedback({ type: 'err', text: err.message });
    } finally {
      setBadgeSaving(false);
    }
  }

  async function handleRevokeBadge(id: string) {
    setFeedback(null);
    try {
      const res = await apiFetch<{ awardedBadges: any[] }>(`/member/trainer-badges/${id}`, {
        method: 'DELETE',
      });
      setData((prev: any) => (prev ? { ...prev, awardedBadges: res.awardedBadges } : prev));
      setFeedback({ type: 'ok', text: 'Badge removed from member.' });
    } catch (err: any) {
      setFeedback({ type: 'err', text: err.message });
    }
  }

  async function loadAll() {
    try {
      const res = await apiFetch('/member/staff-overview');
      setData(res);
    } catch (err: any) {
      if (err.message.toLowerCase().includes('auth') || err.message.includes('401')) {
        clearAuth();
        navigate('/login');
      } else if (err.message.toLowerCase().includes('staff')) {
        navigate('/portal');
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

  async function handleQrScan(qrCode: string) {
    setShowQrScanner(false);
    setSubmitting(true);
    setFeedback(null);
    try {
      const res = await apiFetch<{ action: 'checkin' | 'checkout'; record: any }>(
        '/member/checkin',
        {
          method: 'POST',
          body: JSON.stringify({
            qrCode,
            action: scanMode,
            note: shiftNote,
            workoutType: data?.user?.designation || 'Shift Duty',
          }),
        }
      );
      setShiftNote('');
      setFeedback({
        type: 'ok',
        text:
          res.action === 'checkout'
            ? `Exit marked at ${formatClockTime(res.record.checkOutTime)} (${formatDuration(
                res.record.durationMinutes
              )} logged).`
            : `Entry attendance marked at ${formatClockTime(res.record.checkInTime)}!`,
      });
      await loadAll();
    } catch (err: any) {
      setFeedback({ type: 'err', text: err.message });
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDismissAdminAlert(id: string) {
    setData((prev: any) =>
      prev
        ? { ...prev, adminAlerts: (prev.adminAlerts || []).filter((r: any) => r.id !== id) }
        : prev
    );
    try {
      await apiFetch(`/member/reminders/${id}/read`, { method: 'POST' });
    } catch {
      // ignore
    }
  }

  function openScanner(mode: 'auto' | 'checkin' | 'checkout') {
    setScanMode(mode);
    setShowQrScanner(true);
  }

  if (loading) {
    return (
      <BrandLoader
        fullScreen
        label="Loading Staff & Trainer Desk"
        sublabel="Checking shift timings, floor log, and trainer score..."
      />
    );
  }

  if (!data) return null;

  const {
    user,
    streaks,
    todayAttendance,
    recentAttendance,
    todayFloorLog,
    classes,
    trainerScore,
    memberRating,
    timingAlerts = [],
    adminAlerts = [],
    awardedBadges = [],
    badgeCatalog = [],
    activeMembers = [],
    settings,
  } = data;
  const isTrainer = user.role === 'trainer';
  const hasEntry = Boolean(todayAttendance);
  const hasExit = Boolean(todayAttendance?.checkOutTime);

  return (
    <div>
      {/* Mobile Header */}
      <header className="portal-mobile-bar">
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <SidebarToggleButton
            open={sidebarOpen}
            onToggle={() => setSidebarOpen((v) => !v)}
            ariaLabel={sidebarOpen ? 'Close menu' : 'Open menu'}
          />
          <Link to="/" className="brand-mark">
            <span>FORGE &amp; IRON · {isTrainer ? 'TRAINER' : 'STAFF'}</span>
          </Link>
        </div>
      </header>

      {sidebarOpen && (
        <div
          onClick={() => setSidebarOpen(false)}
          style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: 'rgba(0,0,0,0.45)',
            zIndex: 65,
          }}
        />
      )}

      <div className="portal-shell">
        <aside className={`portal-sidebar ${sidebarOpen ? 'is-open' : ''}`}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <Link to="/" className="brand-mark">
                <span>FORGE &amp; IRON</span>
              </Link>
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={() => setSidebarOpen(false)}
                style={{ display: sidebarOpen ? 'inline-flex' : 'none' }}
                aria-label="Close sidebar"
              >
                <X size={16} />
              </button>
            </div>

            <div
              style={{
                padding: 14,
                borderRadius: 'var(--radius-md)',
                backgroundColor: 'var(--bg-surface)',
                border: '1px solid var(--border-subtle)',
                display: 'flex',
                flexDirection: 'column',
                gap: 8,
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 6 }}>
                <span className={`badge ${isTrainer ? 'badge-accent' : 'badge-ok'}`}>
                  {isTrainer ? 'Trainer' : 'Operations Staff'}
                </span>
                <span className="mono tabular" style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>
                  {streaks.currentStreak}d streak
                </span>
              </div>
              <div style={{ fontWeight: 700, fontSize: '0.96rem' }}>{user.name}</div>
              <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>
                {user.designation || user.goal}
              </div>
              {user.shiftTiming && (
                <div className="mono tabular" style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>
                  Shift: {user.shiftTiming}
                </div>
              )}
            </div>

            <nav style={{ display: 'flex', flexDirection: 'column', gap: 4 }} aria-label="Staff Navigation">
              {(
                [
                  ['attendance', 'QR Entry & Exit', QrCode],
                  ['floor', 'Today Floor Log', Users],
                  ['classes', 'Classes & Schedule', Calendar],
                  ...(isTrainer
                    ? ([
                        ['badges', 'Award Badges', Award],
                        ['chats', 'Member Chats', MessageSquare],
                      ] as const)
                    : []),
                  ['queries', 'Admin Query', HelpCircle],
                  ['club', 'Facilities & Coaches', ShieldCheck],
                ] as const
              ).map(([key, label, Icon]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => {
                    setTab(key);
                    setSidebarOpen(false);
                  }}
                  className={`btn sidebar-nav-btn ${tab === key ? 'btn-primary' : 'btn-ghost'}`}
                >
                  <Icon size={16} />
                  <span>{label}</span>
                </button>
              ))}
            </nav>
          </div>

          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              gap: 10,
              paddingTop: 14,
              borderTop: '1px solid var(--border-subtle)',
            }}
          >
            <InstallAppButton />
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
              <ThemeToggle />
              <button
                type="button"
                onClick={() => {
                  clearAuth();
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
          </div>
        </aside>

        <main key={tab} className="portal-main tab-panel-animate">
          {feedback && (
            <div
              role="status"
              style={{
                padding: '10px 14px',
                borderRadius: 'var(--radius-sm)',
                backgroundColor:
                  feedback.type === 'ok' ? 'var(--status-ok-soft)' : 'var(--status-danger-soft)',
                color: feedback.type === 'ok' ? 'var(--status-ok)' : 'var(--status-danger)',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                fontSize: '0.875rem',
              }}
            >
              <span>{feedback.text}</span>
              <button type="button" onClick={() => setFeedback(null)} className="btn btn-ghost btn-sm">
                <X size={14} />
              </button>
            </div>
          )}

          {tab === 'attendance' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
              {/* Live Trainer Timings Alerts & Admin Alerts */}
              {(adminAlerts.length > 0 || timingAlerts.length > 0) && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                  {adminAlerts.map((r: any) => (
                    <div
                      key={r.id}
                      className="panel"
                      style={{
                        padding: '12px 16px',
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        gap: 12,
                        borderColor: 'var(--accent)',
                        backgroundColor: 'var(--accent-soft)',
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                        <Bell size={18} color="var(--accent)" />
                        <div>
                          <div style={{ fontWeight: 700, fontSize: '0.92rem' }}>{r.title}</div>
                          <div style={{ fontSize: '0.83rem', color: 'var(--text-secondary)' }}>{r.message}</div>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleDismissAdminAlert(r.id)}
                        className="btn btn-ghost btn-sm"
                        aria-label="Dismiss alert"
                      >
                        <X size={14} />
                      </button>
                    </div>
                  ))}
                  {timingAlerts.map((alt: any) => (
                    <div
                      key={alt.id}
                      className="panel"
                      style={{
                        padding: '12px 16px',
                        display: 'flex',
                        alignItems: 'center',
                        gap: 10,
                        borderColor:
                          alt.severity === 'danger'
                            ? 'rgba(225, 75, 75, 0.45)'
                            : alt.severity === 'warn'
                            ? 'rgba(217, 119, 6, 0.45)'
                            : 'var(--accent)',
                        backgroundColor:
                          alt.severity === 'danger'
                            ? 'var(--status-danger-soft)'
                            : alt.severity === 'warn'
                            ? 'var(--status-warn-soft)'
                            : 'var(--bg-surface)',
                      }}
                    >
                      {alt.severity === 'accent' ? (
                        <Clock size={18} color="var(--accent)" />
                      ) : (
                        <AlertTriangle
                          size={18}
                          color={alt.severity === 'danger' ? 'var(--status-danger)' : 'var(--status-warn)'}
                        />
                      )}
                      <div>
                        <div style={{ fontWeight: 700, fontSize: '0.9rem' }}>{alt.title}</div>
                        <div style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>{alt.message}</div>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {/* Obsidian Trainer / Staff Command Hero Banner */}
              <div
                className="obsidian-card"
                style={{
                  position: 'relative',
                  overflow: 'hidden',
                  padding: '22px 24px',
                  borderRadius: 'var(--radius-lg)',
                  border: '1px solid rgba(255, 255, 255, 0.1)',
                  boxShadow: 'var(--shadow-elevated)',
                }}
              >
                <FlickeringGrid
                  squareSize={4}
                  gridGap={7}
                  color="#ea0029"
                  maxOpacity={0.18}
                  flickerChance={0.22}
                  style={{
                    zIndex: 0,
                    maskImage: 'radial-gradient(ellipse 90% 90% at 85% 30%, #000 30%, transparent 100%)',
                    WebkitMaskImage: 'radial-gradient(ellipse 90% 90% at 85% 30%, #000 30%, transparent 100%)',
                  }}
                />
                <div
                  style={{
                    position: 'relative',
                    zIndex: 1,
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 16,
                  }}
                >
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'flex-start',
                      flexWrap: 'wrap',
                      gap: 12,
                    }}
                  >
                    <div>
                      <span
                        className="mono"
                        style={{
                          fontSize: '0.7rem',
                          fontWeight: 700,
                          letterSpacing: '0.12em',
                          textTransform: 'uppercase',
                          color: '#ff6b85',
                        }}
                      >
                        {isTrainer ? 'Coach Command Center' : 'Operations Command Center'}
                      </span>
                      <h1
                        style={{
                          fontFamily: 'var(--font-slab)',
                          fontSize: 'clamp(1.45rem, 3vw, 2rem)',
                          fontWeight: 400,
                          textTransform: 'uppercase',
                          color: '#f5f2eb',
                          marginTop: 4,
                          lineHeight: 1.1,
                        }}
                      >
                        {user.name}
                      </h1>
                      <p style={{ color: 'rgba(245, 242, 235, 0.74)', fontSize: '0.88rem', marginTop: 6 }}>
                        {user.designation || user.role} ·{' '}
                        {!hasEntry
                          ? 'Scan reception QR to mark Entry Attendance'
                          : !hasExit
                          ? `On Duty since ${formatClockTime(todayAttendance.checkInTime)} — Scan QR to mark Exit`
                          : `Shift complete (${formatClockTime(todayAttendance.checkInTime)} – ${formatClockTime(
                              todayAttendance.checkOutTime
                            )})`}
                      </p>
                    </div>
                    <span className="badge badge-accent mono tabular">
                      {streaks.currentStreak}d streak
                    </span>
                  </div>

                  <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                    {!hasEntry && (
                      <button
                        type="button"
                        disabled={submitting}
                        className="btn btn-primary btn-sm"
                        onClick={() => openScanner('checkin')}
                      >
                        <LogIn size={15} />
                        Scan QR: Mark Entry
                      </button>
                    )}
                    {hasEntry && !hasExit && (
                      <button
                        type="button"
                        disabled={submitting}
                        className="btn btn-primary btn-sm"
                        onClick={() => openScanner('checkout')}
                      >
                        <LogOut size={15} />
                        Scan QR: Mark Exit
                      </button>
                    )}
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      onClick={() => setTab('floor')}
                      style={{
                        backgroundColor: 'rgba(255,255,255,0.08)',
                        borderColor: 'rgba(255,255,255,0.18)',
                        color: '#f5f2eb',
                      }}
                    >
                      <Users size={14} />
                      Floor Log
                    </button>
                    {isTrainer ? (
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        onClick={() => setTab('badges')}
                        style={{
                          backgroundColor: 'rgba(255,255,255,0.08)',
                          borderColor: 'rgba(255,255,255,0.18)',
                          color: '#f5f2eb',
                        }}
                      >
                        <Award size={14} />
                        Award Badges
                      </button>
                    ) : (
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        onClick={() => setTab('classes')}
                        style={{
                          backgroundColor: 'rgba(255,255,255,0.08)',
                          borderColor: 'rgba(255,255,255,0.18)',
                          color: '#f5f2eb',
                        }}
                      >
                        <Calendar size={14} />
                        Classes
                      </button>
                    )}
                  </div>
                </div>
              </div>

              {/* KPI Strip */}
              <div className="kpi-grid">
                <div className="panel panel-interactive kpi-card">
                  <div className="kpi-head">
                    <span>Entry Time Today</span>
                    <span className="stat-icon-chip"><LogIn size={16} /></span>
                  </div>
                  <div className="kpi-value" style={{ fontSize: '1.3rem' }}>
                    {hasEntry ? formatClockTime(todayAttendance.checkInTime) : 'Not Marked'}
                  </div>
                </div>
                <div className="panel kpi-card">
                  <div className="kpi-head">
                    <span>Exit Time Today</span>
                    <span className="stat-icon-chip"><LogOut size={16} /></span>
                  </div>
                  <div className="kpi-value" style={{ fontSize: '1.3rem' }}>
                    {hasExit ? formatClockTime(todayAttendance.checkOutTime) : hasEntry ? 'On Floor' : '—'}
                  </div>
                </div>
                <div className="panel kpi-card">
                  <div className="kpi-head">
                    <span>Attendance Streak</span>
                    <span className="stat-icon-chip"><Flame size={16} /></span>
                  </div>
                  <div className="kpi-value" style={{ color: 'var(--accent)' }}>
                    {streaks.currentStreak} days
                  </div>
                </div>
                <div className="panel kpi-card">
                  <div className="kpi-head">
                    <span>Total Shifts</span>
                    <span className="stat-icon-chip"><CheckCircle2 size={16} /></span>
                  </div>
                  <div className="kpi-value">{streaks.totalCheckIns}</div>
                </div>
                <div className="panel kpi-card">
                  <div className="kpi-head">
                    <span>{isTrainer ? 'Trainer Score' : 'Staff Score'}</span>
                    <span className="stat-icon-chip"><Award size={16} /></span>
                  </div>
                  <div className="kpi-value" style={{ color: 'var(--status-ok)' }}>
                    {trainerScore?.total ?? 0}/100
                  </div>
                  <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', marginTop: 2 }}>
                    {trainerScore?.tier || 'Active'} · {trainerScore?.punctualityPercent ?? 0}% on-time
                  </div>
                </div>
                {isTrainer && (
                  <div
                    className="panel kpi-card"
                    style={{ cursor: 'pointer' }}
                    onClick={() => setTab('badges')}
                  >
                    <div className="kpi-head">
                      <span>Badges Awarded</span>
                      <span className="stat-icon-chip"><Award size={16} /></span>
                    </div>
                    <div className="kpi-value" style={{ color: 'var(--accent)' }}>
                      {awardedBadges.length}
                    </div>
                    <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', marginTop: 2 }}>
                      Tap to award or view history
                    </div>
                  </div>
                )}
              </div>

              {/* Trainer Score Breakdown */}
              {trainerScore && (
                <div className="panel" style={{ padding: 20, display: 'flex', flexDirection: 'column', gap: 12 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
                    <div>
                      <h2 style={{ fontSize: '1.1rem', fontWeight: 700 }}>
                        {isTrainer ? 'Trainer Performance Score Breakdown' : 'Staff Attendance Score Breakdown'}
                      </h2>
                      <p style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
                        Scored out of 100 from 30-day punctuality ({user.shiftTiming || 'Daily Shift'}), streak consistency, QR Exit scans, and class delivery.
                      </p>
                    </div>
                    <span className="badge badge-ok mono tabular" style={{ fontSize: '0.85rem' }}>
                      {trainerScore.total} / 100 · {trainerScore.tier}
                    </span>
                  </div>
                  <div
                    style={{
                      display: 'grid',
                      gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))',
                      gap: 10,
                    }}
                  >
                    {[
                      ['On-Time Entry', trainerScore.breakdown.punctuality, 35],
                      ['Shift Consistency', trainerScore.breakdown.consistency, 30],
                      ['Exit QR Compliance', trainerScore.breakdown.exitCompliance, 20],
                      [isTrainer ? 'Class Delivery' : 'Floor Reliability', trainerScore.breakdown.classDelivery, 15],
                    ].map(([label, val, max]) => (
                      <div
                        key={String(label)}
                        style={{
                          padding: '10px 12px',
                          borderRadius: 'var(--radius-sm)',
                          backgroundColor: 'var(--bg-surface)',
                          border: '1px solid var(--border-subtle)',
                        }}
                      >
                        <div style={{ fontSize: '0.76rem', color: 'var(--text-secondary)' }}>{label}</div>
                        <div className="mono tabular" style={{ fontWeight: 700, fontSize: '1rem', marginTop: 2 }}>
                          {val} / {max}
                        </div>
                      </div>
                    ))}
                  </div>

                  {memberRating && (
                    <div
                      style={{
                        padding: 12,
                        borderRadius: 'var(--radius-sm)',
                        backgroundColor: 'var(--bg-surface)',
                        border: '1px solid var(--border-subtle)',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: 6,
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
                        <strong style={{ fontSize: '0.88rem' }}>
                          Anonymous Active-Member Score
                        </strong>
                        <span className="badge badge-accent mono tabular">
                          {memberRating.averageRating
                            ? `${memberRating.averageRating}/5 ★ (${memberRating.ratingCount} active member${memberRating.ratingCount === 1 ? '' : 's'})`
                            : 'No active member ratings yet'}
                        </span>
                      </div>
                      {(memberRating.anonymousFeedback || []).length > 0 && (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                          {memberRating.anonymousFeedback.slice(0, 3).map((fb: any) => (
                            <div key={fb.id} style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                              ★ {fb.rating}/5 — &ldquo;{fb.comment}&rdquo;{' '}
                              <span style={{ color: 'var(--text-muted)' }}>(Anonymous active member)</span>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}

              {/* Unified QR Scanner Entry / Exit Action Card */}
              <div className="panel" style={{ padding: 24, display: 'flex', flexDirection: 'column', gap: 16 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
                  <div>
                    <h2 style={{ fontSize: '1.2rem', fontWeight: 700 }}>Staff Attendance &amp; Exit QR Terminal</h2>
                    <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginTop: 2 }}>
                      Use the gym reception QR code to clock Entry at arrival and Exit when leaving.
                    </p>
                  </div>
                  <span className={`badge ${hasExit ? 'badge-ok' : hasEntry ? 'badge-accent' : 'badge-warn'}`}>
                    {hasExit ? 'Completed Today' : hasEntry ? 'Checked In · Active' : 'Pending Entry'}
                  </span>
                </div>

                {!hasExit && (
                  <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', alignItems: 'flex-end' }}>
                    <label className="field" style={{ flex: '1 1 240px' }}>
                      <span className="field-label">Shift / Handover Note (optional)</span>
                      <input
                        className="input"
                        value={shiftNote}
                        onChange={(e) => setShiftNote(e.target.value)}
                        placeholder={
                          hasEntry
                            ? 'e.g. Closing checklists complete, weights re-racked'
                            : 'e.g. Morning platform supervision'
                        }
                      />
                    </label>
                    {!hasEntry ? (
                      <button
                        type="button"
                        disabled={submitting}
                        className="btn btn-primary"
                        onClick={() => openScanner('checkin')}
                      >
                        <QrCode size={17} />
                        Scan Gym QR — Mark Entry
                      </button>
                    ) : (
                      <button
                        type="button"
                        disabled={submitting}
                        className="btn btn-primary"
                        onClick={() => openScanner('checkout')}
                      >
                        <QrCode size={17} />
                        Scan Gym QR — Mark Exit
                      </button>
                    )}
                  </div>
                )}
              </div>

              {/* Recent Shift & Entry/Exit Table */}
              <div className="panel table-wrap">
                <div style={{ padding: '14px 18px', borderBottom: '1px solid var(--border-subtle)' }}>
                  <h3 style={{ fontSize: '1.05rem', fontWeight: 700 }}>Recent Attendance &amp; Exit Log</h3>
                </div>
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Date</th>
                      <th>Role / Assignment</th>
                      <th>Entry Time</th>
                      <th>Exit Time</th>
                      <th>Duration</th>
                      <th>Note</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(recentAttendance || []).map((a: any) => (
                      <tr key={a.id}>
                        <td className="mono tabular" style={{ fontWeight: 600 }}>{a.date}</td>
                        <td>{a.workoutType}</td>
                        <td className="mono tabular">{formatClockTime(a.checkInTime)}</td>
                        <td className="mono tabular">
                          {a.checkOutTime ? (
                            formatClockTime(a.checkOutTime)
                          ) : (
                            <span className="badge badge-accent">Active</span>
                          )}
                        </td>
                        <td className="mono tabular">{formatDuration(a.durationMinutes)}</td>
                        <td style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>{a.note || '—'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {tab === 'floor' && (
            <div className="panel table-wrap">
              <div style={{ padding: '16px 20px', borderBottom: '1px solid var(--border-subtle)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div>
                  <h2 style={{ fontSize: '1.2rem', fontWeight: 700 }}>Today&apos;s Live Floor Log</h2>
                  <p style={{ fontSize: '0.84rem', color: 'var(--text-secondary)' }}>
                    Real-time check-ins and exits across members, trainers, and workers today.
                  </p>
                </div>
                <span className="badge badge-accent mono tabular">
                  {todayFloorLog.length} total entries
                </span>
              </div>
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Name</th>
                    <th>Role</th>
                    <th>Focus / Shift</th>
                    <th>Entry</th>
                    <th>Exit</th>
                    <th>Duration</th>
                  </tr>
                </thead>
                <tbody>
                  {todayFloorLog.length === 0 ? (
                    <tr>
                      <td colSpan={6} style={{ color: 'var(--text-secondary)' }}>
                        No check-ins recorded yet today.
                      </td>
                    </tr>
                  ) : (
                    todayFloorLog.map((row: any) => (
                      <tr key={row.id}>
                        <td style={{ fontWeight: 600 }}>{row.name}</td>
                        <td>
                          <span
                            className={`badge ${
                              row.role === 'trainer'
                                ? 'badge-accent'
                                : row.role === 'worker'
                                ? 'badge-ok'
                                : 'badge-neutral'
                            }`}
                          >
                            {row.role}
                          </span>
                        </td>
                        <td style={{ fontSize: '0.84rem' }}>{row.workoutType}</td>
                        <td className="mono tabular">{formatClockTime(row.checkInTime)}</td>
                        <td className="mono tabular">
                          {row.checkOutTime ? (
                            formatClockTime(row.checkOutTime)
                          ) : (
                            <span className="badge badge-ok">On Floor</span>
                          )}
                        </td>
                        <td className="mono tabular">{formatDuration(row.durationMinutes)}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          )}

          {tab === 'classes' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
              {isTrainer && (data.ptBookings?.length ?? 0) > 0 && (
                <div className="panel table-wrap">
                  <div style={{ padding: '14px 18px', borderBottom: '1px solid var(--border-subtle)' }}>
                    <h2 style={{ fontSize: '1.1rem', fontWeight: 700 }}>Your 1-on-1 PT Sessions</h2>
                  </div>
                  <table className="data-table">
                    <thead>
                      <tr>
                        <th>Date &amp; Time</th>
                        <th>Member</th>
                        <th>Focus Goal</th>
                      </tr>
                    </thead>
                    <tbody>
                      {data.ptBookings.map((b: any) => (
                        <tr key={b.id}>
                          <td className="mono tabular" style={{ fontWeight: 600 }}>{b.date} · {b.slotTime} ({b.durationMin}m)</td>
                          <td style={{ fontWeight: 600 }}>{b.memberName}</td>
                          <td style={{ fontSize: '0.84rem', color: 'var(--text-secondary)' }}>{b.goalNote || '1-on-1 Coaching'}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              <h2 style={{ fontSize: '1.2rem', fontWeight: 700 }}>
                {isTrainer ? 'Club Schedule & Your Assigned Classes' : 'Weekly Club Class Schedule'}
              </h2>
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 300px), 1fr))',
                  gap: 16,
                }}
              >
                {(classes || []).map((cls: any) => (
                  <div
                    key={cls.id}
                    className="panel"
                    style={{
                      padding: 20,
                      borderColor: cls.isMyClass ? 'var(--accent)' : undefined,
                      display: 'flex',
                      flexDirection: 'column',
                      gap: 10,
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <span className={`badge ${cls.isMyClass ? 'badge-accent' : 'badge-neutral'}`}>
                        {cls.isMyClass ? 'Your Class' : cls.category}
                      </span>
                      <span className="mono tabular" style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                        {cls.dayOfWeek}
                      </span>
                    </div>
                    <div style={{ fontWeight: 700, fontSize: '1.05rem' }}>{cls.title}</div>
                    <div style={{ fontSize: '0.84rem', color: 'var(--text-secondary)' }}>
                      Coach: {cls.trainer} · {cls.location}
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
                      <span className="mono tabular" style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                        <Clock size={13} color="var(--accent)" />
                        {cls.startTime}–{cls.endTime}
                      </span>
                      <span className="mono tabular">
                        {cls.enrolledCount}/{cls.capacity} booked
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {tab === 'badges' && isTrainer && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
              <form
                onSubmit={handleAwardBadge}
                className="panel"
                style={{ padding: 22, display: 'flex', flexDirection: 'column', gap: 16 }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
                  <div>
                    <h2 style={{ fontSize: '1.2rem', fontWeight: 700 }}>
                      Award Verified Badge to Member
                    </h2>
                    <p style={{ fontSize: '0.84rem', color: 'var(--text-secondary)', marginTop: 2 }}>
                      Milestones must be witnessed in front of a club trainer before adding to a member&apos;s profile.
                    </p>
                  </div>
                  <span className="badge badge-accent mono tabular">
                    {awardedBadges.length} Badges Awarded by You
                  </span>
                </div>

                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 200px), 1fr))',
                    gap: 12,
                    alignItems: 'end',
                  }}
                >
                  <label className="field">
                    <span className="field-label">Select Active Member</span>
                    <select
                      className="select"
                      required
                      value={badgeMemberId || activeMembers[0]?.id || ''}
                      onChange={(e) => setBadgeMemberId(e.target.value)}
                    >
                      {activeMembers.map((m: any) => (
                        <option key={m.id} value={m.id}>
                          {m.name} ({m.membershipPlan})
                        </option>
                      ))}
                    </select>
                  </label>

                  <label className="field">
                    <span className="field-label">Milestone Badge</span>
                    <select
                      className="select"
                      value={badgePresetId}
                      onChange={(e) => setBadgePresetId(e.target.value)}
                    >
                      {badgeCatalog.map((b: any) => (
                        <option key={b.id} value={b.id}>
                          {b.label}
                        </option>
                      ))}
                      <option value="__custom__">+ Custom Milestone Badge</option>
                    </select>
                  </label>

                  {badgePresetId === '__custom__' && (
                    <label className="field">
                      <span className="field-label">Custom Badge Title</span>
                      <input
                        className="input"
                        required
                        value={badgeCustomLabel}
                        onChange={(e) => setBadgeCustomLabel(e.target.value)}
                        placeholder="e.g. Clean 80 kg Snatch"
                      />
                    </label>
                  )}

                  <label className="field">
                    <span className="field-label">Witness / Verification Note</span>
                    <input
                      className="input"
                      value={badgeNote}
                      onChange={(e) => setBadgeNote(e.target.value)}
                      placeholder="e.g. Clean depth verified on Platform 1"
                    />
                  </label>
                </div>

                <div>
                  <button type="submit" className="btn btn-primary btn-sm" disabled={badgeSaving || activeMembers.length === 0}>
                    <Plus size={15} />
                    {badgeSaving ? 'Awarding...' : 'Add Badge to Member'}
                  </button>
                </div>
              </form>

              <div className="panel" style={{ padding: 20, display: 'flex', flexDirection: 'column', gap: 14 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
                  <div>
                    <h3 style={{ fontSize: '1.05rem', fontWeight: 700 }}>
                      Your Trainer Profile — Awarded Badges Log
                    </h3>
                    <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginTop: 2 }}>
                      Total given: <strong>{awardedBadges.length}</strong> · Removing your trainer account revokes all badges you issued.
                    </p>
                  </div>
                </div>
                {awardedBadges.length === 0 ? (
                  <div style={{ fontSize: '0.86rem', color: 'var(--text-secondary)' }}>
                    No badges awarded yet. Use the form above after witnessing a member&apos;s milestone in person.
                  </div>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                    {awardedBadges.map((b: any) => (
                      <div
                        key={b.id}
                        style={{
                          padding: '12px 14px',
                          borderRadius: 'var(--radius-sm)',
                          backgroundColor: 'var(--bg-surface)',
                          border: '1px solid var(--border-subtle)',
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'flex-start',
                          gap: 12,
                        }}
                      >
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 4, minWidth: 0 }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                            <span className="badge badge-accent">
                              <Award size={12} />
                              {b.label}
                            </span>
                            <span style={{ fontSize: '0.88rem' }}>
                              to <strong>{b.memberName}</strong>
                            </span>
                          </div>
                          <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                            {b.note || 'Verified in front of coach'}
                          </div>
                          <div className="mono tabular" style={{ fontSize: '0.75rem', color: 'var(--text-muted)', whiteSpace: 'nowrap' }}>
                            {b.awardedDate}
                            {b.awardedAt ? ` · ${formatClockTime(b.awardedAt)}` : ''}
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleRevokeBadge(b.id)}
                          className="btn btn-secondary btn-sm"
                          aria-label={`Revoke ${b.label} from ${b.memberName}`}
                          style={{ padding: '0 9px', flexShrink: 0 }}
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {tab === 'chats' && isTrainer && (
            <TrainerChatPanel mode="trainer" currentUserId={user.id} />
          )}

          {tab === 'queries' && <AdminQueryPanel />}

          {tab === 'club' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 22 }}>
              <h2 style={{ fontSize: '1.2rem', fontWeight: 700 }}>Coaching Team</h2>
              <TrainerShowcase trainers={settings?.trainers || []} compact />
            </div>
          )}
        </main>
      </div>

      {showQrScanner && (
        <Suspense fallback={null}>
          <QrScannerModal
            title={
              scanMode === 'checkout'
                ? 'Scan Gym QR — Exit Marker'
                : 'Scan Gym QR — Entry Attendance'
            }
            onScan={handleQrScan}
            onClose={() => setShowQrScanner(false)}
          />
        </Suspense>
      )}
      {/* Mobile Bottom Navigation Bar */}
      <nav className="mobile-bottom-nav" aria-label="Staff Mobile Navigation">
        <GlassSurface
          width="100%"
          height="100%"
          borderRadius={22}
          frost={18}
          refraction={0.75}
          dispersion={0.35}
          saturation={1.4}
          shadow={0.45}
          style={{ width: '100%' }}
        >
          <div className="mobile-bottom-nav__inner">
            {(
              [
                ['attendance', 'QR', QrCode],
                ['floor', 'Floor', Users],
                ...(isTrainer
                  ? ([
                      ['badges', 'Badges', Award],
                      ['chats', 'Chats', MessageSquare],
                    ] as const)
                  : ([
                      ['classes', 'Classes', Calendar],
                      ['queries', 'Query', HelpCircle],
                    ] as const)),
              ] as const
            ).map(([key, label, Icon]) => (
              <button
                key={key}
                type="button"
                onClick={() => setTab(key)}
                className={`mobile-bottom-btn ${tab === key ? 'is-active' : ''}`}
              >
                <Icon size={18} />
                <span>{label}</span>
              </button>
            ))}
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="mobile-bottom-btn"
            >
              <Menu size={18} />
              <span>Menu</span>
            </button>
          </div>
        </GlassSurface>
      </nav>
    </div>
  );
}
