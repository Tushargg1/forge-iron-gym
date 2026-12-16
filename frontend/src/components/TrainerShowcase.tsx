import { useState, type ReactNode } from 'react';
import { Award, Clock, MessageSquare, ShieldCheck, Star, UserCheck } from 'lucide-react';

export interface TrainerMemberRatingSummary {
  averageRating: number | null;
  ratingCount: number;
  memberScorePercent: number | null;
  anonymousFeedback?: Array<{
    id: string;
    rating: number;
    comment?: string;
    updatedAt?: string;
  }>;
}

export interface TrainerProfile {
  id: string;
  name: string;
  designation: string;
  specialty?: string;
  experience?: string;
  bio?: string;
  photoUrl?: string;
  shiftTiming?: string;
  trainerScore?: number;
  trainerTier?: string;
  awardedBadgesCount?: number;
  awardedBadges?: Array<{
    id: string;
    label: string;
    memberName: string;
    awardedDate: string;
    awardedAt?: string;
  }>;
  memberRating?: TrainerMemberRatingSummary;
}

interface TrainerShowcaseProps {
  trainers: TrainerProfile[];
  compact?: boolean;
  horizontal?: boolean;
  endAction?: ReactNode;
  onRateTrainer?: (trainer: TrainerProfile) => void;
  onChatTrainer?: (trainer: TrainerProfile) => void;
  myRatings?: Record<string, { rating: number; comment?: string }>;
}

function getInitials(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() || '')
    .join('');
}

