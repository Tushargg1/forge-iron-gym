import { lazy, Suspense, useEffect, useState } from 'react';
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
  Activity,
  Menu,
  TrendingUp,
  MessageCircle,
  MessageSquareWarning,
  Star,
  MessageSquare,
  HelpCircle,
  Utensils,
  UserCheck,
  Award,
  Search,
  ArrowRight,
} from 'lucide-react';
import { apiFetch, clearAuth } from '../api';
import ThemeToggle from '../components/ThemeToggle';
import AthleteBadgesModal, { type AthleteBadgesModalSubject } from '../components/AthleteBadgesModal';
import GstInvoiceModal from '../components/GstInvoiceModal';
import WorkoutPlanner from '../components/WorkoutPlanner';

const QrScannerModal = lazy(() => import('../components/QrScannerModal'));
import TrainerShowcase from '../components/TrainerShowcase';
import TrainerChatPanel from '../components/TrainerChatPanel';
import AdminQueryPanel from '../components/AdminQueryPanel';
import PtBookingPanel from '../components/PtBookingPanel';
import NutritionTrackerPanel from '../components/NutritionTrackerPanel';
import InstallAppButton from '../components/InstallAppButton';
import BrandLoader from '../components/BrandLoader';
import MonthlyGoalMeter from '../components/MonthlyGoalMeter';
import GlassSurface from '../components/official/GlassSurface';
import CheckInTicketOverlay, { type CheckInTicketData } from '../components/CheckInTicketOverlay';
import { buildWhatsAppUrl } from '../utils/whatsapp';
import { formatClockTime, formatDuration } from '../utils/timeFormat';
import { useTabParam } from '../utils/useTabParam';

type Tab =
  | 'overview'
  | 'workouts'
  | 'history'
  | 'nutrition'
  | 'pt'
  | 'leaderboard'
  | 'classes'
  | 'fees'
  | 'chat'
  | 'queries'
  | 'complaints'
  | 'profile';

