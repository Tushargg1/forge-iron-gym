import { useEffect, useState } from 'react';
import { Lock, MessageSquare, Send } from 'lucide-react';
import { apiFetch } from '../api';
import { formatClockTime } from '../utils/timeFormat';
import BrandLoader from './BrandLoader';

interface ChatPeer {
  id: string;
  cardId?: string;
  name: string;
  designation: string;
  photoUrl?: string;
}

interface ChatMessage {
  id: string;
  trainerId: string;
  memberId: string;
  senderId: string;
  senderRole: string;
  senderName: string;
  text: string;
  createdAt: string;
}

interface TrainerChatPanelProps {
  mode: 'member' | 'trainer';
  currentUserId: string;
  initialPeerId?: string | null;
}

export default function TrainerChatPanel({
  mode,
  currentUserId,
  initialPeerId = null,
}: TrainerChatPanelProps) {
  const [peers, setPeers] = useState<ChatPeer[]>([]);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [selectedPeerId, setSelectedPeerId] = useState<string>(initialPeerId || '');
  const [draft, setDraft] = useState('');
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');

  async function loadChats() {
    try {
      const res = await apiFetch<{ peers: ChatPeer[]; messages: ChatMessage[] }>(
        '/member/trainer-chats'
      );
      setPeers(res.peers || []);
      setMessages(res.messages || []);
      setSelectedPeerId((prev) => {
        if (initialPeerId) {
          const matched = (res.peers || []).find(
            (p) => p.id === initialPeerId || p.cardId === initialPeerId
          );
          if (matched) return matched.id;
        }
        if (prev && (res.peers || []).some((p) => p.id === prev)) return prev;
        return res.peers?.[0]?.id || '';
      });
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadChats();
    const timer = setInterval(loadChats, 10000);
    return () => clearInterval(timer);
  }, [initialPeerId]);

  const activePeer = peers.find((p) => p.id === selectedPeerId) || null;
  const threadMessages = messages.filter((m) =>
    mode === 'member' ? m.trainerId === selectedPeerId : m.memberId === selectedPeerId
  );

  async function handleSend(e: React.FormEvent) {
    e.preventDefault();
    const clean = draft.trim();
    if (!clean || !selectedPeerId) return;

    const optimisticId = `tmp_${Date.now()}`;
    const optimisticMsg: ChatMessage = {
      id: optimisticId,
      trainerId: mode === 'member' ? selectedPeerId : currentUserId,
      memberId: mode === 'member' ? currentUserId : selectedPeerId,
      senderId: currentUserId,
      senderRole: mode,
      senderName: 'You',
      text: clean,
      createdAt: new Date().toISOString(),
    };

    setMessages((prev) => [...prev, optimisticMsg]);
    setDraft('');
    setSending(true);
    setError('');
    try {
      const res = await apiFetch<{ message: ChatMessage }>('/member/trainer-chats', {
        method: 'POST',
        body: JSON.stringify({ peerId: selectedPeerId, text: clean }),
      });
      setMessages((prev) => prev.map((m) => (m.id === optimisticId ? res.message : m)));
    } catch (err: any) {
      setMessages((prev) => prev.filter((m) => m.id !== optimisticId));
      setDraft(clean);
      setError(`${err.message || 'Could not send message.'} Please try again.`);
    } finally {
      setSending(false);
    }
  }

  if (loading) {
    return (
      <BrandLoader
        label="Opening Private Chat"
        sublabel="Loading encrypted in-app messages..."
      />
    );
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      <div
        className="panel"
        style={{
          padding: '14px 18px',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: 10,
        }}
      >
        <div>
          <h2 style={{ fontSize: '1.2rem', fontWeight: 700 }}>
            {mode === 'member' ? 'In-App Chat with Trainers' : 'In-App Member Chats'}
          </h2>
          <p style={{ fontSize: '0.84rem', color: 'var(--text-secondary)' }}>
            Message directly inside the gym portal — no WhatsApp or phone numbers are ever shared.
          </p>
        </div>
        <span className="badge badge-ok">
          <Lock size={12} />
          Phone Numbers Private
        </span>
      </div>

      {error && (
        <div
          style={{
            padding: '10px 14px',
            borderRadius: 'var(--radius-sm)',
            backgroundColor: 'var(--status-danger-soft)',
            color: 'var(--status-danger)',
            fontSize: '0.85rem',
          }}
        >
          {error}
        </div>
      )}

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 280px), 1fr))',
          gap: 16,
          alignItems: 'start',
        }}
      >
        {/* Peer List */}
        <div className="panel" style={{ padding: 14, display: 'flex', flexDirection: 'column', gap: 8 }}>
          <div style={{ fontSize: '0.78rem', fontWeight: 700, color: 'var(--text-secondary)', padding: '0 4px' }}>
            {mode === 'member' ? 'SELECT A COACH' : 'ACTIVE MEMBERS'}
          </div>
          {peers.map((p) => {
            const peerMsgs = messages.filter((m) =>
              mode === 'member' ? m.trainerId === p.id : m.memberId === p.id
            );
            const last = peerMsgs[peerMsgs.length - 1];
            const isSelected = p.id === selectedPeerId;
            return (
              <button
                key={p.id}
                type="button"
                onClick={() => setSelectedPeerId(p.id)}
                style={{
                  textAlign: 'left',
                  padding: '10px 12px',
                  borderRadius: 'var(--radius-md)',
                  border: `1px solid ${isSelected ? 'var(--accent)' : 'var(--border-subtle)'}`,
                  backgroundColor: isSelected ? 'var(--accent-soft)' : 'var(--bg-surface)',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 10,
                }}
              >
                {p.photoUrl ? (
                  <img
                    src={p.photoUrl}
                    alt={p.name}
                    style={{ width: 38, height: 38, borderRadius: '50%', objectFit: 'cover', objectPosition: 'center top', flexShrink: 0 }}
                  />
                ) : (
                  <span
                    style={{
                      width: 38,
                      height: 38,
                      borderRadius: '50%',
                      backgroundColor: 'var(--accent-soft)',
                      color: 'var(--accent)',
                      display: 'grid',
                      placeItems: 'center',
                      fontWeight: 700,
                      fontSize: '0.85rem',
                      flexShrink: 0,
                    }}
                  >
                    {p.name.slice(0, 2).toUpperCase()}
                  </span>
                )}
                <div style={{ minWidth: 0, flex: 1 }}>
                  <div style={{ fontWeight: 700, fontSize: '0.9rem', color: 'var(--text-primary)' }}>
                    {p.name}
                  </div>
                  <div
                    style={{
                      fontSize: '0.76rem',
                      color: 'var(--text-secondary)',
                      whiteSpace: 'nowrap',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                    }}
                  >
                    {last ? last.text : p.designation}
                  </div>
                </div>
              </button>
            );
          })}
        </div>

        {/* Conversation Thread */}
        <div
          className="panel"
          style={{
            padding: 18,
            display: 'flex',
            flexDirection: 'column',
            gap: 14,
            minHeight: 380,
          }}
        >
          {activePeer ? (
            <>
              <div
                style={{
                  paddingBottom: 10,
                  borderBottom: '1px solid var(--border-subtle)',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                }}
              >
                <div>
                  <div style={{ fontWeight: 700, fontSize: '1rem' }}>{activePeer.name}</div>
                  <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>
                    {activePeer.designation}
                  </div>
                </div>
                <span className="badge badge-neutral">
                  <MessageSquare size={12} />
                  {threadMessages.length} msg{threadMessages.length === 1 ? '' : 's'}
                </span>
              </div>

              <div
                style={{
                  flex: 1,
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 10,
                  maxHeight: 340,
                  overflowY: 'auto',
                  paddingRight: 4,
                }}
              >
                {threadMessages.length === 0 ? (
                  <div style={{ color: 'var(--text-secondary)', fontSize: '0.86rem', padding: '24px 0', textAlign: 'center' }}>
                    Start a private conversation with {activePeer.name}. No phone number required.
                  </div>
                ) : (
                  threadMessages.map((m) => {
                    const isMine = m.senderId === currentUserId;
                    return (
                      <div
                        key={m.id}
                        style={{
                          alignSelf: isMine ? 'flex-end' : 'flex-start',
                          maxWidth: '82%',
                          padding: '10px 14px',
                          borderRadius: 'var(--radius-md)',
                          backgroundColor: isMine ? 'var(--accent)' : 'var(--bg-surface)',
                          color: isMine ? 'var(--accent-contrast)' : 'var(--text-primary)',
                          border: isMine ? 'none' : '1px solid var(--border-subtle)',
                        }}
                      >
                        <div style={{ fontSize: '0.88rem', lineHeight: 1.45 }}>{m.text}</div>
                        <div
                          className="mono tabular"
                          style={{
                            fontSize: '0.68rem',
                            opacity: 0.78,
                            marginTop: 4,
                            textAlign: 'right',
                          }}
                        >
                          {formatClockTime(m.createdAt)}
                        </div>
                      </div>
                    );
                  })
                )}
              </div>

              <form onSubmit={handleSend} style={{ display: 'flex', gap: 8 }}>
                <input
                  className="input"
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                  placeholder={`Message ${activePeer.name}...`}
                  style={{ flex: 1 }}
                />
                <button type="submit" disabled={sending || !draft.trim()} className="btn btn-primary btn-sm">
                  <Send size={15} />
                  Send
                </button>
              </form>
            </>
          ) : (
            <div style={{ color: 'var(--text-secondary)' }}>Select a conversation to start chatting.</div>
          )}
        </div>
      </div>
    </div>
  );
}
