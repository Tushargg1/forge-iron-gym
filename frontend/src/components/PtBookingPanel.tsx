import { useEffect, useState } from 'react';
import { Calendar, Clock, Trash2, UserCheck } from 'lucide-react';
import { apiFetch } from '../api';
import BrandLoader from './BrandLoader';

export default function PtBookingPanel() {
  const [trainers, setTrainers] = useState<any[]>([]);
  const [selectedTrainerId, setSelectedTrainerId] = useState('');
  const [date, setDate] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() + 1);
    return d.toISOString().slice(0, 10);
  });
  const [slots, setSlots] = useState<Array<{ slotTime: string; booked: boolean }>>([]);
  const [myBookings, setMyBookings] = useState<any[]>([]);
  const [goalNote, setGoalNote] = useState('');
  const [loading, setLoading] = useState(true);
  const [bookingSlot, setBookingSlot] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  async function loadSlots(tId = selectedTrainerId, dStr = date) {
    try {
      const qs = new URLSearchParams();
      if (tId) qs.set('trainerId', tId);
      if (dStr) qs.set('date', dStr);
      const res = await apiFetch<any>(`/member/pt-slots?${qs.toString()}`);
      setTrainers(res.trainers || []);
      if (!tId && res.selectedTrainerId) setSelectedTrainerId(res.selectedTrainerId);
      setSlots(res.slots || []);
      setMyBookings(res.myBookings || []);
    } catch (err: any) {
      setFeedback({ type: 'err', text: err.message });
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadSlots(selectedTrainerId, date);
  }, [selectedTrainerId, date]);

  async function handleBook(slotTime: string) {
    setBookingSlot(slotTime);
    setFeedback(null);
    try {
      await apiFetch('/member/pt-bookings', {
        method: 'POST',
        body: JSON.stringify({
          trainerId: selectedTrainerId,
          date,
          slotTime,
          goalNote,
        }),
      });
      setGoalNote('');
      setFeedback({ type: 'ok', text: `1-on-1 PT slot booked for ${date} at ${slotTime}!` });
      await loadSlots(selectedTrainerId, date);
    } catch (err: any) {
      setFeedback({ type: 'err', text: err.message });
    } finally {
      setBookingSlot(null);
    }
  }

  async function handleCancel(id: string) {
    const prev = myBookings;
    setMyBookings((b) => b.filter((item) => item.id !== id));
    try {
      await apiFetch(`/member/pt-bookings/${id}`, { method: 'DELETE' });
      setFeedback({ type: 'ok', text: 'PT booking cancelled.' });
      await loadSlots(selectedTrainerId, date);
    } catch (err: any) {
      setMyBookings(prev);
      setFeedback({ type: 'err', text: err.message });
    }
  }

  const activeTrainer = trainers.find((t) => t.id === selectedTrainerId);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <div className="panel" style={{ padding: 24, display: 'flex', flexDirection: 'column', gap: 16 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <span className="stat-icon-chip">
            <UserCheck size={18} />
          </span>
          <div>
            <h2 style={{ fontSize: '1.2rem', fontWeight: 700 }}>1-on-1 Personal Training Booking</h2>
            <p style={{ fontSize: '0.84rem', color: 'var(--text-secondary)' }}>
              Book a dedicated 60-minute coaching slot matched to your coach&apos;s live shift timings.
            </p>
          </div>
        </div>

        {feedback && (
          <div
            style={{
              padding: '10px 12px',
              borderRadius: 'var(--radius-sm)',
              backgroundColor:
                feedback.type === 'ok' ? 'var(--status-ok-soft)' : 'var(--status-danger-soft)',
              color: feedback.type === 'ok' ? 'var(--status-ok)' : 'var(--status-danger)',
              fontSize: '0.85rem',
            }}
          >
            {feedback.text}
          </div>
        )}

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 210px), 1fr))',
            gap: 12,
          }}
        >
          <label className="field">
            <span className="field-label">Select Coach</span>
            <select
              className="select"
              value={selectedTrainerId}
              onChange={(e) => setSelectedTrainerId(e.target.value)}
            >
              {trainers.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name} ({t.shiftTiming})
                </option>
              ))}
            </select>
          </label>

          <label className="field">
            <span className="field-label">Session Date</span>
            <input
              className="input"
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
            />
          </label>

          <label className="field">
            <span className="field-label">Focus / Goal Note (optional)</span>
            <input
              className="input"
              value={goalNote}
              onChange={(e) => setGoalNote(e.target.value)}
              placeholder="e.g. Squat form check or snatch technique"
            />
          </label>
        </div>

        {activeTrainer && (
          <div style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
            <strong style={{ color: 'var(--text-primary)' }}>{activeTrainer.name}</strong> ·{' '}
            {activeTrainer.designation} · Shift:{' '}
            <span className="mono">{activeTrainer.shiftTiming}</span>
          </div>
        )}

        {loading ? (
          <BrandLoader label="Loading Coach Slots" sublabel="Checking trainer shift availability..." />
        ) : (
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fill, minmax(125px, 1fr))',
              gap: 10,
            }}
          >
            {slots.map((s) => (
              <button
                key={s.slotTime}
                type="button"
                disabled={s.booked || bookingSlot === s.slotTime}
                onClick={() => handleBook(s.slotTime)}
                className={`btn btn-sm ${s.booked ? 'btn-ghost' : 'btn-secondary'}`}
                style={{
                  flexDirection: 'column',
                  height: 'auto',
                  padding: '10px 8px',
                  gap: 2,
                  borderColor: s.booked ? 'var(--border-subtle)' : 'var(--border-strong)',
                }}
              >
                <span className="mono tabular" style={{ fontWeight: 700, fontSize: '0.92rem' }}>
                  <Clock size={12} style={{ verticalAlign: 'middle', marginRight: 4 }} />
                  {s.slotTime}
                </span>
                <span style={{ fontSize: '0.72rem', color: s.booked ? 'var(--text-muted)' : 'var(--accent)' }}>
                  {bookingSlot === s.slotTime ? 'Booking...' : s.booked ? 'Booked' : 'Available'}
                </span>
              </button>
            ))}
          </div>
        )}
      </div>

      <div className="panel table-wrap">
        <div style={{ padding: '14px 18px', borderBottom: '1px solid var(--border-subtle)', display: 'flex', alignItems: 'center', gap: 8 }}>
          <Calendar size={16} color="var(--accent)" />
          <h3 style={{ fontSize: '1.05rem', fontWeight: 700 }}>Your Upcoming 1-on-1 PT Sessions</h3>
        </div>
        <table className="data-table">
          <thead>
            <tr>
              <th>Date &amp; Time</th>
              <th>Coach</th>
              <th>Focus Note</th>
              <th>Action</th>
            </tr>
          </thead>
          <tbody>
            {myBookings.length === 0 ? (
              <tr>
                <td colSpan={4} style={{ color: 'var(--text-secondary)' }}>
                  No 1-on-1 PT sessions booked yet.
                </td>
              </tr>
            ) : (
              myBookings.map((b) => (
                <tr key={b.id}>
                  <td className="mono tabular" style={{ fontWeight: 600 }}>
                    {b.date} · {b.slotTime} ({b.durationMin}m)
                  </td>
                  <td>{b.trainerName}</td>
                  <td style={{ fontSize: '0.84rem', color: 'var(--text-secondary)' }}>
                    {b.goalNote || 'General 1-on-1 coaching'}
                  </td>
                  <td>
                    <button
                      type="button"
                      onClick={() => handleCancel(b.id)}
                      className="btn btn-danger btn-sm"
                      aria-label="Cancel PT booking"
                    >
                      <Trash2 size={14} />
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