export default function TrainerShowcase({
  trainers,
  compact = false,
  horizontal = false,
  endAction,
  onRateTrainer,
  onChatTrainer,
  myRatings,
}: TrainerShowcaseProps) {
  const [openBadgesFor, setOpenBadgesFor] = useState<string | null>(null);
  if (!trainers || trainers.length === 0) return null;

  return (
    <div
      style={
        horizontal
          ? {
              display: 'flex',
              gap: compact ? 14 : 18,
              overflowX: 'auto',
              scrollSnapType: 'x mandatory',
              WebkitOverflowScrolling: 'touch',
              paddingBottom: 4,
              alignItems: 'stretch',
            }
          : {
              display: 'grid',
              gridTemplateColumns: compact
                ? 'repeat(auto-fit, minmax(min(100%, 300px), 1fr))'
                : 'repeat(auto-fit, minmax(min(100%, 320px), 1fr))',
              gap: compact ? 14 : 18,
            }
      }
    >
      {trainers.map((trainer) => (
        <article
          key={trainer.id}
          className="panel panel-interactive"
          style={{
            overflow: 'hidden',
            display: 'flex',
            flexDirection: 'column',
            ...(horizontal
              ? {
                  flex: '0 0 min(84vw, 350px)',
                  scrollSnapAlign: 'start',
                }
              : {}),
          }}
        >
          {/* ID Card Top Strip */}
          <div
            style={{
              padding: '8px 14px',
              backgroundColor: 'var(--bg-surface)',
              borderBottom: '1px solid var(--border-subtle)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 8,
            }}
          >
            <span
              className="mono"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 5,
                fontSize: '0.68rem',
                fontWeight: 700,
                letterSpacing: '0.08em',
                textTransform: 'uppercase',
                color: 'var(--text-secondary)',
              }}
            >
              <ShieldCheck size={12} color="var(--accent)" />
              COACH ID · {trainer.id.replace('trn_', '').toUpperCase()}
            </span>

            {typeof trainer.trainerScore === 'number' && (
              <span
                className="badge badge-ok mono tabular"
                style={{ fontSize: '0.72rem', padding: '2px 8px' }}
                title={`Trainer Performance Score: ${trainer.trainerScore}/100 (${trainer.trainerTier || 'Coach'})`}
              >
                <Star size={11} />
                {trainer.memberRating?.averageRating
                  ? `${trainer.memberRating.averageRating}/5 (${trainer.memberRating.ratingCount})`
                  : `${trainer.trainerScore}/100`}
              </span>
            )}
          </div>

          {/* Horizontal ID Card Body */}
          <div
            style={{
              padding: 14,
              display: 'flex',
              gap: 14,
              alignItems: 'flex-start',
            }}
          >
            <div
              style={{
                width: 84,
                height: 98,
                borderRadius: 'var(--radius-md)',
                overflow: 'hidden',
                flexShrink: 0,
                border: '1px solid var(--border-subtle)',
                backgroundColor: 'var(--bg-surface)',
              }}
            >
              {trainer.photoUrl ? (
                <img
                  src={trainer.photoUrl}
                  alt={`${trainer.name} — ${trainer.designation}`}
                  loading="lazy"
                  style={{
                    width: '100%',
                    height: '100%',
                    objectFit: 'cover',
                    objectPosition: 'center top',
                    display: 'block',
                  }}
                />
              ) : (
                <div
                  style={{
                    width: '100%',
                    height: '100%',
                    display: 'grid',
                    placeItems: 'center',
                    fontSize: '1.4rem',
                    fontWeight: 700,
                    color: 'var(--accent)',
                    background: 'var(--accent-soft)',
                  }}
                >
                  {getInitials(trainer.name)}
                </div>
              )}
            </div>

            <div style={{ minWidth: 0, flex: 1, display: 'flex', flexDirection: 'column', gap: 5 }}>
              <h3 style={{ fontSize: '1.08rem', fontWeight: 700, color: 'var(--text-primary)', lineHeight: 1.2 }}>
                {trainer.name}
              </h3>

              <div>
                <span className="badge badge-accent" style={{ fontSize: '0.71rem', padding: '2px 8px', whiteSpace: 'normal' }}>
                  <UserCheck size={11} style={{ flexShrink: 0 }} />
                  {trainer.designation}
                </span>
              </div>

              {trainer.specialty && (
                <div style={{ fontSize: '0.78rem', fontWeight: 600, color: 'var(--text-secondary)' }}>
                  {trainer.specialty}
                </div>
              )}

              {trainer.shiftTiming && (
                <div
                  className="mono tabular"
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 5,
                    fontSize: '0.72rem',
                    color: 'var(--text-secondary)',
                  }}
                >
                  <Clock size={11} color="var(--accent)" />
                  <span>{trainer.shiftTiming}</span>
                </div>
              )}

              {trainer.experience && (
                <div
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 5,
                    fontSize: '0.72rem',
                    color: 'var(--text-muted)',
                  }}
                >
                  <Award size={11} color="var(--accent)" />
                  <span>{trainer.experience}</span>
                </div>
              )}

              {typeof trainer.awardedBadgesCount === 'number' && trainer.awardedBadgesCount > 0 && (
                <div style={{ marginTop: 2 }}>
                  <button
                    type="button"
                    onClick={() =>
                      setOpenBadgesFor((prev) => (prev === trainer.id ? null : trainer.id))
                    }
                    className="badge badge-neutral mono tabular"
                    style={{
                      fontSize: '0.7rem',
                      padding: '2px 8px',
                      border: '1px solid var(--border-subtle)',
                      cursor: 'pointer',
                    }}
                  >
                    <Award size={11} color="var(--accent)" />
                    <span>{trainer.awardedBadgesCount} badges awarded</span>
                  </button>
                </div>
              )}
            </div>
          </div>

          {openBadgesFor === trainer.id && (trainer.awardedBadges || []).length > 0 && (
            <div
              style={{
                margin: '0 14px 12px',
                padding: '10px 12px',
                borderRadius: 'var(--radius-sm)',
                backgroundColor: 'var(--bg-surface)',
                border: '1px solid var(--border-subtle)',
                display: 'flex',
                flexDirection: 'column',
                gap: 6,
              }}
            >
              <div style={{ fontSize: '0.74rem', fontWeight: 700, color: 'var(--text-secondary)' }}>
                Badges Given by {trainer.name} ({trainer.awardedBadges!.length})
              </div>
              {trainer.awardedBadges!.map((b) => (
                <div
                  key={b.id}
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    gap: 8,
                    fontSize: '0.76rem',
                  }}
                >
                  <span>
                    <strong>{b.label}</strong> → {b.memberName}
                  </span>
                  <span className="mono" style={{ color: 'var(--text-muted)', flexShrink: 0 }}>
                    {b.awardedDate}
                  </span>
                </div>
              ))}
            </div>
          )}

          {/* Bio & Actions */}
          {(trainer.bio || onRateTrainer || onChatTrainer) && (
            <div
              style={{
                padding: '0 14px 14px',
                display: 'flex',
                flexDirection: 'column',
                gap: 10,
                marginTop: 'auto',
              }}
            >
              {trainer.bio && (
                <p
                  style={{
                    fontSize: '0.8rem',
                    color: 'var(--text-secondary)',
                    lineHeight: 1.45,
                    paddingTop: 10,
                    borderTop: '1px solid var(--border-subtle)',
                  }}
                >
                  {trainer.bio}
                </p>
              )}

              {(onRateTrainer || onChatTrainer) && (
                <div style={{ display: 'grid', gridTemplateColumns: onChatTrainer && onRateTrainer ? '1fr 1fr' : '1fr', gap: 8 }}>
                  {onChatTrainer && (
                    <button
                      type="button"
                      onClick={() => onChatTrainer(trainer)}
                      className="btn btn-primary btn-sm"
                      style={{ fontSize: '0.78rem' }}
                    >
                      <MessageSquare size={13} />
                      Chat In-App
                    </button>
                  )}
                  {onRateTrainer && (
                    <button
                      type="button"
                      onClick={() => onRateTrainer(trainer)}
                      className="btn btn-secondary btn-sm"
                      style={{ fontSize: '0.78rem' }}
                    >
                      <Star size={13} color="var(--accent)" />
                      {myRatings?.[trainer.id]
                        ? `Rated ${myRatings[trainer.id].rating}/5 ★`
                        : 'Rate Coach'}
                    </button>
                  )}
                </div>
              )}
            </div>
          )}
        </article>
      ))}
      {endAction}
    </div>
  );
}
