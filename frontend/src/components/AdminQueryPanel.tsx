import { useEffect, useState } from 'react';
import { HelpCircle, Send } from 'lucide-react';
import { apiFetch } from '../api';
import { formatClockTime } from '../utils/timeFormat';
import BrandLoader from './BrandLoader';

interface QueryMessage {
  id: string;
  senderId: string;
  senderRole: string;
  senderName: string;
  text: string;
  createdAt: string;
}

interface AdminQuery {
  id: string;
  category: string;
  subject: string;
  status: 'open' | 'in_progress' | 'resolved';
  messages: QueryMessage[];
  createdAt: string;
  updatedAt: string;
}

export default function AdminQueryPanel() {
  const [queries, setQueries] = useState<AdminQuery[]>([]);
  const [loading, setLoading] = useState(true);
  const [category, setCategory] = useState('Membership & Billing');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [replyDrafts, setReplyDrafts] = useState<Record<string, string>>({});
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  async function loadQueries() {
    try {
      const res = await apiFetch<{ queries: AdminQuery[] }>('/member/queries');
      setQueries(res.queries || []);
    } catch (err: any) {
      setFeedback({ type: 'err', text: err.message });
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadQueries();
  }, []);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    if (!subject.trim() || !message.trim()) return;
    setSubmitting(true);
    setFeedback(null);
    try {
      const res = await apiFetch<{ query: AdminQuery }>('/member/queries', {
        method: 'POST',
        body: JSON.stringify({ category, subject, message }),
      });
      setQueries((prev) => [res.query, ...prev]);
      setSubject('');
      setMessage('');
      setFeedback({ type: 'ok', text: 'Query sent to Gym Admin. You will see replies right here.' });
    } catch (err: any) {
      setFeedback({ type: 'err', text: err.message });
    } finally {
      setSubmitting(false);
    }
  }

  async function handleReply(queryId: string) {
    const text = (replyDrafts[queryId] || '').trim();
    if (!text) return;
    try {
      const res = await apiFetch<{ query: AdminQuery }>(`/member/queries/${queryId}/reply`, {
        method: 'POST',
        body: JSON.stringify({ text }),
      });
      setQueries((prev) => prev.map((q) => (q.id === queryId ? res.query : q)));
      setReplyDrafts((prev) => ({ ...prev, [queryId]: '' }));
    } catch (err: any) {
      setFeedback({ type: 'err', text: err.message });
    }
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <div className="panel" style={{ padding: 24, display: 'flex', flexDirection: 'column', gap: 14 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <span className="stat-icon-chip">
            <HelpCircle size={18} />
          </span>
          <div>
            <h2 style={{ fontSize: '1.2rem', fontWeight: 700 }}>In-App Query to Admin</h2>
            <p style={{ fontSize: '0.84rem', color: 'var(--text-secondary)' }}>
              Ask Admin about memberships, billing, freezes, shifts, or gym schedules directly inside the app.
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

        <form onSubmit={handleCreate} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 220px), 1fr))',
              gap: 12,
            }}
          >
            <label className="field">
              <span className="field-label">Category</span>
              <select
                className="select"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
              >
                <option value="Membership & Billing">Membership &amp; Billing</option>
                <option value="Schedule & Classes">Schedule &amp; Classes</option>
                <option value="Shift & Timings">Shift &amp; Timings</option>
                <option value="Facility & Equipment">Facility &amp; Equipment</option>
                <option value="General">General</option>
              </select>
            </label>
            <label className="field">
              <span className="field-label">Subject</span>
              <input
                className="input"
                required
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                placeholder="e.g. Membership freeze request or invoice question"
              />
            </label>
          </div>

          <label className="field">
            <span className="field-label">Your Query</span>
            <textarea
              className="textarea"
              required
              rows={3}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Write your question for the Gym Admin..."
            />
          </label>

          <div>
            <button type="submit" disabled={submitting} className="btn btn-primary btn-sm">
              <Send size={15} />
              {submitting ? 'Sending Query...' : 'Send Query to Admin'}
            </button>
          </div>
        </form>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <h3 style={{ fontSize: '1.05rem', fontWeight: 700 }}>Your Admin Query Threads</h3>
        {loading ? (
          <BrandLoader label="Loading Queries" sublabel="Fetching your Admin conversations..." />
        ) : queries.length === 0 ? (
          <div className="panel" style={{ padding: 20, color: 'var(--text-secondary)' }}>
            You haven&apos;t raised any queries yet.
          </div>
        ) : (
          queries.map((q) => (
            <div key={q.id} className="panel" style={{ padding: 18, display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
                <div>
                  <span className="badge badge-neutral" style={{ marginRight: 8 }}>{q.category}</span>
                  <strong style={{ fontSize: '1rem' }}>{q.subject}</strong>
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

              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {q.messages.map((m) => (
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
                      <strong>{m.senderRole === 'admin' ? `Admin (${m.senderName})` : 'You'}</strong>
                      <span className="mono tabular">{formatClockTime(m.createdAt)}</span>
                    </div>
                    <div style={{ fontSize: '0.88rem' }}>{m.text}</div>
                  </div>
                ))}
              </div>

              <div style={{ display: 'flex', gap: 8 }}>
                <input
                  className="input"
                  value={replyDrafts[q.id] || ''}
                  onChange={(e) => setReplyDrafts((prev) => ({ ...prev, [q.id]: e.target.value }))}
                  placeholder="Send follow-up reply to Admin..."
                  style={{ flex: 1 }}
                />
                <button
                  type="button"
                  onClick={() => handleReply(q.id)}
                  className="btn btn-secondary btn-sm"
                >
                  Reply
                </button>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