const MEMBER_TABS: readonly Tab[] = [
  'overview',
  'workouts',
  'history',
  'nutrition',
  'pt',
  'leaderboard',
  'classes',
  'fees',
  'chat',
  'queries',
  'complaints',
  'profile',
];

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
  const [tab, setTab] = useTabParam<Tab>(MEMBER_TABS, 'overview');
  const [dashboard, setDashboard] = useState<any>(null);
  const [leaderboard, setLeaderboard] = useState<any[]>([]);
  const [classes, setClasses] = useState<any[]>([]);
  const [payments, setPayments] = useState<any[]>([]);
  const [workoutData, setWorkoutData] = useState<any>(null);
  const [workoutType, setWorkoutType] = useState('Strength');
  const [note, setNote] = useState('');
  const [loading, setLoading] = useState(true);
  const [checkingIn, setCheckingIn] = useState(false);
  const [showQrScanner, setShowQrScanner] = useState(false);
  const [qrScanMode, setQrScanMode] = useState<'auto' | 'checkin' | 'checkout'>('auto');
  const [ratingTrainer, setRatingTrainer] = useState<any>(null);
  const [selectedAthleteBadges, setSelectedAthleteBadges] = useState<AthleteBadgesModalSubject | null>(null);
  const [showAllCoaches, setShowAllCoaches] = useState(false);
  const [checkInTicket, setCheckInTicket] = useState<CheckInTicketData | null>(null);
  const [ratingStars, setRatingStars] = useState(5);
  const [ratingComment, setRatingComment] = useState('');
  const [savingRating, setSavingRating] = useState(false);
  const [chatPeerId, setChatPeerId] = useState<string | null>(null);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [editingProfile, setEditingProfile] = useState(false);
  const [savingProfile, setSavingProfile] = useState(false);
  const [paymentNote, setPaymentNote] = useState('');
  const [requestingPay, setRequestingPay] = useState(false);
  const [complaintForm, setComplaintForm] = useState({
    category: 'Equipment',
    subject: '',
    message: '',
  });
  const [submittingComplaint, setSubmittingComplaint] = useState(false);
  const [profileForm, setProfileForm] = useState({
    name: '',
    phone: '',
    goal: '',
    age: 26,
    heightCm: 176,
    heightFixed: false,
    weightKg: 74,
    emergencyContactName: '',
    emergencyContactPhone: '',
    medicalNotes: '',
    squatKg: 0,
    benchKg: 0,
    deadliftKg: 0,
    ohpKg: 0,
    password: '',
  });
  const [receiptBill, setReceiptBill] = useState<any>(null);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [classFilter, setClassFilter] = useState<'All' | 'Class' | 'Event' | 'Workshop'>('All');
  const [classSearch, setClassSearch] = useState('');
  const navigate = useNavigate();

  async function loadAll() {
    try {
      const [dashRes, lbRes, clsRes, payRes, workRes] = await Promise.all([
        apiFetch('/member/dashboard'),
        apiFetch('/member/leaderboard'),
        apiFetch('/member/classes'),
        apiFetch('/member/payments'),
        apiFetch('/member/workout'),
      ]);
      setDashboard(dashRes);
      setLeaderboard(lbRes.leaderboard || []);
      setClasses(clsRes.classes || []);
      setPayments(payRes.payments || []);
      setWorkoutData(workRes);
      setProfileForm({
        name: dashRes.user.name || '',
        phone: dashRes.user.phone || '',
        goal: dashRes.user.goal || '',
        age: dashRes.user.age || workRes?.biometrics?.age || 26,
        heightCm: dashRes.user.heightCm || workRes?.biometrics?.heightCm || 174,
        heightFixed: Boolean(dashRes.user.heightFixed),
        weightKg: dashRes.user.weightKg || workRes?.biometrics?.weightKg || 72,
        emergencyContactName: dashRes.user.emergencyContactName || '',
        emergencyContactPhone: dashRes.user.emergencyContactPhone || '',
        medicalNotes: dashRes.user.medicalNotes || '',
        squatKg: dashRes.user.personalRecords?.squatKg || 0,
        benchKg: dashRes.user.personalRecords?.benchKg || 0,
        deadliftKg: dashRes.user.personalRecords?.deadliftKg || 0,
        ohpKg: dashRes.user.personalRecords?.ohpKg || 0,
        password: '',
      });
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
      const res = await apiFetch<{
        action?: 'checkin' | 'checkout';
        record?: any;
        streaks?: { currentStreak?: number };
      }>('/member/checkin', {
        method: 'POST',
        body: JSON.stringify({ workoutType, note, qrCode, action: qrScanMode }),
      });
      setNote('');
      const act = res.action === 'checkout' ? 'checkout' : 'checkin';
      setCheckInTicket({
        action: act,
        userName: dashboard?.user?.name || 'Member',
        date: res.record?.date || new Date().toISOString().slice(0, 10),
        timeIso: act === 'checkout' ? res.record?.checkOutTime : res.record?.checkInTime,
        workoutType: res.record?.workoutType || workoutType,
        streakDays: res.streaks?.currentStreak ?? dashboard?.streaks?.currentStreak ?? 1,
        durationMinutes: res.record?.durationMinutes ?? null,
      });
      if (act === 'checkout') {
        setFeedback({
          type: 'ok',
          text: `Exit marked at ${formatClockTime(res.record?.checkOutTime)} (${formatDuration(
            res.record?.durationMinutes
          )} logged). See you next session!`,
        });
        await loadAll();
      } else {
        setFeedback({
          type: 'ok',
          text: 'Gym QR verified! Daily entry logged — here is your Workout Plan for today.',
        });
        await loadAll();
        setTab('workouts');
      }
    } catch (err: any) {
      setFeedback({ type: 'err', text: err.message });
    } finally {
      setCheckingIn(false);
    }
  }

  async function handleToggleClass(id: string) {
    const prevClasses = classes;
    const target = classes.find((c) => c.id === id);
    if (!target) return;

    const nextBooked = !target.isBooked;
    const nextCount = Math.max(0, target.enrolledCount + (nextBooked ? 1 : -1));

    // Instant UI update
    setFeedback(null);
    setClasses((prev) =>
      prev.map((c) =>
        c.id === id ? { ...c, isBooked: nextBooked, enrolledCount: nextCount } : c
      )
    );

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
      // Rollback on failure
      setClasses(prevClasses);
      setFeedback({
        type: 'err',
        text: `${err.message || 'Could not update reservation.'} Reverted — please try again.`,
      });
    }
  }

  async function handleDismissReminder(id: string) {
    const prevDashboard = dashboard;
    setDashboard((prev: any) => ({
      ...prev,
      reminders: prev.reminders.map((r: any) => (r.id === id ? { ...r, read: true } : r)),
    }));
    try {
      await apiFetch(`/member/reminders/${id}/read`, { method: 'POST' });
    } catch (err: any) {
      setDashboard(prevDashboard);
      setFeedback({
        type: 'err',
        text: `${err.message || 'Could not dismiss reminder.'} Please try again.`,
      });
    }
  }

  async function handleSaveProfile(e: React.FormEvent) {
    e.preventDefault();
    setSavingProfile(true);
    setFeedback(null);
    try {
      const payload: any = {
        name: profileForm.name,
        phone: profileForm.phone,
        goal: profileForm.goal,
        age: profileForm.age,
        heightCm: profileForm.heightCm,
        heightFixed: profileForm.heightFixed,
        weightKg: profileForm.weightKg,
        emergencyContactName: profileForm.emergencyContactName,
        emergencyContactPhone: profileForm.emergencyContactPhone,
        medicalNotes: profileForm.medicalNotes,
        personalRecords: {
          squatKg: profileForm.squatKg,
          benchKg: profileForm.benchKg,
          deadliftKg: profileForm.deadliftKg,
          ohpKg: profileForm.ohpKg,
        },
      };
      if (profileForm.password.trim().length >= 6) {
        payload.password = profileForm.password.trim();
      }
      await apiFetch('/member/profile', {
        method: 'PATCH',
        body: JSON.stringify(payload),
      });
      setEditingProfile(false);
      setFeedback({ type: 'ok', text: 'Profile details updated successfully.' });
      await loadAll();
    } catch (err: any) {
      setFeedback({ type: 'err', text: err.message });
    } finally {
      setSavingProfile(false);
    }
  }

  async function handleRequestPayment(method: 'Paid at Counter' | 'Online / UPI Scanner') {
    setRequestingPay(true);
    setFeedback(null);
    try {
      await apiFetch('/member/payments/request', {
        method: 'POST',
        body: JSON.stringify({ method, note: paymentNote }),
      });
      setPaymentNote('');
      setFeedback({
        type: 'ok',
        text: `Marked as "${method}". Once Admin approves, your plan usage starts from the approval date.`,
      });
      await loadAll();
    } catch (err: any) {
      setFeedback({ type: 'err', text: err.message });
    } finally {
      setRequestingPay(false);
    }
  }

  async function handleSubmitComplaint(e: React.FormEvent) {
    e.preventDefault();
    setSubmittingComplaint(true);
    setFeedback(null);
    try {
      await apiFetch('/member/complaints', {
        method: 'POST',
        body: JSON.stringify(complaintForm),
      });
      setComplaintForm({ category: 'Equipment', subject: '', message: '' });
      setFeedback({
        type: 'ok',
        text: 'Anonymous complaint submitted. Your identity was not recorded.',
      });
    } catch (err: any) {
      setFeedback({ type: 'err', text: err.message });
    } finally {
      setSubmittingComplaint(false);
    }
  }

  async function handleSubmitTrainerRating(e: React.FormEvent) {
    e.preventDefault();
    if (!ratingTrainer) return;
    setSavingRating(true);
    setFeedback(null);
    try {
      const res = await apiFetch<{ trainers: any[]; myRating: { trainerId: string; rating: number; comment: string } }>(
        '/member/trainer-ratings',
        {
          method: 'POST',
          body: JSON.stringify({
            trainerId: ratingTrainer.id,
            rating: ratingStars,
            comment: ratingComment,
          }),
        }
      );
      setDashboard((prev: any) =>
        prev
          ? {
              ...prev,
              myTrainerRatings: {
                ...(prev.myTrainerRatings || {}),
                [ratingTrainer.id]: res.myRating,
              },
              settings: {
                ...(prev.settings || {}),
                trainers: res.trainers,
              },
            }
          : prev
      );
      setFeedback({
        type: 'ok',
        text: `Anonymous score (${ratingStars}/5 ★) saved for ${ratingTrainer.name}.`,
      });
      setRatingTrainer(null);
      setRatingComment('');
    } catch (err: any) {
      setFeedback({ type: 'err', text: err.message });
    } finally {
      setSavingRating(false);
    }
  }

  function handleLogout() {
    clearAuth();
    navigate('/login');
  }

  if (loading) {
    return (
      <BrandLoader
        fullScreen
        label="Loading Member Portal"
        sublabel="Fetching attendance streaks, workout plan, and club schedule..."
      />
    );
  }

  if (!dashboard) return null;

  const { user, streaks, feeInfo, todayAttendance, attendanceDates, recentAttendance, reminders } = dashboard;
  const showingFeeBanner = feeInfo.status === 'due_soon' || feeInfo.status === 'overdue';
  const unreadReminders = (reminders || []).filter((r: any) => {
    if (r.read) return false;
    if (showingFeeBanner && (r.type === 'fee_due' || r.type === 'fee_overdue')) return false;
    return true;
  });
  const last30 = buildLast30Days();
  const dateSet = new Set<string>(attendanceDates || []);

  const filteredClasses = classes.filter((c) => {
    if (classFilter !== 'All' && c.category !== classFilter) return false;
    if (classSearch.trim()) {
      const q = classSearch.trim().toLowerCase();
      const hay = `${c.title} ${c.description || ''} ${c.trainer} ${c.dayOfWeek} ${c.location}`.toLowerCase();
      return hay.includes(q);
    }
    return true;
  });

  return (
    <div>
      {/* Mobile Header */}
      <header className="portal-mobile-bar">
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => setSidebarOpen(true)}
            aria-label="Open menu"
            style={{ padding: '0 10px', flexShrink: 0 }}
          >
            <Menu size={17} />
          </button>
          <Link to="/" className="brand-mark" style={{ fontSize: '1rem', whiteSpace: 'nowrap' }}>
            <span className="brand-icon" style={{ width: 28, height: 28, flexShrink: 0 }}>
              <Dumbbell size={15} />
            </span>
            <span>FORGE &amp; IRON</span>
          </Link>
        </div>
        <button
          type="button"
          className="btn btn-secondary btn-sm"
          onClick={() => setTab('profile')}
          aria-label="Open profile"
          style={{ padding: '0 10px', gap: 6, flexShrink: 0 }}
        >
          <span
            style={{
              width: 20,
              height: 20,
              borderRadius: '50%',
              backgroundColor: user.avatarColor || 'var(--accent)',
              color: '#fff',
              display: 'grid',
              placeItems: 'center',
              fontSize: '0.62rem',
              fontWeight: 700,
            }}
          >
            {user.name
              .split(' ')
              .map((n: string) => n[0])
              .join('')
              .slice(0, 2)}
          </span>
          <span style={{ fontSize: '0.78rem' }}>Profile</span>
        </button>
      </header>

      {sidebarOpen && (
        <div
          onClick={() => setSidebarOpen(false)}
          style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: 'rgba(0,0,0,0.48)',
            backdropFilter: 'blur(2px)',
            zIndex: 65,
          }}
        />
      )}

      <div className="portal-shell">
        {/* Left Sidebar */}
        <aside className={`portal-sidebar ${sidebarOpen ? 'is-open' : ''}`}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <Link to="/" className="brand-mark" style={{ fontSize: '1.05rem' }}>
                <span className="brand-icon" style={{ width: 30, height: 30 }}>
                  <Dumbbell size={16} />
                </span>
                <span>FORGE &amp; IRON</span>
              </Link>
              <button
                type="button"
                className="btn btn-ghost btn-sm mobile-only-btn"
                onClick={() => setSidebarOpen(false)}
                aria-label="Close menu"
                style={{ padding: '0 8px' }}
              >
                <X size={17} />
              </button>
            </div>

            {/* Member Summary Card in Sidebar */}
            <div
              style={{
                padding: 12,
                borderRadius: 'var(--radius-md)',
                backgroundColor: 'var(--bg-surface)',
                border: '1px solid var(--border-subtle)',
                display: 'flex',
                flexDirection: 'column',
                gap: 8,
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <div
                  style={{
                    width: 36,
                    height: 36,
                    borderRadius: 'var(--radius-pill)',
                    backgroundColor: user.avatarColor || 'var(--accent)',
                    display: 'grid',
                    placeItems: 'center',
                    fontWeight: 700,
                    fontSize: '0.85rem',
                    color: '#fff',
                    flexShrink: 0,
                  }}
                >
                  {user.name
                    .split(' ')
                    .map((n: string) => n[0])
                    .join('')
                    .slice(0, 2)}
                </div>
                <div style={{ minWidth: 0 }}>
                  <div style={{ fontWeight: 700, fontSize: '0.92rem', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                    {user.name}
                  </div>
                  <div style={{ fontSize: '0.74rem', color: 'var(--text-secondary)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                    {user.membershipPlan}
                  </div>
                </div>
              </div>

              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6, fontSize: '0.72rem', paddingTop: 7, borderTop: '1px solid var(--border-subtle)' }}>
                <span className="badge badge-accent mono tabular" style={{ fontSize: '0.7rem', padding: '2px 7px' }}>
                  <Flame size={11} />
                  {streaks.currentStreak}d streak
                </span>
                <span className="mono tabular" style={{ color: 'var(--text-muted)', whiteSpace: 'nowrap' }}>
                  Due {user.feeDueDate}
                </span>
              </div>
            </div>

            {/* Sidebar Navigation */}
            <nav style={{ display: 'flex', flexDirection: 'column', gap: 2 }} aria-label="Member Portal">
              {(
                [
                  ['overview', 'Attendance & Streaks', Flame],
                  ['workouts', "Today's Workout", Activity],
                  ['history', 'History & Progress', TrendingUp],
                  ['nutrition', 'Diet & Water', Utensils],
                  ['pt', '1-on-1 PT Booking', UserCheck],
                  ['leaderboard', 'Leaderboard', Trophy],
                  ['classes', 'Classes & Events', Calendar],
                  ['fees', 'Fees & Reminders', CreditCard],
                  ['chat', 'Trainer Chat', MessageSquare],
                  ['queries', 'Admin Query', HelpCircle],
                  ['complaints', 'Anonymous Complaint Box', MessageSquareWarning],
                  ['profile', 'My Profile & Logs', User],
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
                  <Icon size={15} />
                  <span>{label}</span>
                </button>
              ))}
            </nav>
          </div>

          {/* Sidebar Footer */}
          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              gap: 14,
              paddingTop: 14,
              borderTop: '1px solid var(--border-subtle)',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
              <div style={{ display: 'inline-flex', alignItems: 'center', gap: 10 }}>
                <ThemeToggle />
                <span style={{ fontSize: '0.84rem', fontWeight: 600, color: 'var(--text-primary)' }}>
                  Theme
                </span>
              </div>
              <button
                type="button"
                onClick={handleLogout}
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
            <InstallAppButton />
            {user.role === 'admin' && (
              <Link to="/admin" className="btn btn-secondary btn-sm" style={{ width: '100%' }}>
                Switch to Admin Panel
              </Link>
            )}
            <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', textAlign: 'center', lineHeight: 1.35 }}>
              <Link to="/legal" style={{ color: 'var(--accent)', fontWeight: 600 }}>
                Terms, DPDP &amp; Waiver
              </Link>
            </div>
          </div>
        </aside>

        <main key={tab} className="portal-main tab-panel-animate">
        {/* Today's Gym Schedule / Closure Notice */}
        {(() => {
          const todayKey = new Date().toISOString().slice(0, 10);
          const todayOv = dashboard.settings?.calendarOverrides?.[todayKey];
          if (!todayOv) return null;
          return (
            <div
              role="status"
              style={{
                padding: '12px 18px',
                borderRadius: 'var(--radius-md)',
                backgroundColor: todayOv.closed ? 'var(--status-danger-soft)' : 'var(--status-warn-soft)',
                color: todayOv.closed ? 'var(--status-danger)' : 'var(--status-warn)',
                border: `1px solid ${todayOv.closed ? 'rgba(197, 48, 48, 0.35)' : 'rgba(180, 116, 0, 0.35)'}`,
                fontSize: '0.9rem',
                fontWeight: 600,
              }}
            >
              {todayOv.closed
                ? `Gym Closed Today (${todayKey})${todayOv.reason ? ` — ${todayOv.reason}` : ''}`
                : `Special Gym Hours Today (${todayKey}): ${todayOv.openTime} – ${todayOv.closeTime}${todayOv.reason ? ` (${todayOv.reason})` : ''}`}
            </div>
          );
        })()}

        {/* Pending Admin Approval Banner */}
        {user.status === 'pending' && (
          <div
            role="status"
            style={{
              padding: '14px 18px',
              borderRadius: 'var(--radius-md)',
              backgroundColor: 'var(--status-warn-soft)',
              border: '1px solid rgba(180, 116, 0, 0.35)',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: 12,
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
              <AlertTriangle size={20} color="var(--status-warn)" />
              <div>
                <strong style={{ display: 'block', fontSize: '0.95rem' }}>
                  Membership Pending Admin Approval
                </strong>
                <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
                  Your {user.membershipPlan} bill (₹{Number(user.feeAmount).toLocaleString('en-IN')}) is in Fees &amp; Bills. Once approved by Admin, QR check-in and workouts activate.
                </span>
              </div>
            </div>
            <button type="button" onClick={() => setTab('fees')} className="btn btn-secondary btn-sm">
              View Bill
            </button>
          </div>
        )}

        {/* Fee Due / Overdue Alert Banner (hidden when already on Fees tab) */}
        {tab !== 'fees' && (feeInfo.status === 'overdue' || feeInfo.status === 'due_soon') && (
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

        {/* Sidebar replaces horizontal tab bar */}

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
            {/* Visual Member Home Hero Banner */}
            <div
              className="panel"
              style={{
                position: 'relative',
                overflow: 'hidden',
                minHeight: 210,
                display: 'flex',
                alignItems: 'flex-end',
                padding: 26,
                backgroundImage:
                  'linear-gradient(180deg, rgba(11,11,13,0.22) 0%, rgba(11,11,13,0.88) 100%), url(/images/gym-floor.jpg)',
                backgroundSize: 'cover',
                backgroundPosition: 'center',
                color: '#f4f1ea',
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', flexWrap: 'wrap', gap: 16, width: '100%' }}>
                <div>
                  <h1 style={{ fontSize: 'clamp(1.5rem, 3vw, 2.1rem)', fontWeight: 700, color: '#f4f1ea' }}>
                    Welcome back, {user.name.split(' ')[0]}
                  </h1>
                  <p style={{ color: 'rgba(244, 241, 234, 0.82)', fontSize: '0.95rem', marginTop: 4 }}>
                    {user.goal} ·{' '}
                    {!streaks.checkedInToday
                      ? 'Scan the reception QR when you arrive.'
                      : !todayAttendance?.checkOutTime
                      ? `Entered at ${formatClockTime(todayAttendance?.checkInTime)} — Scan QR when leaving to mark Exit.`
                      : `Completed (${formatClockTime(todayAttendance.checkInTime)} – ${formatClockTime(
                          todayAttendance.checkOutTime
                        )}).`}
                  </p>
                </div>
                <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                  {!streaks.checkedInToday && (
                    <button
                      type="button"
                      className="btn btn-primary btn-sm"
                      onClick={() => {
                        setQrScanMode('checkin');
                        setShowQrScanner(true);
                      }}
                    >
                      <QrCode size={15} />
                      Scan QR: Mark Entry
                    </button>
                  )}
                  {streaks.checkedInToday && !todayAttendance?.checkOutTime && (
                    <button
                      type="button"
                      className="btn btn-primary btn-sm"
                      onClick={() => {
                        setQrScanMode('checkout');
                        setShowQrScanner(true);
                      }}
                    >
                      <LogOut size={15} />
                      Scan QR: Mark Exit
                    </button>
                  )}
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() => setTab('workouts')}
                  >
                    <Activity size={15} />
                    Today&apos;s Workout
                  </button>
                </div>
              </div>
            </div>

            {/* 4 Key Metrics */}
            <div className="kpi-grid">
              <div className="panel kpi-card">
                <div className="kpi-head">
                  <span>Current Streak</span>
                  <span className="stat-icon-chip"><Flame size={16} /></span>
                </div>
                <div className="kpi-value" style={{ color: 'var(--accent)' }}>
                  {streaks.currentStreak} days
                </div>
              </div>
              <div className="panel kpi-card">
                <div className="kpi-head">
                  <span>Longest Streak</span>
                  <span className="stat-icon-chip"><Trophy size={16} /></span>
                </div>
                <div className="kpi-value">
                  {streaks.longestStreak} days
                </div>
              </div>
              <div className="panel kpi-card">
                <div className="kpi-head">
                  <span>Last 30 Days</span>
                  <span className="stat-icon-chip"><Calendar size={16} /></span>
                </div>
                <div className="kpi-value">
                  {streaks.last30Days} / 30
                </div>
              </div>
              <div className="panel kpi-card">
                <div className="kpi-head">
                  <span>Total Check-Ins</span>
                  <span className="stat-icon-chip"><CheckCircle2 size={16} /></span>
                </div>
                <div className="kpi-value">
                  {streaks.totalCheckIns}
                </div>
              </div>
            </div>

            {/* Monthly Goal Context Meter */}
            <MonthlyGoalMeter
              completedSessions={streaks.last30Days || 0}
              initialTarget={Number(user.monthlyGoalSessions || 20)}
              onTargetSaved={(nextTarget) => {
                setDashboard((prev: any) =>
                  prev ? { ...prev, user: { ...prev.user, monthlyGoalSessions: nextTarget } } : prev
                );
              }}
            />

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
                      display: 'flex',
                      flexDirection: 'column',
                      gap: 10,
                    }}
                  >
                    <div>
                      <strong>
                        {todayAttendance?.checkOutTime
                          ? 'Entry & Exit completed for today.'
                          : `Entry logged today at ${formatClockTime(todayAttendance?.checkInTime)}.`}
                      </strong>
                      <p style={{ fontSize: '0.875rem', color: 'var(--text-secondary)', marginTop: 4 }}>
                        {todayAttendance?.checkOutTime
                          ? `Out at ${formatClockTime(todayAttendance.checkOutTime)} (${formatDuration(
                              todayAttendance.durationMinutes
                            )}) · `
                          : 'Scan the reception QR before leaving to mark your Exit · '}
                        <span className="mono tabular">{streaks.currentStreak}-day</span> streak active.
                      </p>
                    </div>
                    {!todayAttendance?.checkOutTime && (
                      <div>
                        <button
                          type="button"
                          disabled={checkingIn}
                          className="btn btn-secondary btn-sm"
                          onClick={() => {
                            setQrScanMode('checkout');
                            setShowQrScanner(true);
                          }}
                        >
                          <QrCode size={15} />
                          Scan Gym QR to Mark Exit
                        </button>
                      </div>
                    )}
                  </div>
                ) : (
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      setQrScanMode('checkin');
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
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}>
                  <div>
                    <h2 style={{ fontSize: '1.25rem', fontWeight: 600 }}>30-Day Consistency Grid</h2>
                    <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginTop: 2 }}>
                      Each highlighted block marks a verified gym check-in
                    </p>
                  </div>
                  {(() => {
                    const pct = Math.min(100, Math.round((streaks.last30Days / 30) * 100));
                    const r = 18;
                    const c = 2 * Math.PI * r;
                    const offset = c - (pct / 100) * c;
                    return (
                      <div style={{ position: 'relative', width: 46, height: 46, flexShrink: 0 }} title={`${pct}% 30-day consistency`}>
                        <svg width="46" height="46" viewBox="0 0 46 46">
                          <circle cx="23" cy="23" r={r} fill="none" stroke="var(--bg-surface)" strokeWidth="4" />
                          <circle
                            cx="23"
                            cy="23"
                            r={r}
                            fill="none"
                            stroke="var(--accent)"
                            strokeWidth="4"
                            strokeDasharray={c}
                            strokeDashoffset={offset}
                            strokeLinecap="round"
                            transform="rotate(-90 23 23)"
                          />
                        </svg>
                        <span
                          className="mono tabular"
                          style={{
                            position: 'absolute',
                            inset: 0,
                            display: 'grid',
                            placeItems: 'center',
                            fontSize: '0.7rem',
                            fontWeight: 700,
                          }}
                        >
                          {pct}%
                        </span>
                      </div>
                    );
                  })()}
                </div>

                <div className="streak-grid-30">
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

            {/* Challenge & Milestone Badges */}
            {(dashboard.badges?.length ?? 0) > 0 && (
              <div className="panel" style={{ padding: '14px 18px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <Award size={17} color="var(--accent)" />
                  <strong style={{ fontSize: '0.95rem' }}>Earned Club Badges</strong>
                </div>
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                  {dashboard.badges.map((b: any) => (
                    <span
                      key={b.id}
                      className="badge badge-accent"
                      title={b.trainerName ? `Verified by ${b.trainerName}${b.awardedDate ? ` on ${b.awardedDate}` : ''}` : undefined}
                      style={{ display: 'inline-flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}
                    >
                      <Award size={12} />
                      <span>{b.label}</span>
                      {b.trainerName && (
                        <span style={{ fontWeight: 500, opacity: 0.85, fontSize: '0.72rem' }}>
                          · by {b.trainerName}
                        </span>
                      )}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {/* Leaderboard & Upcoming Classes on Member Home */}
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 360px), 1fr))',
                gap: 18,
              }}
            >
              {/* Top 5 Streak Leaderboard */}
              <div className="panel" style={{ padding: 22, display: 'flex', flexDirection: 'column', gap: 14 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <Trophy size={17} color="var(--accent)" />
                    <h2 style={{ fontSize: '1.15rem', fontWeight: 600 }}>Club Leaderboard</h2>
                  </div>
                  <button type="button" onClick={() => setTab('leaderboard')} className="btn btn-ghost btn-sm">
                    Full Board
                  </button>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  {leaderboard.slice(0, 5).map((m, idx) => {
                    const isMe = m.id === user.id;
                    return (
                      <div
                        key={m.id}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          padding: '9px 12px',
                          borderRadius: 'var(--radius-md)',
                          backgroundColor: isMe ? 'var(--accent-soft)' : 'var(--bg-surface)',
                          border: `1px solid ${isMe ? 'var(--accent)' : 'var(--border-subtle)'}`,
                        }}
                      >
                        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                          <span className="mono tabular" style={{ width: 22, fontWeight: 700, color: idx === 0 ? 'var(--accent)' : 'var(--text-muted)' }}>
                            #{idx + 1}
                          </span>
                          <button
                            type="button"
                            onClick={() => setSelectedAthleteBadges(m)}
                            style={{
                              fontWeight: 600,
                              fontSize: '0.9rem',
                              background: 'none',
                              border: 'none',
                              padding: 0,
                              textAlign: 'left',
                              textDecoration: 'underline',
                              textDecorationColor: 'var(--border-strong)',
                              textUnderlineOffset: 3,
                            }}
                          >
                            {m.name} {isMe ? '(You)' : ''}
                          </button>
                        </div>
                        <span className="badge badge-accent mono tabular">
                          <Flame size={12} />
                          {m.currentStreak}d
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Classes & Events Preview */}
              <div className="panel" style={{ padding: 22, display: 'flex', flexDirection: 'column', gap: 14 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <Calendar size={17} color="var(--accent)" />
                    <h2 style={{ fontSize: '1.15rem', fontWeight: 600 }}>Classes &amp; Events</h2>
                  </div>
                  <button type="button" onClick={() => setTab('classes')} className="btn btn-ghost btn-sm">
                    All Schedule
                  </button>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                  {classes.slice(0, 4).map((cls) => {
                    const isFull = cls.enrolledCount >= cls.capacity && !cls.isBooked;
                    return (
                      <div
                        key={cls.id}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          gap: 10,
                          padding: '10px 12px',
                          borderRadius: 'var(--radius-md)',
                          backgroundColor: 'var(--bg-surface)',
                          border: '1px solid var(--border-subtle)',
                        }}
                      >
                        <div style={{ minWidth: 0 }}>
                          <div style={{ fontWeight: 600, fontSize: '0.9rem', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                            {cls.title}
                          </div>
                          <div className="mono tabular" style={{ fontSize: '0.76rem', color: 'var(--text-secondary)' }}>
                            {cls.dayOfWeek} · {cls.startTime}–{cls.endTime} · {cls.enrolledCount}/{cls.capacity}
                          </div>
                        </div>
                        <button
                          type="button"
                          disabled={isFull}
                          onClick={() => handleToggleClass(cls.id)}
                          className={`btn btn-sm ${cls.isBooked ? 'btn-secondary' : 'btn-primary'}`}
                        >
                          {cls.isBooked ? 'Booked' : isFull ? 'Full' : 'Reserve'}
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Coaching Team on Member Home */}
            {(dashboard.settings?.trainers?.length ?? 0) > 0 && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                <div>
                  <h2 style={{ fontSize: '1.15rem', fontWeight: 700 }}>Coaching Team &amp; Trainers</h2>
                  <p style={{ fontSize: '0.84rem', color: 'var(--text-secondary)', marginTop: 2 }}>
                    {user.status === 'active'
                      ? 'Rate your coaches anonymously — only active members can score, and scores from inactive or removed members are automatically removed.'
                      : 'Only active members can submit anonymous coach scores.'}
                  </p>
                </div>
                <TrainerShowcase
                  trainers={
                    showAllCoaches
                      ? dashboard.settings.trainers
                      : dashboard.settings.trainers.slice(0, 3)
                  }
                  compact
                  horizontal
                  myRatings={dashboard.myTrainerRatings}
                  endAction={
                    dashboard.settings.trainers.length > 3 ? (
                      <div
                        style={{
                          flex: '0 0 auto',
                          scrollSnapAlign: 'start',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          padding: '0 6px',
                        }}
                      >
                        <button
                          type="button"
                          onClick={() => setShowAllCoaches((v) => !v)}
                          className="btn btn-primary"
                          style={{
                            borderRadius: 999,
                            padding: '0 22px',
                            whiteSpace: 'nowrap',
                            minHeight: 46,
                          }}
                        >
                          {showAllCoaches
                            ? 'Show Top 3'
                            : `Show More (+${dashboard.settings.trainers.length - 3})`}
                          {!showAllCoaches && <ArrowRight size={16} />}
                        </button>
                      </div>
                    ) : undefined
                  }
                  onChatTrainer={(tr) => {
                    setChatPeerId(tr.id);
                    setTab('chat');
                  }}
                  onRateTrainer={
                    user.status === 'active'
                      ? (tr) => {
                          const existing = dashboard.myTrainerRatings?.[tr.id];
                          setRatingTrainer(tr);
                          setRatingStars(existing?.rating || 5);
                          setRatingComment(existing?.comment || '');
                        }
                      : undefined
                  }
                />
              </div>
            )}
          </div>
        )}

        {/* WORKOUT PLAN & CALORIES TAB (TODAY ONLY) */}
        {tab === 'workouts' && (
          <WorkoutPlanner mode="today" initialData={workoutData} onDataUpdate={setWorkoutData} />
        )}

        {/* HISTORY & PROGRESS TAB */}
        {tab === 'history' && (
          <WorkoutPlanner
            mode="history"
            initialData={workoutData}
            onDataUpdate={setWorkoutData}
            streaks={streaks}
          />
        )}

        {/* DIET & WATER TRACKER TAB */}
        {tab === 'nutrition' && <NutritionTrackerPanel />}

        {/* 1-ON-1 PT BOOKING TAB */}
        {tab === 'pt' && <PtBookingPanel />}

        {/* LEADERBOARD TAB */}
        {tab === 'leaderboard' && (
          <div className="panel table-wrap">
            <table className="data-table portal-leaderboard-table">
              <thead>
                <tr>
                  <th>
                    <span className="lb-label-full">Rank</span>
                    <span className="lb-label-short">#</span>
                  </th>
                  <th>Member</th>
                  <th>
                    <span className="lb-label-full">Current Streak</span>
                    <span className="lb-label-short">Streak</span>
                  </th>
                  <th>
                    <span className="lb-label-full">Longest Streak</span>
                    <span className="lb-label-short">Best</span>
                  </th>
                  <th>
                    <span className="lb-label-full">Last 30 Days</span>
                    <span className="lb-label-short">30d</span>
                  </th>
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
                      <td className="mono tabular" style={{ fontWeight: 700, whiteSpace: 'nowrap', color: idx === 0 ? 'var(--accent)' : undefined }}>
                        #{idx + 1}
                      </td>
                      <td>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                            <button
                              type="button"
                              onClick={() => setSelectedAthleteBadges(m)}
                              style={{
                                fontWeight: 600,
                                background: 'none',
                                border: 'none',
                                padding: 0,
                                textAlign: 'left',
                                textDecoration: 'underline',
                                textDecorationColor: 'var(--border-strong)',
                                textUnderlineOffset: 3,
                              }}
                            >
                              {m.name}
                            </button>
                            {(m.badges?.length ?? 0) > 0 && (
                              <button
                                type="button"
                                onClick={() => setSelectedAthleteBadges(m)}
                                className="badge badge-neutral lb-compact-badge"
                                style={{
                                  border: '1px solid var(--border-subtle)',
                                  cursor: 'pointer',
                                  fontSize: '0.64rem',
                                  padding: '1px 5px',
                                  gap: 2,
                                  flexShrink: 0,
                                }}
                                title="Tap to view all badges"
                              >
                                <Award size={10} color="var(--accent)" />
                                {m.badges.length}
                              </button>
                            )}
                          </span>
                          {isMe && (
                            <span className="badge badge-accent" style={{ fontSize: '0.64rem', padding: '1px 6px' }}>
                              You
                            </span>
                          )}
                        </div>
                        {(m.badges?.length ?? 0) > 0 && (
                          <div className="lb-full-badges" style={{ display: 'flex', gap: 4, flexWrap: 'wrap', marginTop: 4 }}>
                            {m.badges.slice(0, 3).map((b: any) => (
                              <span key={b.id} className="badge badge-neutral" style={{ fontSize: '0.68rem', padding: '2px 7px' }}>
                                {b.label}
                              </span>
                            ))}
                          </div>
                        )}
                      </td>
                      <td>
                        <span className="badge badge-accent mono tabular">
                          <Flame size={12} />
                          {m.currentStreak}d
                        </span>
                      </td>
                      <td className="mono tabular">{m.longestStreak}d</td>
                      <td className="mono tabular">{m.last30Days}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {/* CLASSES & EVENTS TAB */}
        {tab === 'classes' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <div className="panel" style={{ padding: 14, display: 'flex', flexDirection: 'column', gap: 10 }}>
              <div style={{ position: 'relative', width: '100%' }}>
                <Search size={15} style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
                <input
                  className="input"
                  style={{ paddingLeft: 36 }}
                  value={classSearch}
                  onChange={(e) => setClassSearch(e.target.value)}
                  placeholder="Search class, coach, or day..."
                  aria-label="Search classes and events"
                />
              </div>
              <div
                className="pill-group"
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(4, minmax(0, 1fr))',
                  width: '100%',
                }}
              >
                {(['All', 'Class', 'Event', 'Workshop'] as const).map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setClassFilter(cat)}
                    className={`btn btn-sm ${classFilter === cat ? 'btn-primary' : 'btn-ghost'}`}
                    style={{ width: '100%', padding: '0 4px', fontSize: '0.78rem', whiteSpace: 'nowrap' }}
                  >
                    {cat}
                  </button>
                ))}
              </div>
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

                    <button
                      type="button"
                      disabled={isFull}
                      onClick={() => handleToggleClass(cls.id)}
                      className={`btn btn-sm ${cls.isBooked ? 'btn-secondary' : 'btn-primary'}`}
                      style={{ width: '100%' }}
                    >
                      {cls.isBooked
                        ? 'Cancel Reservation'
                        : isFull
                        ? 'Class Full'
                        : 'Reserve Spot'}
                    </button>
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
              className="panel fee-summary-grid"
              style={{
                padding: '18px 20px',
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

            {/* Pay at Counter / Pay Online via WhatsApp Scanner */}
            <div className="panel" style={{ padding: 22, display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div>
                <h2 style={{ fontSize: '1.1rem', fontWeight: 700 }}>Pay / Renew Membership Fee</h2>
                <p style={{ fontSize: '0.84rem', color: 'var(--text-secondary)', marginTop: 2 }}>
                  Pay at the reception counter or request the UPI QR scanner on WhatsApp, then mark as paid for Admin approval. Your plan starts from the date of approval.
                </p>
              </div>

              {payments.some((p) => p.status === 'awaiting_approval') ? (
                <div
                  style={{
                    padding: '12px 14px',
                    borderRadius: 'var(--radius-sm)',
                    backgroundColor: 'var(--status-warn-soft)',
                    color: 'var(--status-warn)',
                    fontSize: '0.875rem',
                    fontWeight: 500,
                  }}
                >
                  Payment marked as paid and awaiting Admin approval. Your plan validity will start from the approval date.
                </div>
              ) : (
                <>
                  <label className="field">
                    <span className="field-label">UPI Reference / Payment Note (optional)</span>
                    <input
                      className="input"
                      value={paymentNote}
                      onChange={(e) => setPaymentNote(e.target.value)}
                      placeholder="e.g. UPI Ref 435612890123 or Paid cash to Coach"
                    />
                  </label>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 220px), 1fr))', gap: 10 }}>
                    <button
                      type="button"
                      disabled={requestingPay}
                      onClick={() => handleRequestPayment('Paid at Counter')}
                      className="btn btn-secondary"
                      style={{ width: '100%' }}
                    >
                      <CheckCircle2 size={15} />
                      Paid at the Counter
                    </button>
                    <a
                      href={buildWhatsAppUrl(
                        dashboard.settings?.contactPhone || '+91 80 4120 8800',
                        `Hi ${dashboard.settings?.gymName || 'Forge & Iron'}, I am ${user.name} (${user.membershipPlan} — ₹${Number(user.feeAmount).toLocaleString('en-IN')}). Please share the online payment QR scanner so I can pay my fee.`
                      )}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn btn-secondary"
                      style={{ width: '100%', color: 'var(--status-ok)', borderColor: 'rgba(29, 122, 79, 0.35)' }}
                    >
                      <MessageCircle size={15} />
                      Pay Online (Ask Scanner on WhatsApp)
                    </a>
                    <button
                      type="button"
                      disabled={requestingPay}
                      onClick={() => handleRequestPayment('Online / UPI Scanner')}
                      className="btn btn-primary"
                      style={{ width: '100%' }}
                    >
                      Mark Online Payment as Paid
                    </button>
                  </div>
                </>
              )}
            </div>

            <div className="panel table-wrap">
              <div style={{ padding: '16px 18px', borderBottom: '1px solid var(--border-subtle)' }}>
                <h2 style={{ fontSize: '1.1rem', fontWeight: 600 }}>Bills &amp; Payment History</h2>
              </div>
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Bill #</th>
                    <th>Date</th>
                    <th>Plan</th>
                    <th>Amount</th>
                    <th>Method</th>
                    <th>Status</th>
                    <th>Next Due</th>
                    <th>Invoice</th>
                  </tr>
                </thead>
                <tbody>
                  {payments.length === 0 ? (
                    <tr>
                      <td colSpan={8} style={{ color: 'var(--text-secondary)' }}>
                        No bills or payment receipts recorded yet.
                      </td>
                    </tr>
                  ) : (
                    payments.map((p) => (
                      <tr key={p.id}>
                        <td className="mono tabular">{p.billNumber || p.id}</td>
                        <td className="mono tabular">{p.paidDate}</td>
                        <td>{p.plan}</td>
                        <td className="mono tabular">₹{Number(p.amount).toLocaleString('en-IN')}</td>
                        <td>{p.method}</td>
                        <td>
                          <span className={`badge ${p.status === 'pending' ? 'badge-warn' : 'badge-ok'}`}>
                            {p.status || 'paid'}
                          </span>
                        </td>
                        <td className="mono tabular">{p.nextDueDate}</td>
                        <td>
                          <button
                            type="button"
                            onClick={() => setReceiptBill(p)}
                            className="btn btn-secondary btn-sm"
                          >
                            GST Bill
                          </button>
                        </td>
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
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 16, flexWrap: 'wrap' }}>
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

                <button
                  type="button"
                  onClick={() => setEditingProfile(!editingProfile)}
                  className="btn btn-secondary btn-sm"
                >
                  {editingProfile ? 'Cancel Edit' : 'Change Profile Details'}
                </button>
              </div>

              {editingProfile && (
                <form
                  onSubmit={handleSaveProfile}
                  style={{
                    padding: 18,
                    borderRadius: 'var(--radius-md)',
                    backgroundColor: 'var(--bg-surface)',
                    border: '1px solid var(--border-subtle)',
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 200px), 1fr))',
                    gap: 12,
                  }}
                >
                  <label className="field">
                    <span className="field-label">Full Name</span>
                    <input
                      className="input"
                      required
                      value={profileForm.name}
                      onChange={(e) => setProfileForm({ ...profileForm, name: e.target.value })}
                    />
                  </label>
                  <label className="field">
                    <span className="field-label">Phone Number</span>
                    <input
                      className="input"
                      value={profileForm.phone}
                      onChange={(e) => setProfileForm({ ...profileForm, phone: e.target.value })}
                    />
                  </label>
                  <label className="field">
                    <span className="field-label">Primary Goal</span>
                    <input
                      className="input"
                      value={profileForm.goal}
                      onChange={(e) => setProfileForm({ ...profileForm, goal: e.target.value })}
                    />
                  </label>
                  <label className="field">
                    <span className="field-label">Age</span>
                    <input
                      className="input"
                      type="number"
                      min={14}
                      max={90}
                      value={profileForm.age}
                      onChange={(e) => setProfileForm({ ...profileForm, age: Number(e.target.value) })}
                    />
                  </label>
                  <label className="field">
                    <span className="field-label">Height (cm)</span>
                    <input
                      className="input"
                      type="number"
                      min={100}
                      max={230}
                      disabled={profileForm.heightFixed}
                      value={profileForm.heightCm}
                      onChange={(e) => setProfileForm({ ...profileForm, heightCm: Number(e.target.value) })}
                    />
                  </label>
                  <label className="field">
                    <span className="field-label">Weight (kg)</span>
                    <input
                      className="input"
                      type="number"
                      step="0.1"
                      min={30}
                      max={220}
                      value={profileForm.weightKg}
                      onChange={(e) => setProfileForm({ ...profileForm, weightKg: Number(e.target.value) })}
                    />
                  </label>
                  <label className="field">
                    <span className="field-label">Emergency Contact Name</span>
                    <input
                      className="input"
                      value={profileForm.emergencyContactName}
                      onChange={(e) => setProfileForm({ ...profileForm, emergencyContactName: e.target.value })}
                    />
                  </label>
                  <label className="field">
                    <span className="field-label">Emergency Contact Phone</span>
                    <input
                      className="input"
                      value={profileForm.emergencyContactPhone}
                      onChange={(e) => setProfileForm({ ...profileForm, emergencyContactPhone: e.target.value })}
                    />
                  </label>
                  <label className="field">
                    <span className="field-label">Medical / Injury Notes</span>
                    <input
                      className="input"
                      value={profileForm.medicalNotes}
                      onChange={(e) => setProfileForm({ ...profileForm, medicalNotes: e.target.value })}
                    />
                  </label>
                  <label className="field">
                    <span className="field-label">Squat 1RM PR (kg)</span>
                    <input
                      className="input"
                      type="number"
                      min={0}
                      step="0.5"
                      value={profileForm.squatKg}
                      onChange={(e) => setProfileForm({ ...profileForm, squatKg: Number(e.target.value) })}
                    />
                  </label>
                  <label className="field">
                    <span className="field-label">Bench Press 1RM PR (kg)</span>
                    <input
                      className="input"
                      type="number"
                      min={0}
                      step="0.5"
                      value={profileForm.benchKg}
                      onChange={(e) => setProfileForm({ ...profileForm, benchKg: Number(e.target.value) })}
                    />
                  </label>
                  <label className="field">
                    <span className="field-label">Deadlift 1RM PR (kg)</span>
                    <input
                      className="input"
                      type="number"
                      min={0}
                      step="0.5"
                      value={profileForm.deadliftKg}
                      onChange={(e) => setProfileForm({ ...profileForm, deadliftKg: Number(e.target.value) })}
                    />
                  </label>
                  <label className="field">
                    <span className="field-label">Overhead Press 1RM PR (kg)</span>
                    <input
                      className="input"
                      type="number"
                      min={0}
                      step="0.5"
                      value={profileForm.ohpKg}
                      onChange={(e) => setProfileForm({ ...profileForm, ohpKg: Number(e.target.value) })}
                    />
                  </label>
                  <label className="field">
                    <span className="field-label">New Password (optional)</span>
                    <input
                      className="input"
                      type="password"
                      minLength={6}
                      placeholder="Leave blank to keep current"
                      value={profileForm.password}
                      onChange={(e) => setProfileForm({ ...profileForm, password: e.target.value })}
                    />
                  </label>
                  <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: '0.84rem', color: 'var(--text-secondary)', cursor: 'pointer' }}>
                    <input
                      type="checkbox"
                      checked={profileForm.heightFixed}
                      onChange={(e) => setProfileForm({ ...profileForm, heightFixed: e.target.checked })}
                    />
                    Mark height as fixed
                  </label>
                  <div style={{ gridColumn: '1 / -1', display: 'flex', gap: 10 }}>
                    <button type="submit" className="btn btn-primary btn-sm" disabled={savingProfile}>
                      {savingProfile ? 'Saving...' : 'Save Changes'}
                    </button>
                  </div>
                </form>
              )}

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
                  <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>Emergency Contact</div>
                  <div style={{ fontWeight: 600, marginTop: 4 }}>
                    {user.emergencyContactName ? `${user.emergencyContactName} (${user.emergencyContactPhone || '—'})` : 'Not added'}
                  </div>
                </div>
                <div>
                  <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>Medical / Injury Notes</div>
                  <div style={{ fontWeight: 600, marginTop: 4 }}>{user.medicalNotes || 'None declared'}</div>
                </div>
                <div>
                  <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>Liability Waiver</div>
                  <div className="mono tabular" style={{ fontWeight: 600, marginTop: 4, color: 'var(--status-ok)' }}>
                    {user.waiverAcceptedAt ? `Signed ${user.waiverAcceptedAt.slice(0, 10)}` : 'Accepted'}
                  </div>
                </div>
                <div>
                  <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>Personal Records (1RM)</div>
                  <div className="mono tabular" style={{ fontWeight: 600, marginTop: 4 }}>
                    SQ {user.personalRecords?.squatKg || 0}kg · BP {user.personalRecords?.benchKg || 0}kg · DL {user.personalRecords?.deadliftKg || 0}kg · OHP {user.personalRecords?.ohpKg || 0}kg
                  </div>
                </div>
                <div>
                  <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>Next Fee Due</div>
                  <div className="mono tabular" style={{ fontWeight: 600, marginTop: 4 }}>{user.feeDueDate}</div>
                </div>
              </div>
            </div>

            {/* Body Metrics & Smart Goal */}
            <WorkoutPlanner
              mode="biometrics"
              initialData={workoutData}
              onDataUpdate={setWorkoutData}
            />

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

        {/* TRAINER IN-APP CHAT TAB */}
        {tab === 'chat' && (
          <TrainerChatPanel
            mode="member"
            currentUserId={user.id}
            initialPeerId={chatPeerId}
          />
        )}

        {/* IN-APP ADMIN QUERY TAB */}
        {tab === 'queries' && <AdminQueryPanel />}

        {/* ANONYMOUS COMPLAINT BOX TAB */}
        {tab === 'complaints' && (
          <div className="panel" style={{ padding: 24, maxWidth: 640, display: 'flex', flexDirection: 'column', gap: 16 }}>
            <div>
              <h2 style={{ fontSize: '1.25rem', fontWeight: 700 }}>Anonymous Complaint &amp; Feedback Box</h2>
              <p style={{ fontSize: '0.875rem', color: 'var(--text-secondary)', marginTop: 4 }}>
                Your name, email, and member ID are <strong>never</strong> attached or stored with this submission.
              </p>
            </div>

            <form onSubmit={handleSubmitComplaint} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <label className="field">
                <span className="field-label">Category</span>
                <select
                  className="select"
                  value={complaintForm.category}
                  onChange={(e) => setComplaintForm({ ...complaintForm, category: e.target.value })}
                >
                  <option value="Equipment">Equipment &amp; Weights</option>
                  <option value="Cleanliness">Cleanliness &amp; Locker Room</option>
                  <option value="Trainers & Classes">Trainers &amp; Classes</option>
                  <option value="Billing / Front Desk">Billing / Front Desk</option>
                  <option value="Other">Other</option>
                </select>
              </label>

              <label className="field">
                <span className="field-label">Subject</span>
                <input
                  className="input"
                  required
                  value={complaintForm.subject}
                  onChange={(e) => setComplaintForm({ ...complaintForm, subject: e.target.value })}
                  placeholder="e.g. Cable machine #2 pin is sticking"
                />
              </label>

              <label className="field">
                <span className="field-label">Details</span>
                <textarea
                  className="textarea"
                  required
                  value={complaintForm.message}
                  onChange={(e) => setComplaintForm({ ...complaintForm, message: e.target.value })}
                  placeholder="Describe the issue or suggestion clearly..."
                />
              </label>

              <div>
                <button type="submit" className="btn btn-primary" disabled={submittingComplaint}>
                  <MessageSquareWarning size={16} />
                  {submittingComplaint ? 'Submitting Anonymously...' : 'Submit Anonymous Complaint'}
                </button>
              </div>
            </form>
          </div>
        )}
      </main>
      </div>

      {showQrScanner && (
        <Suspense fallback={null}>
          <QrScannerModal
            title={
              qrScanMode === 'checkout'
                ? 'Scan Gym QR — Exit Marker'
                : 'Scan Gym Front-Desk QR (Entry / Exit)'
            }
            onScan={handleCheckInWithQr}
            onClose={() => setShowQrScanner(false)}
          />
        </Suspense>
      )}

      {ratingTrainer && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Anonymous Trainer Score"
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 75,
            backgroundColor: 'rgba(0, 0, 0, 0.72)',
            display: 'grid',
            placeItems: 'center',
            padding: 20,
          }}
        >
          <form
            onSubmit={handleSubmitTrainerRating}
            className="panel"
            style={{
              width: '100%',
              maxWidth: 440,
              padding: 24,
              display: 'flex',
              flexDirection: 'column',
              gap: 16,
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <h3 style={{ fontSize: '1.15rem', fontWeight: 700 }}>
                  Rate {ratingTrainer.name}
                </h3>
                <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                  100% Anonymous · Active Members Only
                </p>
              </div>
              <button
                type="button"
                onClick={() => setRatingTrainer(null)}
                className="btn btn-ghost btn-sm"
                aria-label="Close"
              >
                <X size={16} />
              </button>
            </div>

            <div style={{ display: 'flex', gap: 8, justifyContent: 'center', padding: '6px 0' }}>
              {[1, 2, 3, 4, 5].map((n) => (
                <button
                  key={n}
                  type="button"
                  onClick={() => setRatingStars(n)}
                  className={`btn btn-sm ${ratingStars >= n ? 'btn-primary' : 'btn-secondary'}`}
                  aria-label={`${n} star`}
                >
                  <Star size={16} />
                  {n}
                </button>
              ))}
            </div>

            <label className="field">
              <span className="field-label">Anonymous Feedback (optional)</span>
              <textarea
                className="textarea"
                rows={3}
                maxLength={240}
                value={ratingComment}
                onChange={(e) => setRatingComment(e.target.value)}
                placeholder="Share coaching feedback anonymously..."
              />
            </label>

            <div style={{ fontSize: '0.76rem', color: 'var(--text-secondary)' }}>
              Your name is never displayed to coaches or admins. If a membership becomes inactive or is removed, its score is automatically deleted.
            </div>

            <div style={{ display: 'flex', gap: 10 }}>
              <button type="submit" disabled={savingRating} className="btn btn-primary" style={{ flex: 1 }}>
                {savingRating ? 'Saving...' : 'Submit Anonymous Score'}
              </button>
              <button type="button" onClick={() => setRatingTrainer(null)} className="btn btn-ghost">
                Cancel
              </button>
            </div>
          </form>
        </div>
      )}

      <GstInvoiceModal
        bill={receiptBill}
        memberName={user.name}
        settings={dashboard.settings}
        onClose={() => setReceiptBill(null)}
      />
      {/* Mobile Bottom Navigation Bar */}
      <nav className="mobile-bottom-nav" aria-label="Mobile Quick Navigation">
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
                ['overview', 'Home', Flame],
                ['workouts', 'Workout', Activity],
                ['nutrition', 'Diet', Utensils],
                ['chat', 'Coach', MessageSquare],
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
              onClick={() => {
                setQrScanMode(streaks.checkedInToday && !todayAttendance?.checkOutTime ? 'checkout' : 'checkin');
                setShowQrScanner(true);
              }}
              className="mobile-bottom-btn"
              style={{ color: 'var(--accent)' }}
            >
              <QrCode size={18} />
              <span>{streaks.checkedInToday && !todayAttendance?.checkOutTime ? 'QR Exit' : 'QR Scan'}</span>
            </button>
          </div>
        </GlassSurface>
      </nav>

      <AthleteBadgesModal
        athlete={selectedAthleteBadges}
        onClose={() => setSelectedAthleteBadges(null)}
      />

      {checkInTicket && (
        <CheckInTicketOverlay
          ticket={checkInTicket}
          onClose={() => setCheckInTicket(null)}
        />
      )}
    </div>
  );
}
