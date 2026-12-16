import { useEffect } from 'react';
import { Award, CheckCircle2, Dumbbell, Flame, Trophy, X, Zap } from 'lucide-react';

export interface AthleteBadgeItem {
  id: string;
  label: string;
  icon?: string;
  trainerId?: string;
  trainerName?: string;
  awardedDate?: string;
  note?: string;
}

export interface AthleteBadgesModalSubject {
  name: string;
  goal?: string;
  membershipPlan?: string;
  currentStreak?: number;
  longestStreak?: number;
  badges?: AthleteBadgeItem[];
}

interface AthleteBadgesModalProps {
  athlete: AthleteBadgesModalSubject | null;
  onClose: () => void;
}

function BadgeIcon({ icon }: { icon?: string }) {
  if (icon === 'flame') return <Flame size={16} color="var(--accent)" />;
  if (icon === 'trophy') return <Trophy size={16} color="#eab308" />;
  if (icon === 'dumbbell') return <Dumbbell size={16} color="var(--accent)" />;
  if (icon === 'zap') return <Zap size={16} color="#f59e0b" />;
  if (icon === 'check') return <CheckCircle2 size={16} color="#10b981" />;
  return <Award size={16} color="var(--accent)" />;
}

export default function AthleteBadgesModal({ athlete, onClose }: AthleteBadgesModalProps) {
  useEffect(() => {
    if (!athlete) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') onClose();
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [athlete, onClose]);

  if (!athlete) return null;

  const badges = athlete.badges || [];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`${athlete.name} Badges`}
      onClick={onClose}
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 90,
        backgroundColor: 'rgba(15, 17, 21, 0.72)',
        backdropFilter: 'blur(4px)',
        WebkitBackdropFilter: 'blur(4px)',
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
          maxWidth: 440,
          padding: 24,
          display: 'flex',
          flexDirection: 'column',
          gap: 16,
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12 }}>
          <div>
            <span className="mono" style={{ fontSize: '0.72rem', fontWeight: 700, color: 'var(--accent)', letterSpacing: '0.08em', textTransform: 'uppercase' }}>
              Athlete Milestones
            </span>
            <h3 style={{ fontSize: '1.25rem', fontWeight: 700, marginTop: 2 }}>{athlete.name}</h3>
            <p style={{ fontSize: '0.82rem', color: 'var(--text-secondary)', marginTop: 2 }}>
              {[
                athlete.goal || athlete.membershipPlan,
                athlete.currentStreak !== undefined ? `${athlete.currentStreak}d current streak` : null,
                athlete.longestStreak !== undefined ? `${athlete.longestStreak}d best` : null,
              ]
                .filter(Boolean)
                .join(' · ')}
            </p>
          </div>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            aria-label="Close badges modal"
            onClick={onClose}
            style={{ padding: '0 10px', flexShrink: 0 }}
          >
            <X size={16} />
          </button>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <div style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-secondary)' }}>
            Earned Badges ({badges.length})
          </div>
          {badges.length === 0 ? (
            <div
              style={{
                padding: 16,
                borderRadius: 'var(--radius-sm)',
                backgroundColor: 'var(--bg-surface)',
                border: '1px solid var(--border-subtle)',
                fontSize: '0.86rem',
                color: 'var(--text-secondary)',
              }}
            >
              No milestone badges unlocked yet. Keep logging check-ins and workouts!
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {badges.map((b) => (
                <div
                  key={b.id}
                  style={{
                    display: 'flex',
                    alignItems: 'flex-start',
                    justifyContent: 'space-between',
                    gap: 10,
                    padding: '10px 12px',
                    borderRadius: 'var(--radius-sm)',
                    backgroundColor: 'var(--bg-surface)',
                    border: '1px solid var(--border-subtle)',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'flex-start', gap: 10 }}>
                    <span style={{ marginTop: 2, flexShrink: 0 }}>
                      <BadgeIcon icon={b.icon} />
                    </span>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                      <span style={{ fontSize: '0.88rem', fontWeight: 700 }}>{b.label}</span>
                      {(b.trainerName || b.awardedDate) && (
                        <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>
                          Given in front of{' '}
                          <strong style={{ color: 'var(--text-primary)' }}>
                            {b.trainerName || 'Club Trainer'}
                          </strong>
                          {b.awardedDate ? ` · ${b.awardedDate}` : ''}
                        </span>
                      )}
                      {b.note && (
                        <span style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>
                          {b.note}
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
