import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  Users,
  CheckSquare,
  Calendar,
  CreditCard,
  Settings,
  LogOut,
  Plus,
  Trash2,
  Send,
  CheckCircle2,
  X,
  Edit3,
  QrCode,
  RefreshCw,
  Copy,
  MessageCircle,
  Eye,
  MessageSquareWarning,
  Award,
  LogOut as ExitIcon,
  Bell,
  AlertTriangle,
  HelpCircle,
  Download,
  Printer,
} from 'lucide-react';
import QRCode from 'qrcode';
import { apiFetch, clearAuth, getStoredUser } from '../api';
import ThemeToggle from '../components/ThemeToggle';
import SidebarToggleButton from '../components/SidebarToggleButton';
import GlassSurface from '../components/official/GlassSurface';
import FlickeringGrid from '../components/FlickeringGrid';
import GymCalendarManager from '../components/GymCalendarManager';
import GymGalleryManager from '../components/GymGalleryManager';
import TrainerManager from '../components/TrainerManager';
import BrandLoader from '../components/BrandLoader';
import GstInvoiceModal, { type GstBillRecord } from '../components/GstInvoiceModal';
import QrPosterModal from '../components/QrPosterModal';
import { buildWhatsAppUrl } from '../utils/whatsapp';
import { formatClockTime, formatDuration } from '../utils/timeFormat';
import { downloadCsv } from '../utils/csvExport';
import { useTabParam } from '../utils/useTabParam';

type AdminTab = 'overview' | 'members' | 'staff' | 'attendance' | 'classes' | 'fees' | 'queries' | 'complaints' | 'settings';

const ADMIN_TABS: readonly AdminTab[] = [
  'overview',
  'members',
  'staff',
  'attendance',
  'classes',
  'fees',
  'queries',
  'complaints',
  'settings',
];

export default function AdminPanel() {
  const [tab, setTab] = useTabParam<AdminTab>(ADMIN_TABS, 'overview');
  const [overview, setOverview] = useState<any>(null);
  const [members, setMembers] = useState<any[]>([]);
  const [staff, setStaff] = useState<any[]>([]);
  const [attendance, setAttendance] = useState<any[]>([]);
  const [classes, setClasses] = useState<any[]>([]);
  const [payments, setPayments] = useState<any[]>([]);
  const [queries, setQueries] = useState<any[]>([]);
  const [queryReplies, setQueryReplies] = useState<Record<string, string>>({});
  const [complaints, setComplaints] = useState<any[]>([]);
  const [memberReviews, setMemberReviews] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  // Filters & Forms
  const [memberSearch, setMemberSearch] = useState('');
  const [attDateFilter, setAttDateFilter] = useState('');
  const [attRoleFilter, setAttRoleFilter] = useState<'all' | 'member' | 'trainer' | 'worker'>('all');
  const [showAddStaff, setShowAddStaff] = useState(false);
  const [newStaff, setNewStaff] = useState({
    name: '',
    email: '',
    phone: '',
    password: '',
    role: 'trainer' as 'trainer' | 'worker',
    designation: '',
    department: '',
    shiftTiming: '06:00 AM – 02:00 PM',
  });
  const [showAddMember, setShowAddMember] = useState(false);
  const [newMember, setNewMember] = useState({
    name: '',
    email: '',
    phone: '',
    password: 'member123',
    membershipPlan: 'Monthly Iron',
    goal: 'General Strength',
  });

  const [editingMember, setEditingMember] = useState<any>(null);
  const [editingStaff, setEditingStaff] = useState<any>(null);
  const [attForm, setAttForm] = useState({
    userId: '',
    date: new Date().toISOString().slice(0, 10),
    workoutType: 'Strength',
    note: '',
  });

  const [showAddClass, setShowAddClass] = useState(false);
  const [classForm, setClassForm] = useState({
    title: '',
    category: 'Class',
    trainer: '',
    dayOfWeek: 'Monday',
    date: '',
    startTime: '07:00',
    endTime: '08:00',
    location: 'Main Floor',
    capacity: 20,
    description: '',
  });

  const [settingsForm, setSettingsForm] = useState<any>(null);
  const [qrDataUrl, setQrDataUrl] = useState<string>('');
  const [showQrPoster, setShowQrPoster] = useState(false);
  const [invoiceBill, setInvoiceBill] = useState<GstBillRecord | null>(null);
  const [confirmDialog, setConfirmDialog] = useState<{
    title: string;
    message: string;
    confirmLabel?: string;
    onConfirm: () => Promise<void> | void;
  } | null>(null);
  const [confirmBusy, setConfirmBusy] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [viewingRecord, setViewingRecord] = useState<any>(null);
  const [loadingRecordMonth, setLoadingRecordMonth] = useState(false);
  const [sentWhatsAppKeys, setSentWhatsAppKeys] = useState<string[]>(() => {
    try {
      const todayKey = `forge_wa_sent_${new Date().toISOString().slice(0, 10)}`;
      return JSON.parse(localStorage.getItem(todayKey) || '[]');
    } catch {
      return [];
    }
  });
  const navigate = useNavigate();

  function markWhatsAppSent(key: string) {
    setSentWhatsAppKeys((prev) => {
      if (prev.includes(key)) return prev;
      const next = [...prev, key];
      try {
        const todayKey = `forge_wa_sent_${new Date().toISOString().slice(0, 10)}`;
        localStorage.setItem(todayKey, JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
  }
  const currentUser = getStoredUser();

  async function loadAll() {
    try {
      const [ov, mem, stf, att, cls, pay, qry, cmp, mrev] = await Promise.all([
        apiFetch('/admin/overview'),
        apiFetch('/admin/members'),
        apiFetch('/admin/staff'),
        apiFetch('/admin/attendance'),
        apiFetch('/admin/classes'),
        apiFetch('/admin/payments'),
        apiFetch('/admin/queries'),
        apiFetch('/admin/complaints'),
        apiFetch('/admin/member-reviews'),
      ]);
      setOverview(ov);
      setMembers(mem.members || []);
      setStaff(stf.staff || []);
      setAttendance(att.attendance || []);
      setClasses(cls.classes || []);
      setPayments(pay.payments || []);
      setQueries(qry.queries || []);
      setComplaints(cmp.complaints || []);
      setMemberReviews(mrev.reviews || []);
      setSettingsForm(ov.settings);
      if (mem.members?.length && !attForm.userId) {
        setAttForm((prev) => ({ ...prev, userId: mem.members[0].id }));
      }
    } catch (err: any) {
      if (err.message.toLowerCase().includes('auth') || err.message.toLowerCase().includes('admin')) {
        clearAuth();
        navigate('/login');
      } else {
        setToast({ type: 'err', text: err.message });
      }
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadAll();
  }, []);

  useEffect(() => {
    const code = settingsForm?.checkInCode || 'FORGE-IRON-CHECKIN';
    const checkInUrl = `${window.location.origin}/checkin?code=${encodeURIComponent(code)}`;
    QRCode.toDataURL(checkInUrl, { width: 220, margin: 2 })
      .then(setQrDataUrl)
      .catch(() => {});
  }, [settingsForm?.checkInCode]);

  async function handleRotateQr() {
    try {
      const res = await apiFetch<{ checkInCode: string }>('/admin/rotate-qr', {
        method: 'POST',
      });
      setSettingsForm((prev: any) => ({ ...prev, checkInCode: res.checkInCode }));
      notify('ok', `Rotated gym check-in QR code to ${res.checkInCode}`);
    } catch (err: any) {
      notify('err', err.message);
    }
  }

  function notify(type: 'ok' | 'err', text: string) {
    setToast({ type, text });
  }

  async function openUserRecord(userId: string, month?: string) {
    setLoadingRecordMonth(true);
    try {
      const qs = month ? `?month=${encodeURIComponent(month)}` : '';
      const rec = await apiFetch(`/admin/members/${userId}/record${qs}`);
      setViewingRecord(rec);
    } catch (err: any) {
      notify('err', err.message);
    } finally {
      setLoadingRecordMonth(false);
    }
  }

  function shiftMonthStr(monthStr: string, delta: number) {
    const [y, m] = monthStr.split('-').map(Number);
    const d = new Date(y, m - 1 + delta, 1);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
  }

  async function handleAddMember(e: React.FormEvent) {
    e.preventDefault();
    try {
      await apiFetch('/admin/members', {
        method: 'POST',
        body: JSON.stringify(newMember),
      });
      setShowAddMember(false);
      setNewMember({
        name: '',
        email: '',
        phone: '',
        password: 'member123',
        membershipPlan: 'Monthly Iron',
        goal: 'General Strength',
      });
      notify('ok', 'Member created successfully.');
      await loadAll();
    } catch (err: any) {
      notify('err', err.message);
    }
  }

  async function handleSaveMemberEdit(e: React.FormEvent) {
    e.preventDefault();
    if (!editingMember) return;
    try {
      await apiFetch(`/admin/members/${editingMember.id}`, {
        method: 'PATCH',
        body: JSON.stringify({
          name: editingMember.name,
          phone: editingMember.phone,
          membershipPlan: editingMember.membershipPlan,
          feeDueDate: editingMember.feeDueDate,
          status: editingMember.status,
          goal: editingMember.goal,
        }),
      });
      setEditingMember(null);
      notify('ok', 'Member updated.');
      await loadAll();
    } catch (err: any) {
      notify('err', err.message);
    }
  }

  function handleDeleteMember(id: string, name: string) {
    setConfirmDialog({
      title: `Delete ${name}?`,
      message: `Remove ${name}'s member profile? This permanently deletes their attendance records and class bookings.`,
      confirmLabel: 'Delete Member',
      onConfirm: async () => {
        const prev = members;
        setMembers((m) => m.filter((item) => item.id !== id));
        try {
          await apiFetch(`/admin/members/${id}`, { method: 'DELETE' });
          notify('ok', `Removed ${name}.`);
          loadAll().catch(() => {});
        } catch (err: any) {
          setMembers(prev);
          notify('err', `${err.message || 'Could not remove member.'} Reverted — please try again.`);
        }
      },
    });
  }

  async function handleMarkAttendance(e: React.FormEvent) {
    e.preventDefault();
    try {
      await apiFetch('/admin/attendance', {
        method: 'POST',
        body: JSON.stringify(attForm),
      });
      notify('ok', 'Attendance marked.');
      await loadAll();
    } catch (err: any) {
      notify('err', err.message);
    }
  }

  async function handleDeleteAttendance(id: string) {
    const prev = attendance;
    setAttendance((list) => list.filter((a) => a.id !== id));
    try {
      await apiFetch(`/admin/attendance/${id}`, { method: 'DELETE' });
      notify('ok', 'Attendance entry removed.');
      loadAll().catch(() => {});
    } catch (err: any) {
      setAttendance(prev);
      notify('err', `${err.message || 'Could not delete entry.'} Reverted — please try again.`);
    }
  }

  async function handleMarkAttendanceExit(id: string, name: string) {
    const nowIso = new Date().toISOString();
    const prev = attendance;
    setAttendance((list) =>
      list.map((a) =>
        a.id === id
          ? {
              ...a,
              checkOutTime: nowIso,
              durationMinutes: Math.max(
                1,
                Math.round((new Date(nowIso).getTime() - new Date(a.checkInTime).getTime()) / 60000)
              ),
              exitMarkedBy: 'admin',
            }
          : a
      )
    );
    try {
      await apiFetch(`/admin/attendance/${id}/exit`, { method: 'POST' });
      notify('ok', `Exit marked for ${name}.`);
      loadAll().catch(() => {});
    } catch (err: any) {
      setAttendance(prev);
      notify('err', `${err.message || 'Could not mark exit.'} Reverted.`);
    }
  }

  async function handleAddStaff(e: React.FormEvent) {
    e.preventDefault();
    try {
      await apiFetch('/admin/staff', {
        method: 'POST',
        body: JSON.stringify(newStaff),
      });
      setShowAddStaff(false);
      setNewStaff({
        name: '',
        email: '',
        phone: '',
        password: '',
        role: 'trainer',
        designation: '',
        department: '',
        shiftTiming: '06:00 AM – 02:00 PM',
      });
      notify('ok', 'Trainer / staff login account created.');
      await loadAll();
    } catch (err: any) {
      notify('err', err.message);
    }
  }

  async function handleSaveStaffEdit(e: React.FormEvent) {
    e.preventDefault();
    if (!editingStaff) return;
    try {
      await apiFetch(`/admin/staff/${editingStaff.id}`, {
        method: 'PATCH',
        body: JSON.stringify(editingStaff),
      });
      setEditingStaff(null);
      notify('ok', 'Trainer / staff details updated.');
      await loadAll();
    } catch (err: any) {
      notify('err', err.message);
    }
  }

  async function handleSendStaffTimingAlert(s: any) {
    const alertSummary =
      (s.timingAlerts || []).length > 0
        ? s.timingAlerts.map((a: any) => a.title).join('; ')
        : `Shift timing: ${s.shiftTiming || 'Daily'}`;
    try {
      await apiFetch(`/admin/staff/${s.id}/alert`, {
        method: 'POST',
        body: JSON.stringify({
          title: 'Trainer Timing & Shift Alert',
          message: `Admin reminder (${s.shiftTiming || 'Daily'}): ${alertSummary}. Ensure reception QR scan at Entry & Exit.`,
        }),
      });
      notify('ok', `Timing alert sent to ${s.name}'s Staff Desk.`);
    } catch (err: any) {
      notify('err', err.message);
    }
  }

  function handleDeleteStaff(id: string, name: string) {
    setConfirmDialog({
      title: `Remove ${name}?`,
      message: `Remove the staff login account for ${name}? Any trainer badges issued by them will also be removed.`,
      confirmLabel: 'Remove Staff',
      onConfirm: async () => {
        const prev = staff;
        setStaff((s) => s.filter((item) => item.id !== id));
        try {
          await apiFetch(`/admin/staff/${id}`, { method: 'DELETE' });
          notify('ok', `Removed staff account ${name}.`);
          loadAll().catch(() => {});
        } catch (err: any) {
          setStaff(prev);
          notify('err', err.message);
        }
      },
    });
  }

  async function handleCreateClass(e: React.FormEvent) {
    e.preventDefault();
    try {
      await apiFetch('/admin/classes', {
        method: 'POST',
        body: JSON.stringify(classForm),
      });
      setShowAddClass(false);
      setClassForm({
        title: '',
        category: 'Class',
        trainer: '',
        dayOfWeek: 'Monday',
        date: '',
        startTime: '07:00',
        endTime: '08:00',
        location: 'Main Floor',
        capacity: 20,
        description: '',
      });
      notify('ok', 'Class/Event published.');
      await loadAll();
    } catch (err: any) {
      notify('err', err.message);
    }
  }

  function handleDeleteClass(id: string, title: string) {
    setConfirmDialog({
      title: `Delete "${title}"?`,
      message: `Remove this scheduled class/event? Enrolled members will lose their booking for this session.`,
      confirmLabel: 'Delete Class',
      onConfirm: async () => {
        const prev = classes;
        setClasses((list) => list.filter((c) => c.id !== id));
        try {
          await apiFetch(`/admin/classes/${id}`, { method: 'DELETE' });
          notify('ok', 'Class/Event deleted.');
          loadAll().catch(() => {});
        } catch (err: any) {
          setClasses(prev);
          notify('err', `${err.message || 'Could not delete class.'} Reverted — please try again.`);
        }
      },
    });
  }

  async function handleRecordPayment(member: any) {
    try {
      await apiFetch('/admin/payments', {
        method: 'POST',
        body: JSON.stringify({
          userId: member.id,
          plan: member.membershipPlan,
          amount: member.feeAmount,
          method: 'Card',
          note: 'Admin desk renewal',
        }),
      });
      notify('ok', `Recorded ₹${Number(member.feeAmount).toLocaleString('en-IN')} payment for ${member.name}. Due date extended.`);
      await loadAll();
    } catch (err: any) {
      notify('err', err.message);
    }
  }

  async function handleSendReminders(userId?: string) {
    try {
      const res = await apiFetch<{ sentCount: number }>('/admin/reminders', {
        method: 'POST',
        body: JSON.stringify(userId ? { userId } : { target: 'due_and_overdue' }),
      });
      notify('ok', `Sent ${res.sentCount} fee reminder notification(s).`);
    } catch (err: any) {
      notify('err', err.message);
    }
  }

  async function handleApproveMember(member: any) {
    try {
      const res = await apiFetch<{ bill: { billNumber: string } }>(
        `/admin/members/${member.id}/approve`,
        {
          method: 'POST',
          body: JSON.stringify({ plan: member.membershipPlan, method: 'UPI' }),
        }
      );
      notify('ok', `Approved ${member.name} & settled bill ${res.bill.billNumber}.`);
      await loadAll();
    } catch (err: any) {
      notify('err', err.message);
    }
  }

  async function handleViewRecord(memberId: string) {
    try {
      const res = await apiFetch(`/admin/members/${memberId}/record`);
      setViewingRecord(res);
    } catch (err: any) {
      notify('err', err.message);
    }
  }

  async function handleApprovePayment(billId: string) {
    try {
      const res = await apiFetch<{ bill: { billNumber: string; nextDueDate: string } }>(
        `/admin/payments/${billId}/approve`,
        { method: 'POST' }
      );
      notify(
        'ok',
        `Approved bill ${res.bill.billNumber}. Plan usage started today until ${res.bill.nextDueDate}.`
      );
      await loadAll();
    } catch (err: any) {
      notify('err', err.message);
    }
  }

  async function handleSaveSettings(e: React.FormEvent) {
    e.preventDefault();
    try {
      await apiFetch('/admin/settings', {
        method: 'PATCH',
        body: JSON.stringify(settingsForm),
      });
      notify('ok', 'Gym settings saved.');
      await loadAll();
    } catch (err: any) {
      notify('err', err.message);
    }
  }

  if (loading) {
    return (
      <BrandLoader
        fullScreen
        label="Loading Admin Command Center"
        sublabel="Syncing members, staff shifts, attendance logs, and GST billing..."
      />
    );
  }

  const filteredMembers = members.filter(
    (m) =>
      m.name.toLowerCase().includes(memberSearch.toLowerCase()) ||
      m.email.toLowerCase().includes(memberSearch.toLowerCase())
  );

  const filteredAttendance = attendance.filter((a) => {
    const dateOk = attDateFilter ? a.date === attDateFilter : true;
    const roleOk = attRoleFilter === 'all' ? true : (a.userRole || 'member') === attRoleFilter;
    return dateOk && roleOk;
  });

  const maxBar = Math.max(1, ...(overview?.last7Days || []).map((d: any) => d.count));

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
            <span>FORGE &amp; IRON · ADMIN</span>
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
                className="btn btn-ghost btn-sm mobile-only-btn"
                onClick={() => setSidebarOpen(false)}
                aria-label="Close menu"
              >
                <X size={16} />
              </button>
            </div>

            {/* Admin Summary Card */}
            <div
              style={{
                padding: 14,
                borderRadius: 'var(--radius-md)',
                backgroundColor: 'var(--bg-surface)',
                border: '1px solid var(--border-subtle)',
                display: 'flex',
                flexDirection: 'column',
                gap: 6,
              }}
            >
              <div style={{ fontWeight: 700, fontSize: '0.95rem' }}>{currentUser?.name || 'Admin'}</div>
              <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>
                Admin Command Center
              </div>
              {overview && (
                <div style={{ display: 'flex', gap: 8, paddingTop: 6, borderTop: '1px solid var(--border-subtle)', fontSize: '0.75rem' }}>
                  <span className="badge badge-ok mono tabular">{overview.kpis.activeMembers} active</span>
                  <span className="badge badge-danger mono tabular">{overview.kpis.overdueCount} overdue</span>
                </div>
              )}
            </div>

            <nav style={{ display: 'flex', flexDirection: 'column', gap: 4 }} aria-label="Admin Navigation">
              {(
                [
                  ['overview', 'Overview', LayoutDashboard],
                  ['members', 'Members', Users],
                  ['staff', 'Trainers & Workers', Award],
                  ['attendance', 'Attendance & QR', CheckSquare],
                  ['classes', 'Classes & Events', Calendar],
                  ['fees', 'Fees & Reminders', CreditCard],
                  ['queries', 'In-App Queries', HelpCircle],
                  ['complaints', 'Complaints & Reviews', MessageSquareWarning],
                  ['settings', 'Gym Settings', Settings],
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

          <div style={{ display: 'flex', flexDirection: 'column', gap: 10, paddingTop: 14, borderTop: '1px solid var(--border-subtle)' }}>
            <Link to="/portal" className="btn btn-secondary btn-sm" style={{ width: '100%' }}>
              Switch to Member View
            </Link>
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

        {toast && (
          <div
            role="status"
            style={{
              padding: '10px 14px',
              borderRadius: 'var(--radius-sm)',
              backgroundColor:
                toast.type === 'ok' ? 'var(--status-ok-soft)' : 'var(--status-danger-soft)',
              color: toast.type === 'ok' ? 'var(--status-ok)' : 'var(--status-danger)',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              fontSize: '0.875rem',
            }}
          >
            <span>{toast.text}</span>
            <button type="button" onClick={() => setToast(null)} className="btn btn-ghost btn-sm">
              <X size={14} />
            </button>
          </div>
        )}

        {/* OVERVIEW */}
        {tab === 'overview' && overview && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
            {/* Obsidian Command Center Hero Banner (inspired by Home Page + Member Portal) */}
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
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 12 }}>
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
                      Admin Command Center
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
                      Welcome back, {(currentUser?.name || 'Admin').split(' ')[0]}
                    </h1>
                    <p style={{ fontSize: '0.86rem', color: 'rgba(245, 242, 235, 0.72)', marginTop: 6 }}>
                      {overview.kpis.membersOnFloorToday ?? 0} members &amp; {overview.kpis.staffOnFloorToday ?? 0} staff on floor ·{' '}
                      {overview.kpis.overdueCount} overdue fee{overview.kpis.overdueCount === 1 ? '' : 's'}
                    </p>
                  </div>
                  <span className="badge badge-accent mono tabular">
                    {overview.kpis.activeMembers} Active
                  </span>
                </div>

                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                  <button
                    type="button"
                    onClick={() => setTab('attendance')}
                    className="btn btn-primary btn-sm"
                  >
                    <CheckSquare size={14} />
                    QR &amp; Attendance
                  </button>
                  <button
                    type="button"
                    onClick={() => setTab('members')}
                    className="btn btn-secondary btn-sm"
                    style={{
                      backgroundColor: 'rgba(255,255,255,0.08)',
                      borderColor: 'rgba(255,255,255,0.18)',
                      color: '#f5f2eb',
                    }}
                  >
                    <Users size={14} />
                    Members
                  </button>
                  <button
                    type="button"
                    onClick={() => setTab('fees')}
                    className="btn btn-secondary btn-sm"
                    style={{
                      backgroundColor: 'rgba(255,255,255,0.08)',
                      borderColor: 'rgba(255,255,255,0.18)',
                      color: '#f5f2eb',
                    }}
                  >
                    <CreditCard size={14} />
                    Fees
                  </button>
                  <button
                    type="button"
                    onClick={() => handleSendReminders()}
                    className="btn btn-secondary btn-sm"
                    style={{
                      backgroundColor: 'rgba(255,255,255,0.08)',
                      borderColor: 'rgba(255,255,255,0.18)',
                      color: '#f5f2eb',
                    }}
                  >
                    <Send size={14} />
                    Notify Due
                  </button>
                </div>
              </div>
            </div>

            <div className="kpi-grid">
              <div className="panel panel-interactive kpi-card" onClick={() => setTab('members')} style={{ cursor: 'pointer' }}>
                <div className="kpi-head">
                  <span>Active Members</span>
                  <span className="stat-icon-chip"><Users size={16} /></span>
                </div>
                <div className="kpi-value">
                  {overview.kpis.activeMembers}
                </div>
              </div>
              <div className="panel panel-interactive kpi-card" onClick={() => setTab('attendance')} style={{ cursor: 'pointer' }}>
                <div className="kpi-head">
                  <span>Checked In Today</span>
                  <span className="stat-icon-chip"><CheckCircle2 size={16} /></span>
                </div>
                <div className="kpi-value" style={{ color: 'var(--status-ok)' }}>
                  {overview.kpis.checkedInToday}
                </div>
                <div style={{ fontSize: '0.76rem', color: 'var(--text-secondary)', marginTop: 4 }}>
                  {overview.kpis.membersOnFloorToday ?? 0} members · {overview.kpis.staffOnFloorToday ?? 0} staff
                </div>
              </div>
              <div className="panel panel-interactive kpi-card" onClick={() => setTab('staff')} style={{ cursor: 'pointer' }}>
                <div className="kpi-head">
                  <span>Trainers &amp; Staff</span>
                  <span className="stat-icon-chip"><Award size={16} /></span>
                </div>
                <div className="kpi-value">
                  {overview.kpis.totalStaff ?? staff.length}
                </div>
                {(overview.kpis.trainerAlertCount ?? 0) > 0 && (
                  <span
                    style={{
                      marginTop: 4,
                      fontSize: '0.75rem',
                      color: 'var(--status-warn)',
                      fontWeight: 600,
                    }}
                  >
                    {overview.kpis.trainerAlertCount} timing alert(s) →
                  </span>
                )}
              </div>
              <div className="panel panel-interactive kpi-card" onClick={() => setTab('fees')} style={{ cursor: 'pointer' }}>
                <div className="kpi-head">
                  <span>Overdue Fees</span>
                  <span className="stat-icon-chip"><CreditCard size={16} /></span>
                </div>
                <div className="kpi-value" style={{ color: 'var(--status-danger)' }}>
                  {overview.kpis.overdueCount}
                </div>
              </div>
              <div className="panel panel-interactive kpi-card" onClick={() => setTab('fees')} style={{ cursor: 'pointer' }}>
                <div className="kpi-head">
                  <span>Due Within 7 Days</span>
                  <span className="stat-icon-chip"><Calendar size={16} /></span>
                </div>
                <div className="kpi-value" style={{ color: 'var(--status-warn)' }}>
                  {overview.kpis.dueSoonCount}
                </div>
              </div>
              <div className="panel panel-interactive kpi-card" onClick={() => setTab('fees')} style={{ cursor: 'pointer' }}>
                <div className="kpi-head">
                  <span>Recorded Revenue</span>
                  <span className="stat-icon-chip"><CreditCard size={16} /></span>
                </div>
                <div className="kpi-value" style={{ color: 'var(--accent)' }}>
                  ₹{Number(overview.kpis.totalRevenue).toLocaleString('en-IN')}
                </div>
              </div>
            </div>

            <div className="panel" style={{ padding: 24 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12, marginBottom: 18 }}>
                <div>
                  <h2 style={{ fontSize: '1.15rem', fontWeight: 600 }}>7-Day Daily Check-In Volume</h2>
                  <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
                    Verified member attendance across the past week
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => handleSendReminders()}
                  className="btn btn-secondary btn-sm"
                  style={{ whiteSpace: 'nowrap', flexShrink: 0 }}
                >
                  <Send size={14} />
                  Notify Due Members
                </button>
              </div>

              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(7, 1fr)',
                  gap: 12,
                  alignItems: 'end',
                  height: 160,
                  paddingTop: 16,
                }}
              >
                {overview.last7Days.map((d: any) => (
                  <div
                    key={d.date}
                    style={{
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      gap: 6,
                      height: '100%',
                      justifyContent: 'flex-end',
                    }}
                  >
                    <span className="mono tabular" style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                      {d.count}
                    </span>
                    <div
                      style={{
                        width: '100%',
                        maxWidth: 44,
                        height: `${Math.max(10, (d.count / maxBar) * 100)}%`,
                        backgroundColor: 'var(--accent)',
                        borderRadius: 'var(--radius-sm) var(--radius-sm) 0 0',
                      }}
                    />
                    <span className="mono tabular" style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                      {d.date.slice(5)}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* Raw Data Snapshot Tables on Admin Overview */}
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 420px), 1fr))',
                gap: 18,
              }}
            >
              <div className="panel table-wrap">
                <div style={{ padding: '14px 18px', borderBottom: '1px solid var(--border-subtle)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <h3 style={{ fontSize: '1.05rem', fontWeight: 600 }}>Recent Entries &amp; Exits (All Roles)</h3>
                  <button type="button" onClick={() => setTab('attendance')} className="btn btn-ghost btn-sm">
                    View All
                  </button>
                </div>
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Date</th>
                      <th>Name &amp; Role</th>
                      <th>Entry / Exit</th>
                      <th>Focus / Shift</th>
                    </tr>
                  </thead>
                  <tbody>
                    {attendance.slice(0, 8).map((a) => (
                      <tr key={a.id}>
                        <td className="mono tabular">{a.date}</td>
                        <td>
                          <div style={{ fontWeight: 600 }}>{a.memberName}</div>
                          <span className={`badge ${a.userRole === 'trainer' ? 'badge-accent' : a.userRole === 'worker' ? 'badge-ok' : 'badge-neutral'}`}>
                            {a.userRole || 'member'}
                          </span>
                        </td>
                        <td className="mono tabular" style={{ fontSize: '0.8rem' }}>
                          <div>In: {formatClockTime(a.checkInTime)}</div>
                          <div>Out: {a.checkOutTime ? formatClockTime(a.checkOutTime) : 'On Floor'}</div>
                        </td>
                        <td>{a.workoutType}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="panel table-wrap">
                <div style={{ padding: '14px 18px', borderBottom: '1px solid var(--border-subtle)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <h3 style={{ fontSize: '1.05rem', fontWeight: 600 }}>Fee Due &amp; Overdue Watchlist</h3>
                  <button type="button" onClick={() => setTab('fees')} className="btn btn-ghost btn-sm">
                    Manage Fees
                  </button>
                </div>
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Member</th>
                      <th>Plan</th>
                      <th>Due Date</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {members
                      .slice()
                      .sort((a, b) => a.feeInfo.daysUntilDue - b.feeInfo.daysUntilDue)
                      .slice(0, 6)
                      .map((m) => (
                        <tr key={m.id}>
                          <td style={{ fontWeight: 600 }}>{m.name}</td>
                          <td style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>{m.membershipPlan}</td>
                          <td className="mono tabular">{m.feeDueDate}</td>
                          <td>
                            <span
                              className={`badge ${
                                m.feeInfo.status === 'paid'
                                  ? 'badge-ok'
                                  : m.feeInfo.status === 'due_soon'
                                  ? 'badge-warn'
                                  : 'badge-danger'
                              }`}
                            >
                              {m.feeInfo.status === 'overdue'
                                ? `Overdue ${Math.abs(m.feeInfo.daysUntilDue)}d`
                                : m.feeInfo.status === 'due_soon'
                                ? `Due ${m.feeInfo.daysUntilDue}d`
                                : 'Paid'}
                            </span>
                          </td>
                        </tr>
                      ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* MEMBERS */}
        {tab === 'members' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12 }}>
              <input
                className="input"
                style={{ maxWidth: 320 }}
                placeholder="Search members by name or email..."
                value={memberSearch}
                onChange={(e) => setMemberSearch(e.target.value)}
              />
              <button
                type="button"
                onClick={() => setShowAddMember(!showAddMember)}
                className="btn btn-primary btn-sm"
              >
                <Plus size={15} />
                Add Member
              </button>
            </div>

            {showAddMember && (
              <form
                onSubmit={handleAddMember}
                className="panel"
                style={{
                  padding: 20,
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
                    value={newMember.name}
                    onChange={(e) => setNewMember({ ...newMember, name: e.target.value })}
                  />
                </label>
                <label className="field">
                  <span className="field-label">Email</span>
                  <input
                    className="input"
                    type="email"
                    required
                    value={newMember.email}
                    onChange={(e) => setNewMember({ ...newMember, email: e.target.value })}
                  />
                </label>
                <label className="field">
                  <span className="field-label">Phone</span>
                  <input
                    className="input"
                    value={newMember.phone}
                    onChange={(e) => setNewMember({ ...newMember, phone: e.target.value })}
                  />
                </label>
                <label className="field">
                  <span className="field-label">Plan</span>
                  <select
                    className="select"
                    value={newMember.membershipPlan}
                    onChange={(e) => setNewMember({ ...newMember, membershipPlan: e.target.value })}
                  >
                    {(overview?.settings.plans || []).map((p: any) => (
                      <option key={p.name} value={p.name}>
                        {p.name} (₹{Number(p.price).toLocaleString('en-IN')})
                      </option>
                    ))}
                  </select>
                </label>
                <label className="field">
                  <span className="field-label">Initial Password</span>
                  <input
                    className="input"
                    value={newMember.password}
                    onChange={(e) => setNewMember({ ...newMember, password: e.target.value })}
                  />
                </label>
                <div style={{ display: 'flex', alignItems: 'flex-end', gap: 8 }}>
                  <button type="submit" className="btn btn-primary btn-sm">
                    Save Member
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowAddMember(false)}
                    className="btn btn-ghost btn-sm"
                  >
                    Cancel
                  </button>
                </div>
              </form>
            )}

            {editingMember && (
              <form
                onSubmit={handleSaveMemberEdit}
                className="panel"
                style={{
                  padding: 20,
                  borderColor: 'var(--accent)',
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 190px), 1fr))',
                  gap: 12,
                }}
              >
                <label className="field">
                  <span className="field-label">Name</span>
                  <input
                    className="input"
                    value={editingMember.name}
                    onChange={(e) => setEditingMember({ ...editingMember, name: e.target.value })}
                  />
                </label>
                <label className="field">
                  <span className="field-label">Plan</span>
                  <select
                    className="select"
                    value={editingMember.membershipPlan}
                    onChange={(e) =>
                      setEditingMember({ ...editingMember, membershipPlan: e.target.value })
                    }
                  >
                    {(overview?.settings.plans || []).map((p: any) => (
                      <option key={p.name} value={p.name}>
                        {p.name}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="field">
                  <span className="field-label">Fee Due Date</span>
                  <input
                    className="input"
                    type="date"
                    value={editingMember.feeDueDate}
                    onChange={(e) =>
                      setEditingMember({ ...editingMember, feeDueDate: e.target.value })
                    }
                  />
                </label>
                <label className="field">
                  <span className="field-label">Status</span>
                  <select
                    className="select"
                    value={editingMember.status}
                    onChange={(e) => setEditingMember({ ...editingMember, status: e.target.value })}
                  >
                    <option value="active">active</option>
                    <option value="paused">paused</option>
                    <option value="inactive">inactive</option>
                  </select>
                </label>
                <div style={{ display: 'flex', alignItems: 'flex-end', gap: 8 }}>
                  <button type="submit" className="btn btn-primary btn-sm">
                    Update
                  </button>
                  <button
                    type="button"
                    onClick={() => setEditingMember(null)}
                    className="btn btn-ghost btn-sm"
                  >
                    Cancel
                  </button>
                </div>
              </form>
            )}

            <div className="panel table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Member</th>
                    <th>Plan</th>
                    <th>Streak</th>
                    <th>Fee Due</th>
                    <th>Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredMembers.map((m) => (
                    <tr key={m.id}>
                      <td>
                        <div style={{ fontWeight: 600 }}>{m.name}</div>
                        <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>{m.email}</div>
                      </td>
                      <td>{m.membershipPlan}</td>
                      <td className="mono tabular">{m.streaks.currentStreak}d</td>
                      <td className="mono tabular">
                        <div>{m.feeDueDate}</div>
                        <span
                          className={`badge ${
                            m.feeInfo.status === 'paid'
                              ? 'badge-ok'
                              : m.feeInfo.status === 'due_soon'
                              ? 'badge-warn'
                              : 'badge-danger'
                          }`}
                        >
                          {m.feeInfo.status}
                        </span>
                      </td>
                      <td>
                        <span
                          className={`badge ${
                            m.status === 'active'
                              ? 'badge-ok'
                              : m.status === 'pending'
                              ? 'badge-warn'
                              : 'badge-danger'
                          }`}
                        >
                          {m.status}
                        </span>
                      </td>
                      <td>
                        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                          {m.status === 'pending' && (
                            <button
                              type="button"
                              onClick={() => handleApproveMember(m)}
                              className="btn btn-primary btn-sm"
                            >
                              Approve &amp; Bill
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => handleViewRecord(m.id)}
                            className="btn btn-secondary btn-sm"
                            aria-label={`View record for ${m.name}`}
                            title="View Full Profile & Work Record"
                          >
                            <Eye size={14} />
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditingMember(m)}
                            className="btn btn-secondary btn-sm"
                            aria-label={`Edit ${m.name}`}
                          >
                            <Edit3 size={14} />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteMember(m.id, m.name)}
                            className="btn btn-danger btn-sm"
                            aria-label={`Delete ${m.name}`}
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* ATTENDANCE */}
        {tab === 'attendance' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            {/* Gym Reception QR Code Card */}
            <div
              className="panel"
              style={{
                padding: 22,
                display: 'flex',
                flexWrap: 'wrap',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 20,
              }}
            >
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8, maxWidth: 460 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <span className="stat-icon-chip">
                    <QrCode size={18} />
                  </span>
                  <h2 style={{ fontSize: '1.15rem', fontWeight: 700 }}>
                    Gym Reception Check-In QR Code
                  </h2>
                </div>
                <p style={{ fontSize: '0.875rem', color: 'var(--text-secondary)' }}>
                  Display or print this QR code at the gym front desk. Members scan it with their phone
                  camera or the Member Portal scanner to mark daily attendance.
                </p>
                <div style={{ fontSize: '0.85rem' }}>
                  Active Code:{' '}
                  <span className="badge badge-accent mono">
                    {settingsForm?.checkInCode || 'FORGE-IRON-CHECKIN'}
                  </span>
                </div>
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', paddingTop: 4 }}>
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() => {
                      const code = settingsForm?.checkInCode || 'FORGE-IRON-CHECKIN';
                      const url = `${window.location.origin}/checkin?code=${encodeURIComponent(code)}`;
                      navigator.clipboard?.writeText(url);
                      notify('ok', 'Check-in QR link copied to clipboard.');
                    }}
                  >
                    <Copy size={14} />
                    Copy Check-In Link
                  </button>
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={handleRotateQr}
                  >
                    <RefreshCw size={14} />
                    Rotate QR Code
                  </button>
                  <button
                    type="button"
                    className="btn btn-primary btn-sm"
                    onClick={() => setShowQrPoster(true)}
                  >
                    <Printer size={14} />
                    Print / Download QR Poster
                  </button>
                </div>
              </div>

              {qrDataUrl && (
                <div
                  style={{
                    padding: 12,
                    borderRadius: 'var(--radius-md)',
                    backgroundColor: '#ffffff',
                    border: '1px solid var(--border-subtle)',
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    gap: 6,
                  }}
                >
                  <img
                    src={qrDataUrl}
                    alt="Gym Check-In QR Code"
                    width={168}
                    height={168}
                    style={{ display: 'block' }}
                  />
                  <span className="mono" style={{ fontSize: '0.72rem', color: '#121215', fontWeight: 600 }}>
                    SCAN TO CHECK IN
                  </span>
                </div>
              )}
            </div>

            <form
              onSubmit={handleMarkAttendance}
              className="panel"
              style={{
                padding: 20,
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 180px), 1fr))',
                gap: 12,
                alignItems: 'end',
              }}
            >
              <label className="field">
                <span className="field-label">Member / Trainer / Worker</span>
                <select
                  className="select"
                  value={attForm.userId}
                  onChange={(e) => setAttForm({ ...attForm, userId: e.target.value })}
                >
                  {members.map((m) => (
                    <option key={m.id} value={m.id}>
                      [Member] {m.name}
                    </option>
                  ))}
                  {staff.map((s) => (
                    <option key={s.id} value={s.id}>
                      [{s.role === 'trainer' ? 'Trainer' : 'Worker'}] {s.name}
                    </option>
                  ))}
                </select>
              </label>
              <label className="field">
                <span className="field-label">Date</span>
                <input
                  className="input"
                  type="date"
                  value={attForm.date}
                  onChange={(e) => setAttForm({ ...attForm, date: e.target.value })}
                />
              </label>
              <label className="field">
                <span className="field-label">Workout</span>
                <input
                  className="input"
                  value={attForm.workoutType}
                  onChange={(e) => setAttForm({ ...attForm, workoutType: e.target.value })}
                />
              </label>
              <button type="submit" className="btn btn-primary btn-sm">
                <CheckCircle2 size={15} />
                Mark Attendance
              </button>
            </form>

            <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
              <label style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>Filter Date:</label>
              <input
                className="input"
                type="date"
                style={{ maxWidth: 180 }}
                value={attDateFilter}
                onChange={(e) => setAttDateFilter(e.target.value)}
              />
              <button
                type="button"
                onClick={() => setAttDateFilter(new Date().toISOString().slice(0, 10))}
                className={`btn btn-sm ${attDateFilter === new Date().toISOString().slice(0, 10) ? 'btn-primary' : 'btn-secondary'}`}
              >
                Today
              </button>
              <button
                type="button"
                onClick={() => {
                  const y = new Date();
                  y.setDate(y.getDate() - 1);
                  setAttDateFilter(y.toISOString().slice(0, 10));
                }}
                className="btn btn-secondary btn-sm"
              >
                Yesterday
              </button>
              {attDateFilter && (
                <button type="button" onClick={() => setAttDateFilter('')} className="btn btn-ghost btn-sm">
                  All Dates
                </button>
              )}
              <div style={{ display: 'flex', gap: 6, marginLeft: 'auto', flexWrap: 'wrap' }}>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() =>
                    downloadCsv(
                      `forge-iron-attendance-${attDateFilter || 'all'}.csv`,
                      ['Date', 'Name', 'Role', 'Focus', 'Entry Time', 'Exit Time', 'Duration (min)', 'Marked By'],
                      filteredAttendance.map((a) => [
                        a.date,
                        a.memberName,
                        a.userRole || 'member',
                        a.workoutType,
                        formatClockTime(a.checkInTime),
                        a.checkOutTime ? formatClockTime(a.checkOutTime) : 'On Floor',
                        a.durationMinutes ?? '',
                        a.markedBy,
                      ])
                    )
                  }
                >
                  <Download size={14} />
                  Export CSV
                </button>
                {(['all', 'member', 'trainer', 'worker'] as const).map((r) => (
                  <button
                    key={r}
                    type="button"
                    onClick={() => setAttRoleFilter(r)}
                    className={`btn btn-sm ${attRoleFilter === r ? 'btn-primary' : 'btn-secondary'}`}
                  >
                    {r === 'all' ? 'All Roles' : r === 'member' ? 'Members' : r === 'trainer' ? 'Trainers' : 'Workers'}
                  </button>
                ))}
              </div>
            </div>

            {(() => {
              const grouped = new Map<string, any[]>();
              filteredAttendance.forEach((a) => {
                const list = grouped.get(a.date) || [];
                list.push(a);
                grouped.set(a.date, list);
              });
              const dateKeys = Array.from(grouped.keys()).sort((a, b) => b.localeCompare(a)).slice(0, 14);
              if (dateKeys.length === 0) {
                return (
                  <div className="panel" style={{ padding: 24, color: 'var(--text-secondary)' }}>
                    No attendance records found for the selected date.
                  </div>
                );
              }
              return dateKeys.map((dateStr) => {
                const rows = grouped.get(dateStr) || [];
                return (
                  <div key={dateStr} className="panel table-wrap">
                    <div
                      style={{
                        padding: '12px 16px',
                        borderBottom: '1px solid var(--border-subtle)',
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        backgroundColor: 'var(--bg-surface)',
                      }}
                    >
                      <strong className="mono tabular" style={{ fontSize: '0.95rem' }}>
                        {dateStr}
                      </strong>
                      <span className="badge badge-accent mono tabular">
                        {rows.length} check-in{rows.length === 1 ? '' : 's'}
                      </span>
                    </div>
                    <table className="data-table">
                      <thead>
                        <tr>
                          <th>Name &amp; Role</th>
                          <th>Focus / Shift</th>
                          <th>Entry</th>
                          <th>Exit</th>
                          <th>Duration</th>
                          <th>Marked By</th>
                          <th>Action</th>
                        </tr>
                      </thead>
                      <tbody>
                        {rows.map((a) => (
                          <tr key={a.id}>
                            <td>
                              <div style={{ fontWeight: 600 }}>{a.memberName}</div>
                              <span
                                className={`badge ${
                                  a.userRole === 'trainer'
                                    ? 'badge-accent'
                                    : a.userRole === 'worker'
                                    ? 'badge-ok'
                                    : 'badge-neutral'
                                }`}
                                style={{ marginTop: 2 }}
                              >
                                {a.userRole || 'member'}
                              </span>
                            </td>
                            <td>
                              <div>{a.workoutType}</div>
                              {a.note && (
                                <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>{a.note}</div>
                              )}
                            </td>
                            <td className="mono tabular">{formatClockTime(a.checkInTime)}</td>
                            <td className="mono tabular">
                              {a.checkOutTime ? (
                                formatClockTime(a.checkOutTime)
                              ) : (
                                <span className="badge badge-warn">On Floor</span>
                              )}
                            </td>
                            <td className="mono tabular">{formatDuration(a.durationMinutes)}</td>
                            <td>
                              <span className="badge badge-neutral">{a.markedBy}</span>
                            </td>
                            <td>
                              <div style={{ display: 'flex', gap: 6 }}>
                                {!a.checkOutTime && (
                                  <button
                                    type="button"
                                    onClick={() => handleMarkAttendanceExit(a.id, a.memberName)}
                                    className="btn btn-secondary btn-sm"
                                    title="Mark Exit now"
                                  >
                                    <ExitIcon size={13} />
                                    Exit
                                  </button>
                                )}
                                <button
                                  type="button"
                                  onClick={() => handleDeleteAttendance(a.id)}
                                  className="btn btn-danger btn-sm"
                                  aria-label="Delete attendance record"
                                >
                                  <Trash2 size={14} />
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                );
              });
            })()}
          </div>
        )}

        {/* CLASSES & EVENTS */}
        {tab === 'classes' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
              <button
                type="button"
                onClick={() => setShowAddClass(!showAddClass)}
                className="btn btn-primary btn-sm"
              >
                <Plus size={15} />
                Create Class / Event
              </button>
            </div>

            {showAddClass && (
              <form
                onSubmit={handleCreateClass}
                className="panel"
                style={{
                  padding: 20,
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 200px), 1fr))',
                  gap: 12,
                }}
              >
                <label className="field">
                  <span className="field-label">Title</span>
                  <input
                    className="input"
                    required
                    value={classForm.title}
                    onChange={(e) => setClassForm({ ...classForm, title: e.target.value })}
                  />
                </label>
                <label className="field">
                  <span className="field-label">Category</span>
                  <select
                    className="select"
                    value={classForm.category}
                    onChange={(e) => setClassForm({ ...classForm, category: e.target.value })}
                  >
                    <option value="Class">Class</option>
                    <option value="Event">Event</option>
                    <option value="Workshop">Workshop</option>
                  </select>
                </label>
                <label className="field">
                  <span className="field-label">Trainer</span>
                  <input
                    className="input"
                    required
                    value={classForm.trainer}
                    onChange={(e) => setClassForm({ ...classForm, trainer: e.target.value })}
                  />
                </label>
                <label className="field">
                  <span className="field-label">Day</span>
                  <input
                    className="input"
                    value={classForm.dayOfWeek}
                    onChange={(e) => setClassForm({ ...classForm, dayOfWeek: e.target.value })}
                  />
                </label>
                <label className="field">
                  <span className="field-label">Start Time</span>
                  <input
                    className="input"
                    type="time"
                    value={classForm.startTime}
                    onChange={(e) => setClassForm({ ...classForm, startTime: e.target.value })}
                  />
                </label>
                <label className="field">
                  <span className="field-label">End Time</span>
                  <input
                    className="input"
                    type="time"
                    value={classForm.endTime}
                    onChange={(e) => setClassForm({ ...classForm, endTime: e.target.value })}
                  />
                </label>
                <label className="field">
                  <span className="field-label">Location</span>
                  <input
                    className="input"
                    value={classForm.location}
                    onChange={(e) => setClassForm({ ...classForm, location: e.target.value })}
                  />
                </label>
                <label className="field">
                  <span className="field-label">Capacity</span>
                  <input
                    className="input"
                    type="number"
                    value={classForm.capacity}
                    onChange={(e) =>
                      setClassForm({ ...classForm, capacity: Number(e.target.value) })
                    }
                  />
                </label>
                <label className="field" style={{ gridColumn: '1 / -1' }}>
                  <span className="field-label">Description</span>
                  <input
                    className="input"
                    value={classForm.description}
                    onChange={(e) => setClassForm({ ...classForm, description: e.target.value })}
                  />
                </label>
                <div>
                  <button type="submit" className="btn btn-primary btn-sm">
                    Publish
                  </button>
                </div>
              </form>
            )}

            <div className="panel table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Title</th>
                    <th>Type</th>
                    <th>Coach</th>
                    <th>Timing</th>
                    <th>Enrolled</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {classes.map((c) => (
                    <tr key={c.id}>
                      <td>
                        <div style={{ fontWeight: 600 }}>{c.title}</div>
                        <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>{c.location}</div>
                      </td>
                      <td>
                        <span className="badge badge-neutral">{c.category}</span>
                      </td>
                      <td>{c.trainer}</td>
                      <td className="mono tabular">
                        {c.dayOfWeek} {c.startTime}–{c.endTime}
                      </td>
                      <td>
                        <div className="mono tabular" style={{ marginBottom: 6 }}>
                          {c.enrolledCount}/{c.capacity}
                        </div>
                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4 }}>
                          {(c.enrolledMembers || []).map((em: any) => {
                            const waKey = `cls:${c.id}:${em.id}`;
                            const isSent = sentWhatsAppKeys.includes(waKey);
                            return (
                              <a
                                key={em.id}
                                href={buildWhatsAppUrl(
                                  em.phone,
                                  `Hi ${em.name}, reminder from Forge & Iron: your booked session "${c.title}" (${c.category}) is on ${c.dayOfWeek}${c.date ? ` (${c.date})` : ''} at ${c.startTime}–${c.endTime} with Coach ${c.trainer} at ${c.location}.`
                                )}
                                target="_blank"
                                rel="noopener noreferrer"
                                onClick={() => markWhatsAppSent(waKey)}
                                className="btn btn-secondary btn-sm"
                                style={{
                                  minHeight: 26,
                                  padding: '0 8px',
                                  fontSize: '0.75rem',
                                  backgroundColor: isSent ? 'var(--status-ok)' : undefined,
                                  color: isSent ? '#ffffff' : undefined,
                                  borderColor: isSent ? 'var(--status-ok)' : undefined,
                                }}
                                title={
                                  isSent
                                    ? `WhatsApp reminder sent to ${em.name}`
                                    : `Send WhatsApp session reminder to ${em.name}`
                                }
                              >
                                <MessageCircle size={12} />
                                {isSent ? `✓ ${em.name.split(' ')[0]}` : em.name.split(' ')[0]}
                              </a>
                            );
                          })}
                        </div>
                      </td>
                      <td>
                        <button
                          type="button"
                          onClick={() => handleDeleteClass(c.id, c.title)}
                          className="btn btn-danger btn-sm"
                        >
                          <Trash2 size={14} />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* FEES & REMINDERS */}
        {tab === 'fees' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
            {payments.some((p) => p.status === 'awaiting_approval' || p.status === 'pending') && (
              <div className="panel" style={{ padding: 20, borderColor: 'var(--accent)', display: 'flex', flexDirection: 'column', gap: 12 }}>
                <h2 style={{ fontSize: '1.1rem', fontWeight: 700 }}>
                  Pending Payment &amp; Membership Approvals (Plan starts on approval date)
                </h2>
                <div className="table-wrap">
                  <table className="data-table">
                    <thead>
                      <tr>
                        <th>Bill #</th>
                        <th>Member</th>
                        <th>Plan</th>
                        <th>Amount</th>
                        <th>Method</th>
                        <th>Note / Ref</th>
                        <th>Action</th>
                      </tr>
                    </thead>
                    <tbody>
                      {payments
                        .filter((p) => p.status === 'awaiting_approval' || p.status === 'pending')
                        .map((p) => (
                          <tr key={p.id}>
                            <td className="mono tabular">{p.billNumber || p.id}</td>
                            <td style={{ fontWeight: 600 }}>{p.memberName}</td>
                            <td>{p.plan}</td>
                            <td className="mono tabular">₹{Number(p.amount).toLocaleString('en-IN')}</td>
                            <td>
                              <span className={`badge ${p.status === 'awaiting_approval' ? 'badge-accent' : 'badge-warn'}`}>
                                {p.method}
                              </span>
                            </td>
                            <td style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>{p.note}</td>
                            <td>
                              <button
                                type="button"
                                onClick={() => handleApprovePayment(p.id)}
                                className="btn btn-primary btn-sm"
                              >
                                Approve &amp; Start Plan Today
                              </button>
                            </td>
                          </tr>
                        ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
              <h2 style={{ fontSize: '1.2rem', fontWeight: 600 }}>Member Fee Due Tracker</h2>
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                <button
                  type="button"
                  onClick={() =>
                    downloadCsv(
                      `forge-iron-gst-invoices-${new Date().toISOString().slice(0, 10)}.csv`,
                      ['Bill #', 'Date', 'Member', 'Plan', 'Taxable Value (INR)', 'CGST 9%', 'SGST 9%', 'Total (INR)', 'Method', 'Status'],
                      payments.map((p) => {
                        const total = Number(p.amount || 0);
                        const taxable = Math.round(total / 1.18);
                        const halfTax = Math.round((total - taxable) / 2);
                        return [
                          p.billNumber || p.id,
                          p.paidDate,
                          p.memberName || p.userId,
                          p.plan,
                          taxable,
                          halfTax,
                          total - taxable - halfTax,
                          total,
                          p.method,
                          p.status || 'paid',
                        ];
                      })
                    )
                  }
                  className="btn btn-secondary btn-sm"
                >
                  <Download size={14} />
                  Export GST CSV (Tally)
                </button>
                <button
                  type="button"
                  onClick={() => handleSendReminders()}
                  className="btn btn-primary btn-sm"
                >
                  <Send size={14} />
                  Send Reminders to All Due / Overdue
                </button>
              </div>
            </div>

            <div className="panel table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Member</th>
                    <th>Plan</th>
                    <th>Fee</th>
                    <th>Due Date</th>
                    <th>Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {members
                    .slice()
                    .sort((a, b) => a.feeInfo.daysUntilDue - b.feeInfo.daysUntilDue)
                    .map((m) => (
                      <tr key={m.id}>
                        <td style={{ fontWeight: 600 }}>{m.name}</td>
                        <td>{m.membershipPlan}</td>
                        <td className="mono tabular">₹{Number(m.feeAmount).toLocaleString('en-IN')}</td>
                        <td className="mono tabular">{m.feeDueDate}</td>
                        <td>
                          <span
                            className={`badge ${
                              m.feeInfo.status === 'paid'
                                ? 'badge-ok'
                                : m.feeInfo.status === 'due_soon'
                                ? 'badge-warn'
                                : 'badge-danger'
                            }`}
                          >
                            {m.feeInfo.status === 'overdue'
                              ? `Overdue ${Math.abs(m.feeInfo.daysUntilDue)}d`
                              : m.feeInfo.status === 'due_soon'
                              ? `Due in ${m.feeInfo.daysUntilDue}d`
                              : 'Paid'}
                          </span>
                        </td>
                        <td>
                          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                            <button
                              type="button"
                              onClick={() => handleRecordPayment(m)}
                              className="btn btn-secondary btn-sm"
                            >
                              Record Payment
                            </button>
                            <button
                              type="button"
                              onClick={() => handleSendReminders(m.id)}
                              className="btn btn-ghost btn-sm"
                            >
                              <Send size={14} />
                              Remind
                            </button>
                            {(() => {
                              const waFeeKey = `fee:${m.id}`;
                              const isFeeSent = sentWhatsAppKeys.includes(waFeeKey);
                              return (
                                <a
                                  href={buildWhatsAppUrl(
                                    m.phone,
                                    m.feeInfo.status === 'overdue'
                                      ? `Hi ${m.name}, this is Forge & Iron Athletic Club. Your ${m.membershipPlan} fee of ₹${Number(m.feeAmount).toLocaleString('en-IN')} was due on ${m.feeDueDate} (overdue by ${Math.abs(m.feeInfo.daysUntilDue)} days). Please renew via UPI or at the front desk to continue uninterrupted access.`
                                      : `Hi ${m.name}, friendly reminder from Forge & Iron Athletic Club: your ${m.membershipPlan} fee of ₹${Number(m.feeAmount).toLocaleString('en-IN')} is due on ${m.feeDueDate}. Please renew on time to keep your streak going!`
                                  )}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  onClick={() => {
                                    markWhatsAppSent(waFeeKey);
                                    handleSendReminders(m.id);
                                  }}
                                  className="btn btn-secondary btn-sm"
                                  style={{
                                    backgroundColor: isFeeSent ? 'var(--status-ok)' : undefined,
                                    color: isFeeSent ? '#ffffff' : undefined,
                                    borderColor: isFeeSent ? 'var(--status-ok)' : undefined,
                                  }}
                                >
                                  <MessageCircle size={14} />
                                  {isFeeSent ? '✓ Sent' : 'WhatsApp'}
                                </a>
                              );
                            })()}
                          </div>
                        </td>
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>

            <div className="panel table-wrap">
              <div style={{ padding: '14px 18px', borderBottom: '1px solid var(--border-subtle)' }}>
                <h3 style={{ fontSize: '1.05rem', fontWeight: 600 }}>Recent Payment Ledger</h3>
              </div>
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Paid Date</th>
                    <th>Member</th>
                    <th>Plan</th>
                    <th>Amount</th>
                    <th>Next Due Date</th>
                    <th>Recorded By</th>
                    <th>Invoice</th>
                  </tr>
                </thead>
                <tbody>
                  {payments.map((p) => (
                    <tr key={p.id}>
                      <td className="mono tabular">{p.paidDate}</td>
                      <td style={{ fontWeight: 600 }}>{p.memberName}</td>
                      <td>{p.plan}</td>
                      <td className="mono tabular">₹{Number(p.amount).toLocaleString('en-IN')}</td>
                      <td className="mono tabular">{p.nextDueDate}</td>
                      <td style={{ color: 'var(--text-secondary)' }}>{p.recordedBy}</td>
                      <td>
                        <button
                          type="button"
                          onClick={() => setInvoiceBill(p)}
                          className="btn btn-secondary btn-sm"
                        >
                          <Printer size={13} />
                          GST Bill
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* IN-APP QUERIES FROM MEMBERS, TRAINERS & WORKERS */}
        {tab === 'queries' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <div>
              <h2 style={{ fontSize: '1.25rem', fontWeight: 700 }}>In-App Member &amp; Staff Queries</h2>
              <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
                Reply directly in-app to questions from members, trainers, and workers without sharing personal numbers.
              </p>
            </div>

            {queries.length === 0 ? (
              <div className="panel" style={{ padding: 24, color: 'var(--text-secondary)' }}>
                No in-app queries submitted yet.
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                {queries.map((q) => (
                  <div key={q.id} className="panel" style={{ padding: 18, display: 'flex', flexDirection: 'column', gap: 12 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                        <strong>{q.userName}</strong>
                        <span className={`badge ${q.userRole === 'trainer' ? 'badge-accent' : q.userRole === 'worker' ? 'badge-ok' : 'badge-neutral'}`}>
                          {q.userRole}
                        </span>
                        <span className="badge badge-neutral">{q.category}</span>
                      </div>
                      <span
                        className={`badge ${
                          q.status === 'resolved'
                            ? 'badge-ok'
                            : q.status === 'in_progress'
                            ? 'badge-accent'
                            : 'badge-warn'
                        }`}
                      >
                        {q.status.replace('_', ' ')}
                      </span>
                    </div>

                    <div style={{ fontWeight: 700, fontSize: '1.02rem' }}>{q.subject}</div>

                    <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                      {(q.messages || []).map((m: any) => (
                        <div
                          key={m.id}
                          style={{
                            padding: '8px 12px',
                            borderRadius: 'var(--radius-sm)',
                            backgroundColor: m.senderRole === 'admin' ? 'var(--accent-soft)' : 'var(--bg-surface)',
                            border: '1px solid var(--border-subtle)',
                          }}
                        >
                          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.75rem', color: 'var(--text-secondary)', marginBottom: 2 }}>
                            <strong>{m.senderRole === 'admin' ? `Admin (${m.senderName})` : m.senderName}</strong>
                            <span className="mono tabular">{formatClockTime(m.createdAt)}</span>
                          </div>
                          <div style={{ fontSize: '0.88rem' }}>{m.text}</div>
                        </div>
                      ))}
                    </div>

                    <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                      <input
                        className="input"
                        style={{ flex: '1 1 220px' }}
                        value={queryReplies[q.id] || ''}
                        onChange={(e) => setQueryReplies((prev) => ({ ...prev, [q.id]: e.target.value }))}
                        placeholder="Write in-app reply..."
                      />
                      <button
                        type="button"
                        className="btn btn-primary btn-sm"
                        onClick={async () => {
                          const text = (queryReplies[q.id] || '').trim();
                          if (!text) return;
                          try {
                            await apiFetch(`/admin/queries/${q.id}/reply`, {
                              method: 'POST',
                              body: JSON.stringify({ text }),
                            });
                            setQueryReplies((prev) => ({ ...prev, [q.id]: '' }));
                            notify('ok', `Reply sent to ${q.userName}.`);
                            await loadAll();
                          } catch (err: any) {
                            notify('err', err.message);
                          }
                        }}
                      >
                        <Send size={14} />
                        Reply
                      </button>
                      {q.status !== 'resolved' && (
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm"
                          onClick={async () => {
                            await apiFetch(`/admin/queries/${q.id}`, {
                              method: 'PATCH',
                              body: JSON.stringify({ status: 'resolved' }),
                            });
                            await loadAll();
                          }}
                        >
                          Resolve
                        </button>
                      )}
                      <button
                        type="button"
                        className="btn btn-danger btn-sm"
                        onClick={async () => {
                          await apiFetch(`/admin/queries/${q.id}`, { method: 'DELETE' });
                          await loadAll();
                        }}
                        aria-label="Delete query"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* ANONYMOUS COMPLAINTS & PRIVATE MEMBER REVIEWS */}
        {tab === 'complaints' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
                <div>
                  <h2 style={{ fontSize: '1.2rem', fontWeight: 700 }}>Private Member Reviews (Admin Only)</h2>
                  <p style={{ fontSize: '0.84rem', color: 'var(--text-secondary)' }}>
                    Submitted via &ldquo;Give Us a Review&rdquo; by active members. Never displayed publicly.
                  </p>
                </div>
                <span className="badge badge-accent mono tabular">
                  {memberReviews.length} {memberReviews.length === 1 ? 'Review' : 'Reviews'}
                </span>
              </div>

              {memberReviews.length === 0 ? (
                <div className="panel" style={{ padding: 20, color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
                  No private member reviews submitted yet.
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                  {memberReviews.map((r) => (
                    <div key={r.id} className="panel" style={{ padding: 16, display: 'flex', flexDirection: 'column', gap: 8 }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                          <strong style={{ fontSize: '0.94rem' }}>{r.authorName}</strong>
                          <span className="badge badge-neutral" style={{ fontSize: '0.72rem' }}>{r.planName}</span>
                          <span className="badge badge-accent mono" style={{ fontSize: '0.72rem' }}>{r.rating}/5 ★</span>
                        </div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                          <span className="mono" style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                            {String(r.createdAt || '').slice(0, 10)}
                          </span>
                          <button
                            type="button"
                            className="btn btn-secondary btn-sm"
                            aria-label="Delete member review"
                            onClick={async () => {
                              setMemberReviews((prev) => prev.filter((item) => item.id !== r.id));
                              try {
                                await apiFetch(`/admin/member-reviews/${r.id}`, { method: 'DELETE' });
                              } catch {
                                loadAll();
                              }
                            }}
                            style={{ padding: '0 8px' }}
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </div>
                      <p style={{ fontSize: '0.9rem', color: 'var(--text-primary)', lineHeight: 1.5 }}>{r.comment}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
                <div>
                  <h2 style={{ fontSize: '1.2rem', fontWeight: 700 }}>Anonymous Complaint &amp; Feedback Box</h2>
                  <p style={{ fontSize: '0.84rem', color: 'var(--text-secondary)' }}>
                    Member identities are never recorded on these submissions.
                  </p>
                </div>
              <span className="badge badge-neutral mono tabular">
                {complaints.filter((c) => c.status !== 'resolved').length} Open / In Review
              </span>
            </div>

            {complaints.length === 0 ? (
              <div className="panel" style={{ padding: 24, color: 'var(--text-secondary)' }}>
                No anonymous complaints submitted yet.
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                {complaints.map((c) => (
                  <div key={c.id} className="panel" style={{ padding: 18, display: 'flex', flexDirection: 'column', gap: 10 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <span className="badge badge-neutral">{c.category}</span>
                        <span
                          className={`badge ${
                            c.status === 'resolved'
                              ? 'badge-ok'
                              : c.status === 'in_review'
                              ? 'badge-warn'
                              : 'badge-danger'
                          }`}
                        >
                          {c.status}
                        </span>
                      </div>
                      <span className="mono tabular" style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                        {new Date(c.createdAt).toLocaleDateString('en-IN')}
                      </span>
                    </div>

                    <h3 style={{ fontSize: '1.05rem', fontWeight: 600 }}>{c.subject}</h3>
                    <p style={{ fontSize: '0.9rem', color: 'var(--text-secondary)' }}>{c.message}</p>

                    <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', paddingTop: 6, borderTop: '1px solid var(--border-subtle)' }}>
                      {c.status !== 'in_review' && (
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm"
                          onClick={async () => {
                            await apiFetch(`/admin/complaints/${c.id}`, {
                              method: 'PATCH',
                              body: JSON.stringify({ status: 'in_review' }),
                            });
                            await loadAll();
                          }}
                        >
                          Mark In Review
                        </button>
                      )}
                      {c.status !== 'resolved' && (
                        <button
                          type="button"
                          className="btn btn-primary btn-sm"
                          onClick={async () => {
                            await apiFetch(`/admin/complaints/${c.id}`, {
                              method: 'PATCH',
                              body: JSON.stringify({ status: 'resolved' }),
                            });
                            await loadAll();
                          }}
                        >
                          Mark Resolved
                        </button>
                      )}
                      <button
                        type="button"
                        className="btn btn-danger btn-sm"
                        onClick={async () => {
                          await apiFetch(`/admin/complaints/${c.id}`, { method: 'DELETE' });
                          await loadAll();
                        }}
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
            </div>
          </div>
        )}

        {/* STAFF (TRAINERS & WORKERS) LOGINS */}
        {tab === 'staff' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
              <div>
                <h2 style={{ fontSize: '1.25rem', fontWeight: 700 }}>Trainer &amp; Worker Login Accounts</h2>
                <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
                  Staff sign in at /login and scan the same front-desk QR to log Entry Attendance and Exit times.
                </p>
              </div>
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                <button
                  type="button"
                  onClick={() =>
                    downloadCsv(
                      `forge-iron-staff-shifts-${new Date().toISOString().slice(0, 10)}.csv`,
                      ['Name', 'Role', 'Designation', 'Shift Timing', 'Trainer Score', 'Streak (Days)', 'Today Entry', 'Today Exit'],
                      staff.map((s) => [
                        s.name,
                        s.role,
                        s.designation,
                        s.shiftTiming,
                        s.trainerScore?.total ?? '',
                        s.streaks?.currentStreak ?? 0,
                        s.todayRecord ? formatClockTime(s.todayRecord.checkInTime) : 'Not Checked In',
                        s.todayRecord?.checkOutTime ? formatClockTime(s.todayRecord.checkOutTime) : '—',
                      ])
                    )
                  }
                  className="btn btn-secondary btn-sm"
                >
                  <Download size={14} />
                  Export Staff CSV
                </button>
                <button
                  type="button"
                  onClick={() => setShowAddStaff(!showAddStaff)}
                  className="btn btn-primary btn-sm"
                >
                  <Plus size={15} />
                  Add Trainer / Worker
                </button>
              </div>
            </div>

            {showAddStaff && (
              <form
                onSubmit={handleAddStaff}
                className="panel"
                style={{
                  padding: 20,
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 200px), 1fr))',
                  gap: 12,
                  alignItems: 'end',
                }}
              >
                <label className="field">
                  <span className="field-label">Full Name</span>
                  <input
                    className="input"
                    required
                    value={newStaff.name}
                    onChange={(e) => setNewStaff({ ...newStaff, name: e.target.value })}
                    placeholder="e.g. Rajesh Verma"
                  />
                </label>
                <label className="field">
                  <span className="field-label">Role</span>
                  <select
                    className="select"
                    value={newStaff.role}
                    onChange={(e) => setNewStaff({ ...newStaff, role: e.target.value as 'trainer' | 'worker' })}
                  >
                    <option value="trainer">Trainer / Coach</option>
                    <option value="worker">Worker / Operations Staff</option>
                  </select>
                </label>
                <label className="field">
                  <span className="field-label">Designation</span>
                  <input
                    className="input"
                    required
                    value={newStaff.designation}
                    onChange={(e) => setNewStaff({ ...newStaff, designation: e.target.value })}
                    placeholder="e.g. Strength Coach / Front Desk"
                  />
                </label>
                <label className="field">
                  <span className="field-label">Shift Timing</span>
                  <input
                    className="input"
                    value={newStaff.shiftTiming}
                    onChange={(e) => setNewStaff({ ...newStaff, shiftTiming: e.target.value })}
                    placeholder="06:00 AM – 02:00 PM"
                  />
                </label>
                <label className="field">
                  <span className="field-label">Email</span>
                  <input
                    className="input"
                    type="email"
                    required
                    value={newStaff.email}
                    onChange={(e) => setNewStaff({ ...newStaff, email: e.target.value })}
                    placeholder="staff@forgeiron.gym"
                  />
                </label>
                <label className="field">
                  <span className="field-label">Phone</span>
                  <input
                    className="input"
                    value={newStaff.phone}
                    onChange={(e) => setNewStaff({ ...newStaff, phone: e.target.value })}
                    placeholder="+91 98..."
                  />
                </label>
                <label className="field">
                  <span className="field-label">Password (min 6 chars)</span>
                  <input
                    className="input"
                    value={newStaff.password}
                    onChange={(e) => setNewStaff({ ...newStaff, password: e.target.value })}
                    placeholder="Leave blank for default"
                  />
                </label>
                <button type="submit" className="btn btn-primary btn-sm">
                  Create Staff Account
                </button>
              </form>
            )}

            {editingStaff && (
              <form
                onSubmit={handleSaveStaffEdit}
                className="panel"
                style={{ padding: 20, display: 'flex', flexDirection: 'column', gap: 12, borderColor: 'var(--accent)' }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <h3 style={{ fontSize: '1.05rem', fontWeight: 600 }}>
                    Edit Staff Details: {editingStaff.name}
                  </h3>
                  <button type="button" onClick={() => setEditingStaff(null)} className="btn btn-ghost btn-sm">
                    <X size={15} />
                  </button>
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 190px), 1fr))', gap: 12 }}>
                  <label className="field">
                    <span className="field-label">Full Name</span>
                    <input
                      className="input"
                      required
                      value={editingStaff.name}
                      onChange={(e) => setEditingStaff({ ...editingStaff, name: e.target.value })}
                    />
                  </label>
                  <label className="field">
                    <span className="field-label">Role</span>
                    <select
                      className="select"
                      value={editingStaff.role}
                      onChange={(e) => setEditingStaff({ ...editingStaff, role: e.target.value })}
                    >
                      <option value="trainer">Trainer / Coach</option>
                      <option value="worker">Worker / Operations</option>
                    </select>
                  </label>
                  <label className="field">
                    <span className="field-label">Designation</span>
                    <input
                      className="input"
                      value={editingStaff.designation || ''}
                      onChange={(e) => setEditingStaff({ ...editingStaff, designation: e.target.value })}
                    />
                  </label>
                  <label className="field">
                    <span className="field-label">Department</span>
                    <input
                      className="input"
                      value={editingStaff.department || ''}
                      onChange={(e) => setEditingStaff({ ...editingStaff, department: e.target.value })}
                    />
                  </label>
                  <label className="field">
                    <span className="field-label">Shift Timing</span>
                    <input
                      className="input"
                      value={editingStaff.shiftTiming || ''}
                      onChange={(e) => setEditingStaff({ ...editingStaff, shiftTiming: e.target.value })}
                    />
                  </label>
                  <label className="field">
                    <span className="field-label">Phone</span>
                    <input
                      className="input"
                      value={editingStaff.phone || ''}
                      onChange={(e) => setEditingStaff({ ...editingStaff, phone: e.target.value })}
                    />
                  </label>
                  <label className="field">
                    <span className="field-label">Status</span>
                    <select
                      className="select"
                      value={editingStaff.status}
                      onChange={(e) => setEditingStaff({ ...editingStaff, status: e.target.value })}
                    >
                      <option value="active">Active</option>
                      <option value="inactive">Inactive</option>
                    </select>
                  </label>
                </div>
                <div style={{ display: 'flex', gap: 10 }}>
                  <button type="submit" className="btn btn-primary btn-sm">
                    Save Staff Changes
                  </button>
                  <button type="button" onClick={() => setEditingStaff(null)} className="btn btn-ghost btn-sm">
                    Cancel
                  </button>
                </div>
              </form>
            )}

            <div className="panel table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Name &amp; Contact</th>
                    <th>Role, Designation &amp; Dept</th>
                    <th>Timings &amp; Score</th>
                    <th>Timing Alerts</th>
                    <th>Today Entry / Exit</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {staff.map((s) => {
                    const waKey = `staff_alert:${s.id}`;
                    const isWaSent = sentWhatsAppKeys.includes(waKey);
                    const score = s.trainerScore;
                    const alerts = s.timingAlerts || [];
                    return (
                    <tr key={s.id}>
                      <td>
                        <div style={{ fontWeight: 600 }}>{s.name}</div>
                        <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>{s.email}</div>
                        <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>{s.phone || '—'}</div>
                      </td>
                      <td>
                        <span className={`badge ${s.role === 'trainer' ? 'badge-accent' : 'badge-ok'}`}>
                          {s.role}
                        </span>{' '}
                        <span className="badge badge-neutral">{s.department || 'Gym'}</span>
                        <div style={{ fontSize: '0.82rem', marginTop: 4, fontWeight: 500 }}>{s.designation}</div>
                      </td>
                      <td>
                        <div className="mono tabular" style={{ fontSize: '0.82rem' }}>{s.shiftTiming || '—'}</div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginTop: 4, flexWrap: 'wrap' }}>
                          <span
                            className={`badge mono tabular ${
                              (score?.total ?? 0) >= 90
                                ? 'badge-ok'
                                : (score?.total ?? 0) >= 75
                                ? 'badge-accent'
                                : 'badge-warn'
                            }`}
                          >
                            Score {score?.total ?? 0}/100 ({score?.tier || 'Active'})
                          </span>
                          <span className="mono tabular" style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>
                            {s.streaks?.currentStreak ?? 0}d streak
                          </span>
                          {s.memberRating?.averageRating && (
                            <span className="badge badge-neutral mono tabular" title="Anonymous active-member score">
                              ★ {s.memberRating.averageRating}/5 ({s.memberRating.ratingCount})
                            </span>
                          )}
                          {s.role === 'trainer' && (
                            <span className="badge badge-neutral mono tabular">
                              <Award size={11} />
                              {s.awardedBadgesCount ?? 0} badges given
                            </span>
                          )}
                        </div>
                      </td>
                      <td>
                        {alerts.length === 0 ? (
                          <span className="badge badge-ok">On Schedule</span>
                        ) : (
                          <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                            {alerts.slice(0, 2).map((al: any) => (
                              <span
                                key={al.id}
                                className={`badge ${
                                  al.severity === 'danger'
                                    ? 'badge-danger'
                                    : al.severity === 'warn'
                                    ? 'badge-warn'
                                    : 'badge-accent'
                                }`}
                                title={al.message}
                              >
                                <AlertTriangle size={11} />
                                {al.title}
                              </span>
                            ))}
                          </div>
                        )}
                      </td>
                      <td>
                        {s.todayRecord ? (
                          <div className="mono tabular" style={{ fontSize: '0.8rem' }}>
                            <div>In: {formatClockTime(s.todayRecord.checkInTime)}</div>
                            <div>
                              Out:{' '}
                              {s.todayRecord.checkOutTime
                                ? `${formatClockTime(s.todayRecord.checkOutTime)} (${formatDuration(s.todayRecord.durationMinutes)})`
                                : 'On Floor'}
                            </div>
                          </div>
                        ) : (
                          <span className="badge badge-neutral">Not Checked In</span>
                        )}
                      </td>
                      <td>
                        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                          <button
                            type="button"
                            onClick={() => handleSendStaffTimingAlert(s)}
                            className="btn btn-secondary btn-sm"
                            title="Send in-app Timing Alert to Staff Portal"
                          >
                            <Bell size={14} />
                            Alert
                          </button>
                          <a
                            href={buildWhatsAppUrl(
                              s.phone,
                              `Hi ${s.name}, reminder from Forge & Iron Admin regarding your ${s.shiftTiming || 'daily'} shift (${s.designation || s.role}). Please ensure QR attendance & exit scan.`
                            )}
                            target="_blank"
                            rel="noopener noreferrer"
                            onClick={() => markWhatsAppSent(waKey)}
                            className="btn btn-secondary btn-sm"
                            style={{
                              backgroundColor: isWaSent ? 'var(--status-ok)' : undefined,
                              color: isWaSent ? '#ffffff' : undefined,
                              borderColor: isWaSent ? 'var(--status-ok)' : undefined,
                            }}
                            title={isWaSent ? 'WhatsApp timing alert sent' : 'Send WhatsApp timing alert'}
                          >
                            <MessageCircle size={14} />
                          </a>
                          <button
                            type="button"
                            onClick={async () => {
                              try {
                                const rec = await apiFetch(`/admin/members/${s.id}/record`);
                                setViewingRecord(rec);
                              } catch (err: any) {
                                notify('err', err.message);
                              }
                            }}
                            className="btn btn-secondary btn-sm"
                            title="View Full Staff Details, Score & Entry/Exit Log"
                          >
                            <Eye size={14} />
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditingStaff({ ...s })}
                            className="btn btn-secondary btn-sm"
                            aria-label={`Edit ${s.name}`}
                          >
                            <Edit3 size={14} />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteStaff(s.id, s.name)}
                            className="btn btn-danger btn-sm"
                            aria-label={`Remove ${s.name}`}
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* SETTINGS */}
        {tab === 'settings' && settingsForm && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
          <form
            onSubmit={handleSaveSettings}
            className="panel"
            style={{ padding: 24, display: 'flex', flexDirection: 'column', gap: 16, maxWidth: 680 }}
          >
            <h2 style={{ fontSize: '1.25rem', fontWeight: 600 }}>Gym &amp; Announcement Settings</h2>
            <label className="field">
              <span className="field-label">Gym Name</span>
              <input
                className="input"
                value={settingsForm.gymName}
                onChange={(e) => setSettingsForm({ ...settingsForm, gymName: e.target.value })}
              />
            </label>
            <label className="field">
              <span className="field-label">Operating Hours</span>
              <input
                className="input"
                value={settingsForm.openHours}
                onChange={(e) => setSettingsForm({ ...settingsForm, openHours: e.target.value })}
              />
            </label>
            <label className="field">
              <span className="field-label">Address</span>
              <input
                className="input"
                value={settingsForm.address}
                onChange={(e) => setSettingsForm({ ...settingsForm, address: e.target.value })}
              />
            </label>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 12 }}>
              <label className="field">
                <span className="field-label">Contact Phone Number</span>
                <input
                  className="input"
                  value={settingsForm.contactPhone || ''}
                  onChange={(e) => setSettingsForm({ ...settingsForm, contactPhone: e.target.value })}
                  placeholder="+91 80 4120 8800"
                />
              </label>
              <label className="field">
                <span className="field-label">Contact Email</span>
                <input
                  className="input"
                  type="email"
                  value={settingsForm.contactEmail || ''}
                  onChange={(e) => setSettingsForm({ ...settingsForm, contactEmail: e.target.value })}
                  placeholder="desk@forgeiron.gym"
                />
              </label>
              <label className="field">
                <span className="field-label">WhatsApp Desk Number</span>
                <input
                  className="input"
                  value={settingsForm.whatsappNumber || ''}
                  onChange={(e) => setSettingsForm({ ...settingsForm, whatsappNumber: e.target.value })}
                  placeholder="+91 98204 11200"
                />
              </label>
            </div>
            <label className="field">
              <span className="field-label">Google Maps Location Link</span>
              <input
                className="input"
                type="url"
                value={settingsForm.googleMapsUrl || ''}
                onChange={(e) => setSettingsForm({ ...settingsForm, googleMapsUrl: e.target.value })}
                placeholder="https://maps.google.com/?q=..."
              />
            </label>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 12 }}>
              <label className="field">
                <span className="field-label">Instagram URL / Handle</span>
                <input
                  className="input"
                  value={settingsForm.instagramUrl || ''}
                  onChange={(e) => setSettingsForm({ ...settingsForm, instagramUrl: e.target.value })}
                  placeholder="https://instagram.com/forgeandirongym"
                />
              </label>
              <label className="field">
                <span className="field-label">YouTube URL</span>
                <input
                  className="input"
                  value={settingsForm.youtubeUrl || ''}
                  onChange={(e) => setSettingsForm({ ...settingsForm, youtubeUrl: e.target.value })}
                  placeholder="https://youtube.com/@forgeandirongym"
                />
              </label>
              <label className="field">
                <span className="field-label">Facebook URL</span>
                <input
                  className="input"
                  value={settingsForm.facebookUrl || ''}
                  onChange={(e) => setSettingsForm({ ...settingsForm, facebookUrl: e.target.value })}
                  placeholder="https://facebook.com/..."
                />
              </label>
              <label className="field">
                <span className="field-label">X (Twitter) URL</span>
                <input
                  className="input"
                  value={settingsForm.xUrl || ''}
                  onChange={(e) => setSettingsForm({ ...settingsForm, xUrl: e.target.value })}
                  placeholder="https://x.com/..."
                />
              </label>
            </div>
            <label className="field">
              <span className="field-label">Live Public Announcement Banner</span>
              <textarea
                className="textarea"
                value={settingsForm.announcement}
                onChange={(e) => setSettingsForm({ ...settingsForm, announcement: e.target.value })}
              />
            </label>
            <label className="field">
              <span className="field-label">Inactive Member Data Retention (Days before auto-delete)</span>
              <input
                className="input"
                type="number"
                min={1}
                max={365}
                value={settingsForm.inactiveRetentionDays ?? 50}
                onChange={(e) =>
                  setSettingsForm({
                    ...settingsForm,
                    inactiveRetentionDays: Number(e.target.value),
                  })
                }
              />
            </label>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 12 }}>
              <label className="field">
                <span className="field-label">Late Entry Threshold (Minutes after shift start)</span>
                <input
                  className="input"
                  type="number"
                  min={0}
                  max={180}
                  value={settingsForm.lateThresholdMinutes ?? 15}
                  onChange={(e) =>
                    setSettingsForm({
                      ...settingsForm,
                      lateThresholdMinutes: Number(e.target.value),
                    })
                  }
                />
              </label>
              <label className="field">
                <span className="field-label">Early Exit Threshold (Minutes before shift end)</span>
                <input
                  className="input"
                  type="number"
                  min={0}
                  max={180}
                  value={settingsForm.earlyExitThresholdMinutes ?? 15}
                  onChange={(e) =>
                    setSettingsForm({
                      ...settingsForm,
                      earlyExitThresholdMinutes: Number(e.target.value),
                    })
                  }
                />
              </label>
            </div>
            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
              <button type="submit" className="btn btn-primary">
                Save Club Settings
              </button>
              <button
                type="button"
                className="btn btn-secondary"
                onClick={async () => {
                  try {
                    const res = await apiFetch<{ purgedUsers: number; retentionDays: number }>(
                      '/admin/purge-inactive',
                      { method: 'POST' }
                    );
                    notify(
                      'ok',
                      `Cleanup complete (${res.purgedUsers} expired inactive member(s) purged past ${res.retentionDays} days).`
                    );
                    await loadAll();
                  } catch (err: any) {
                    notify('err', err.message);
                  }
                }}
              >
                Purge Expired Inactive Data Now
              </button>
            </div>
          </form>

          <GymCalendarManager
            overrides={settingsForm.calendarOverrides || {}}
            onUpdated={(nextOverrides) =>
              setSettingsForm({ ...settingsForm, calendarOverrides: nextOverrides })
            }
            onNotify={notify}
          />

          <GymGalleryManager
            images={settingsForm.galleryImages || []}
            onUpdated={(nextImages) =>
              setSettingsForm({ ...settingsForm, galleryImages: nextImages })
            }
            onNotify={notify}
          />

          <TrainerManager
            trainers={settingsForm.trainers || []}
            onUpdated={(nextTrainers) =>
              setSettingsForm({ ...settingsForm, trainers: nextTrainers })
            }
            onNotify={notify}
          />
          </div>
        )}
      </main>
      </div>

      {/* In-App Styled Delete Confirmation Modal */}
      {confirmDialog && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={confirmDialog.title}
          onClick={() => !confirmBusy && setConfirmDialog(null)}
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 110,
            backgroundColor: 'rgba(15, 17, 21, 0.72)',
            backdropFilter: 'blur(4px)',
            display: 'grid',
            placeItems: 'center',
            padding: 16,
          }}
        >
          <div
            className="panel"
            onClick={(e) => e.stopPropagation()}
            style={{
              width: '100%',
              maxWidth: 420,
              padding: 24,
              display: 'flex',
              flexDirection: 'column',
              gap: 14,
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <AlertTriangle size={18} color="var(--status-danger)" />
                <h3 style={{ fontSize: '1.12rem', fontWeight: 700 }}>{confirmDialog.title}</h3>
              </div>
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                disabled={confirmBusy}
                onClick={() => setConfirmDialog(null)}
                aria-label="Cancel confirmation"
              >
                <X size={16} />
              </button>
            </div>
            <p style={{ fontSize: '0.88rem', color: 'var(--text-secondary)', lineHeight: 1.5 }}>
              {confirmDialog.message}
            </p>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, paddingTop: 4 }}>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                disabled={confirmBusy}
                onClick={() => setConfirmDialog(null)}
              >
                Cancel
              </button>
              <button
                type="button"
                className="btn btn-danger btn-sm"
                disabled={confirmBusy}
                onClick={async () => {
                  setConfirmBusy(true);
                  try {
                    await confirmDialog.onConfirm();
                    setConfirmDialog(null);
                  } finally {
                    setConfirmBusy(false);
                  }
                }}
              >
                {confirmBusy ? 'Removing...' : confirmDialog.confirmLabel || 'Confirm Delete'}
              </button>
            </div>
          </div>
        </div>
      )}

      <QrPosterModal
        open={showQrPoster}
        qrDataUrl={qrDataUrl}
        checkInCode={settingsForm?.checkInCode || 'FORGE-IRON-CHECKIN'}
        settings={settingsForm}
        onClose={() => setShowQrPoster(false)}
      />

      <GstInvoiceModal
        bill={invoiceBill}
        settings={settingsForm}
        onClose={() => setInvoiceBill(null)}
      />

      {/* Member Full Details & Work Record Modal */}
      {viewingRecord && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Member Work Record"
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 100,
            backgroundColor: 'rgba(0, 0, 0, 0.72)',
            display: 'grid',
            placeItems: 'center',
            padding: 20,
          }}
        >
          <div
            className="panel"
            style={{
              width: '100%',
              maxWidth: 760,
              maxHeight: '88vh',
              overflowY: 'auto',
              padding: 26,
              display: 'flex',
              flexDirection: 'column',
              gap: 18,
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <h2 style={{ fontSize: '1.35rem', fontWeight: 700 }}>
                  {viewingRecord.member.name} — Full Profile &amp; Work Record
                </h2>
                <div style={{ fontSize: '0.84rem', color: 'var(--text-secondary)' }}>
                  {viewingRecord.member.email} · {viewingRecord.member.phone || 'No phone'} · Status: {viewingRecord.member.status}
                </div>
              </div>
              <button type="button" onClick={() => setViewingRecord(null)} className="btn btn-ghost btn-sm">
                <X size={16} />
              </button>
            </div>

            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))',
                gap: 10,
                padding: 14,
                borderRadius: 'var(--radius-md)',
                backgroundColor: 'var(--bg-surface)',
              }}
            >
              <div>
                <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>
                  {viewingRecord.member.role === 'member' ? 'Plan' : 'Role & Designation'}
                </div>
                <div style={{ fontWeight: 600 }}>
                  {viewingRecord.member.role === 'member'
                    ? viewingRecord.member.membershipPlan
                    : `${viewingRecord.member.role.toUpperCase()} · ${viewingRecord.member.designation || 'Staff'}`}
                </div>
              </div>
              <div>
                <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>Streak</div>
                <div className="mono tabular" style={{ fontWeight: 700, color: 'var(--accent)' }}>
                  {viewingRecord.streaks.currentStreak}d (Best {viewingRecord.streaks.longestStreak}d)
                </div>
              </div>
              {viewingRecord.member.role === 'member' ? (
                <>
                  <div>
                    <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>Body Metrics</div>
                    <div className="mono tabular" style={{ fontWeight: 600 }}>
                      {viewingRecord.member.age || 25}y · {viewingRecord.member.heightCm || 174}cm · {viewingRecord.member.weightKg || 72}kg (BMI {viewingRecord.member.bmi})
                    </div>
                  </div>
                  <div>
                    <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>30d Calories</div>
                    <div className="mono tabular" style={{ fontWeight: 700, color: 'var(--status-ok)' }}>
                      {viewingRecord.calorieSummary.monthlyCalories.toLocaleString('en-IN')} kcal
                    </div>
                  </div>
                  <div>
                    <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>Emergency Contact</div>
                    <div style={{ fontWeight: 600, fontSize: '0.84rem' }}>
                      {viewingRecord.member.emergencyContactName
                        ? `${viewingRecord.member.emergencyContactName} (${viewingRecord.member.emergencyContactPhone || '—'})`
                        : 'Not on file'}
                    </div>
                  </div>
                  <div>
                    <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>Medical &amp; Waiver</div>
                    <div style={{ fontSize: '0.82rem' }}>
                      {viewingRecord.member.medicalNotes || 'None'} ·{' '}
                      <span style={{ color: 'var(--status-ok)', fontWeight: 600 }}>
                        {viewingRecord.member.waiverAcceptedAt
                          ? `Waiver ${viewingRecord.member.waiverAcceptedAt.slice(0, 10)}`
                          : 'On file'}
                      </span>
                    </div>
                  </div>
                </>
              ) : (
                <>
                  <div>
                    <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>Shift &amp; Department</div>
                    <div style={{ fontWeight: 600 }}>
                      {viewingRecord.member.shiftTiming || '—'} · {viewingRecord.member.department || 'Gym'}
                    </div>
                  </div>
                  <div>
                    <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>30d Hours / Total Check-Ins</div>
                    <div className="mono tabular" style={{ fontWeight: 700, color: 'var(--status-ok)' }}>
                      {viewingRecord.attendanceSummary?.monthlyHours ?? 0}h · {viewingRecord.streaks.totalCheckIns} shifts
                    </div>
                  </div>
                  {viewingRecord.member.role === 'trainer' && (
                    <div>
                      <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>Badges Given</div>
                      <div className="mono tabular" style={{ fontWeight: 700, color: 'var(--accent)' }}>
                        {viewingRecord.awardedBadgesCount ?? (viewingRecord.awardedBadges?.length ?? 0)} awarded
                      </div>
                    </div>
                  )}
                </>
              )}
            </div>

            {viewingRecord.trainerMetrics && (
              <div className="panel" style={{ padding: 14, display: 'flex', flexDirection: 'column', gap: 10 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
                  <strong>Trainer / Staff Performance Score &amp; Timing Alerts</strong>
                  <span className="badge badge-ok mono tabular">
                    Score {viewingRecord.trainerMetrics.score.total}/100 ({viewingRecord.trainerMetrics.score.tier}) ·{' '}
                    {viewingRecord.trainerMetrics.score.punctualityPercent}% on-time
                  </span>
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(120px, 1fr))', gap: 8 }}>
                  <div style={{ fontSize: '0.8rem' }}>
                    <span style={{ color: 'var(--text-secondary)' }}>Punctuality:</span>{' '}
                    <strong className="mono">{viewingRecord.trainerMetrics.score.breakdown.punctuality}/35</strong>
                  </div>
                  <div style={{ fontSize: '0.8rem' }}>
                    <span style={{ color: 'var(--text-secondary)' }}>Consistency:</span>{' '}
                    <strong className="mono">{viewingRecord.trainerMetrics.score.breakdown.consistency}/30</strong>
                  </div>
                  <div style={{ fontSize: '0.8rem' }}>
                    <span style={{ color: 'var(--text-secondary)' }}>Exit Compliance:</span>{' '}
                    <strong className="mono">{viewingRecord.trainerMetrics.score.breakdown.exitCompliance}/20</strong>
                  </div>
                  <div style={{ fontSize: '0.8rem' }}>
                    <span style={{ color: 'var(--text-secondary)' }}>Class Delivery:</span>{' '}
                    <strong className="mono">{viewingRecord.trainerMetrics.score.breakdown.classDelivery}/15</strong>
                  </div>
                </div>
                {(viewingRecord.trainerMetrics.alerts || []).length > 0 && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                    {viewingRecord.trainerMetrics.alerts.map((al: any) => (
                      <div key={al.id} style={{ fontSize: '0.8rem', color: 'var(--status-warn)' }}>
                        • <strong>{al.title}:</strong> {al.message}
                      </div>
                    ))}
                  </div>
                )}
                {viewingRecord.trainerMetrics.memberRating && (
                  <div style={{ paddingTop: 8, borderTop: '1px solid var(--border-subtle)', display: 'flex', flexDirection: 'column', gap: 4 }}>
                    <div style={{ fontSize: '0.82rem', fontWeight: 600 }}>
                      Anonymous Active-Member Rating:{' '}
                      <span className="mono tabular" style={{ color: 'var(--accent)' }}>
                        {viewingRecord.trainerMetrics.memberRating.averageRating
                          ? `${viewingRecord.trainerMetrics.memberRating.averageRating}/5 ★ (${viewingRecord.trainerMetrics.memberRating.ratingCount} active)`
                          : 'No ratings yet'}
                      </span>
                    </div>
                    {(viewingRecord.trainerMetrics.memberRating.anonymousFeedback || []).map((fb: any) => (
                      <div key={fb.id} style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>
                        ★ {fb.rating}/5 — &ldquo;{fb.comment}&rdquo; (Anonymous)
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {viewingRecord.member.role === 'trainer' && (
              <div className="panel" style={{ padding: 14, display: 'flex', flexDirection: 'column', gap: 10 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
                  <strong>Badges Given by Trainer ({viewingRecord.awardedBadges?.length ?? 0})</strong>
                  <span className="badge badge-accent mono tabular">
                    {viewingRecord.awardedBadges?.length ?? 0} Total Awarded
                  </span>
                </div>
                {(viewingRecord.awardedBadges || []).length === 0 ? (
                  <div style={{ fontSize: '0.84rem', color: 'var(--text-secondary)' }}>
                    No badges awarded to members by this trainer yet.
                  </div>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                    {viewingRecord.awardedBadges.map((b: any) => (
                      <div
                        key={b.id}
                        style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                          flexWrap: 'wrap',
                          gap: 8,
                          padding: '8px 12px',
                          borderRadius: 'var(--radius-sm)',
                          backgroundColor: 'var(--bg-surface)',
                          border: '1px solid var(--border-subtle)',
                        }}
                      >
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                          <span className="badge badge-accent" style={{ fontSize: '0.74rem' }}>
                            <Award size={11} />
                            {b.label}
                          </span>
                          <span style={{ fontSize: '0.85rem' }}>
                            to <strong>{b.memberName}</strong>
                          </span>
                          {b.note && (
                            <span style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>
                              · {b.note}
                            </span>
                          )}
                        </div>
                        <span className="mono tabular" style={{ fontSize: '0.76rem', color: 'var(--text-secondary)' }}>
                          {b.awardedDate}{b.awardedAt ? ` · ${formatClockTime(b.awardedAt)}` : ''}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {viewingRecord.member.role === 'member' && (viewingRecord.badges || []).length > 0 && (
              <div className="panel" style={{ padding: 14, display: 'flex', flexDirection: 'column', gap: 10 }}>
                <strong>Verified Club Badges ({viewingRecord.badges.length})</strong>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                  {viewingRecord.badges.map((b: any) => (
                    <span key={b.id} className="badge badge-accent" style={{ fontSize: '0.76rem' }}>
                      <Award size={12} />
                      {b.label} · by {b.trainerName} ({b.awardedDate})
                    </span>
                  ))}
                </div>
              </div>
            )}

            {/* Month Selector & Month-Wise Attendance Calendar */}
            {viewingRecord.month && (
              <div className="panel" style={{ padding: 16, display: 'flex', flexDirection: 'column', gap: 14 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
                  <div>
                    <strong style={{ fontSize: '1rem' }}>Month-Wise Attendance &amp; Punctuality Calendar</strong>
                    <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>
                      Thresholds: Late &gt;{viewingRecord.thresholds?.lateThresholdMinutes ?? 15}m · Early Exit &gt;{viewingRecord.thresholds?.earlyExitThresholdMinutes ?? 15}m
                    </div>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                    <button
                      type="button"
                      disabled={loadingRecordMonth}
                      onClick={() => openUserRecord(viewingRecord.member.id, shiftMonthStr(viewingRecord.month, -1))}
                      className="btn btn-secondary btn-sm"
                    >
                      &larr; Prev
                    </button>
                    <input
                      type="month"
                      className="input"
                      style={{ minHeight: 34, width: 155, padding: '4px 8px' }}
                      value={viewingRecord.month}
                      onChange={(e) => {
                        if (e.target.value) openUserRecord(viewingRecord.member.id, e.target.value);
                      }}
                    />
                    <button
                      type="button"
                      disabled={loadingRecordMonth}
                      onClick={() => openUserRecord(viewingRecord.member.id, shiftMonthStr(viewingRecord.month, 1))}
                      className="btn btn-secondary btn-sm"
                    >
                      Next &rarr;
                    </button>
                  </div>
                </div>

                {viewingRecord.monthSummary && (
                  <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                    <span className="badge badge-ok mono tabular">Present: {viewingRecord.monthSummary.presentDays}d</span>
                    <span className="badge badge-danger mono tabular">Absent: {viewingRecord.monthSummary.absentDays}d</span>
                    <span className="badge badge-warn mono tabular">
                      Late (&gt;{viewingRecord.thresholds?.lateThresholdMinutes ?? 15}m): {viewingRecord.monthSummary.lateDays}d
                    </span>
                    <span className="badge badge-accent mono tabular">
                      Early Exit (&gt;{viewingRecord.thresholds?.earlyExitThresholdMinutes ?? 15}m): {viewingRecord.monthSummary.earlyExitDays}d
                    </span>
                    {viewingRecord.monthSummary.closedDays > 0 && (
                      <span className="badge badge-neutral mono tabular">Closed: {viewingRecord.monthSummary.closedDays}d</span>
                    )}
                  </div>
                )}

                {Array.isArray(viewingRecord.monthCalendar) && viewingRecord.monthCalendar.length > 0 && (
                  <div>
                    <div
                      style={{
                        display: 'grid',
                        gridTemplateColumns: 'repeat(7, minmax(0, 1fr))',
                        gap: 6,
                        marginBottom: 6,
                        fontSize: '0.72rem',
                        fontWeight: 700,
                        color: 'var(--text-muted)',
                        textAlign: 'center',
                      }}
                    >
                      {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => (
                        <div key={d}>{d}</div>
                      ))}
                    </div>
                    <div
                      style={{
                        display: 'grid',
                        gridTemplateColumns: 'repeat(7, minmax(0, 1fr))',
                        gap: 6,
                      }}
                    >
                      {Array.from({ length: viewingRecord.monthCalendar[0].weekday }).map((_, i) => (
                        <div key={`pad-${i}`} />
                      ))}
                      {viewingRecord.monthCalendar.map((cell: any) => {
                        const isAbsent = cell.status === 'absent';
                        const isLate = cell.status === 'late' || cell.status === 'late_and_early';
                        const isEarly = cell.status === 'early_exit' || cell.status === 'late_and_early';
                        const isPresent = cell.status === 'present';
                        const isClosed = cell.status === 'closed';
                        const bg = isPresent
                          ? 'var(--status-ok-soft)'
                          : isLate || isEarly
                          ? 'var(--status-warn-soft)'
                          : isAbsent
                          ? 'var(--status-danger-soft)'
                          : isClosed
                          ? 'var(--bg-surface-hover)'
                          : 'var(--bg-surface)';
                        const color = isPresent
                          ? 'var(--status-ok)'
                          : isLate || isEarly
                          ? 'var(--status-warn)'
                          : isAbsent
                          ? 'var(--status-danger)'
                          : 'var(--text-muted)';
                        const tip = isAbsent
                          ? `${cell.date}: Absent`
                          : isClosed
                          ? `${cell.date}: Gym Closed (${cell.reason || 'Holiday'})`
                          : cell.checkInTime
                          ? `${cell.date}: In ${formatClockTime(cell.checkInTime)}${cell.checkOutTime ? ` · Out ${formatClockTime(cell.checkOutTime)}` : ''}${cell.lateByMinutes > 0 ? ` · Late +${cell.lateByMinutes}m` : ''}${cell.earlyByMinutes > 0 ? ` · Early -${cell.earlyByMinutes}m` : ''}`
                          : `${cell.date}: ${cell.status}`;

                        return (
                          <div
                            key={cell.date}
                            title={tip}
                            style={{
                              padding: '6px 4px',
                              borderRadius: 'var(--radius-sm)',
                              backgroundColor: bg,
                              color,
                              border: '1px solid var(--border-subtle)',
                              textAlign: 'center',
                              fontSize: '0.74rem',
                              lineHeight: 1.2,
                            }}
                          >
                            <div className="mono tabular" style={{ fontWeight: 700 }}>{cell.day}</div>
                            <div style={{ fontSize: '0.62rem', marginTop: 2 }}>
                              {isPresent
                                ? 'OK'
                                : cell.status === 'late_and_early'
                                ? `+${cell.lateByMinutes}/-${cell.earlyByMinutes}m`
                                : isLate
                                ? `+${cell.lateByMinutes}m`
                                : isEarly
                                ? `-${cell.earlyByMinutes}m`
                                : isAbsent
                                ? 'ABS'
                                : isClosed
                                ? 'OFF'
                                : '·'}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            )}

            <div>
              <h3 style={{ fontSize: '1rem', fontWeight: 600, marginBottom: 8 }}>
                Entry &amp; Exit Attendance Log ({viewingRecord.month || 'All'})
              </h3>
              <div className="panel table-wrap">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Date</th>
                      <th>Entry</th>
                      <th>Exit</th>
                      <th>Duration</th>
                      <th>Focus / Shift</th>
                      <th>Marked By</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(viewingRecord.recentAttendance || []).length === 0 ? (
                      <tr><td colSpan={6} style={{ color: 'var(--text-secondary)' }}>No attendance entries for {viewingRecord.month || 'this period'}.</td></tr>
                    ) : (
                      viewingRecord.recentAttendance.map((a: any) => (
                        <tr key={a.id}>
                          <td className="mono tabular">{a.date}</td>
                          <td className="mono tabular">
                            {formatClockTime(a.checkInTime)}
                            {a.isLate && (
                              <span className="badge badge-warn" style={{ marginLeft: 6, fontSize: '0.68rem' }}>
                                Late +{a.lateByMinutes}m
                              </span>
                            )}
                          </td>
                          <td className="mono tabular">
                            {a.checkOutTime ? (
                              <>
                                {formatClockTime(a.checkOutTime)}
                                {a.isEarlyExit && (
                                  <span className="badge badge-accent" style={{ marginLeft: 6, fontSize: '0.68rem' }}>
                                    Early -{a.earlyByMinutes}m
                                  </span>
                                )}
                              </>
                            ) : (
                              <span className="badge badge-warn">On Floor</span>
                            )}
                          </td>
                          <td className="mono tabular">{formatDuration(a.durationMinutes)}</td>
                          <td>{a.workoutType}</td>
                          <td><span className="badge badge-neutral">{a.markedBy}</span></td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            {viewingRecord.assignedClasses?.length > 0 && (
              <div>
                <h3 style={{ fontSize: '1rem', fontWeight: 600, marginBottom: 8 }}>Assigned Classes &amp; Sessions</h3>
                <div className="panel table-wrap">
                  <table className="data-table">
                    <thead>
                      <tr>
                        <th>Class</th>
                        <th>Day &amp; Timing</th>
                        <th>Location</th>
                        <th>Enrolled</th>
                      </tr>
                    </thead>
                    <tbody>
                      {viewingRecord.assignedClasses.map((c: any) => (
                        <tr key={c.id}>
                          <td style={{ fontWeight: 600 }}>{c.title}</td>
                          <td className="mono tabular">{c.dayOfWeek} · {c.startTime}–{c.endTime}</td>
                          <td>{c.location}</td>
                          <td className="mono tabular">{c.enrolledCount}/{c.capacity}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {viewingRecord.member.role === 'member' && (
              <>

            <div>
              <h3 style={{ fontSize: '1rem', fontWeight: 600, marginBottom: 8 }}>Recent Workout Exercise Logs</h3>
              <div className="panel table-wrap">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Date</th>
                      <th>Exercise</th>
                      <th>Muscle</th>
                      <th>Calories</th>
                    </tr>
                  </thead>
                  <tbody>
                    {viewingRecord.workoutLogs.length === 0 ? (
                      <tr><td colSpan={4} style={{ color: 'var(--text-secondary)' }}>No exercise logs yet.</td></tr>
                    ) : (
                      viewingRecord.workoutLogs.slice(0, 10).map((l: any) => (
                        <tr key={l.id}>
                          <td className="mono tabular">{l.date}</td>
                          <td style={{ fontWeight: 600 }}>{l.name}</td>
                          <td>{l.muscleGroup}</td>
                          <td className="mono tabular">{l.calories} kcal</td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            <div>
              <h3 style={{ fontSize: '1rem', fontWeight: 600, marginBottom: 8 }}>Bills &amp; Payment History</h3>
              <div className="panel table-wrap">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Bill #</th>
                      <th>Date</th>
                      <th>Plan</th>
                      <th>Amount</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {viewingRecord.payments.length === 0 ? (
                      <tr><td colSpan={5} style={{ color: 'var(--text-secondary)' }}>No bills yet.</td></tr>
                    ) : (
                      viewingRecord.payments.map((p: any) => (
                        <tr key={p.id}>
                          <td className="mono tabular">{p.billNumber || p.id}</td>
                          <td className="mono tabular">{p.paidDate}</td>
                          <td>{p.plan}</td>
                          <td className="mono tabular">₹{Number(p.amount).toLocaleString('en-IN')}</td>
                          <td>
                            <span className={`badge ${p.status === 'pending' ? 'badge-warn' : 'badge-ok'}`}>
                              {p.status || 'paid'}
                            </span>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
              </>
            )}
          </div>
        </div>
      )}
      {/* Mobile Bottom Navigation Bar */}
      <nav className="mobile-bottom-nav" aria-label="Admin Mobile Navigation">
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
                ['overview', 'Home', LayoutDashboard],
                ['members', 'Members', Users],
                ['staff', 'Staff', Award],
                ['attendance', 'QR/Att', CheckSquare],
                ['fees', 'Fees', CreditCard],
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
          </div>
        </GlassSurface>
      </nav>
    </div>
  );
}
