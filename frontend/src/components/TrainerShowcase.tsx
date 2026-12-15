import { Award, Clock, MessageSquare, Star, UserCheck } from 'lucide-react';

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
  memberRating?: TrainerMemberRatingSummary;
}

interface TrainerShowcaseProps {
  trainers: TrainerProfile[];
  compact?: boolean;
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
  onRateTrainer,
  onChatTrainer,
  myRatings,
}: TrainerShowcaseProps) {
  if (!trainers || trainers.length === 0) return null;

  return (
    <div
      style={{
        display: 'grid',
        gridTemplateColumns: compact
          ? 'repeat(auto-fit, minmax(min(100%, 240px), 1fr))'
          : 'repeat(auto-fit, minmax(min(100%, 270px), 1fr))',
        gap: compact ? 16 : 20,
      }}
    >
      {trainers.map((trainer) => (
        <article
          key={trainer.id}
          className="panel panel-interactive"
          style={{
            overflow: 'hidden',
            display: 'flex',
            flexDirection: 'column',
          }}
        >
          <div
            style={{
              position: 'relative',
              height: compact ? 220 : 260,
              backgroundColor: 'var(--bg-surface)',
              overflow: 'hidden',
            }}
          >
            {trainer.photoUrl ? (
              <img
                src={trainer.photoUrl}
                alt={`${trainer.name} — ${trainer.designation}`}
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
                  fontSize: '2.2rem',
                  fontWeight: 700,
                  color: 'var(--accent)',
                  background: 'var(--accent-soft)',
                }}
              >
                {getInitials(trainer.name)}
              </div>
            )}
            <span
              className="badge badge-accent"
              style={{
                position: 'absolute',
                bottom: 12,
                left: 12,
                backdropFilter: 'blur(8px)',
              }}
            >
              <UserCheck size={12} />
              {trainer.designation}
            </span>
            {typeof trainer.trainerScore === 'number' && (
              <span
                className="badge badge-ok mono tabular"
                style={{
                  position: 'absolute',
                  top: 12,
                  right: 12,
                  backdropFilter: 'blur(8px)',
                }}
                title={`Trainer Performance Score: ${trainer.trainerScore}/100 (${trainer.trainerTier || 'Coach'})`}
              >
                <Star size={11} />
                {trainer.memberRating?.averageRating
                  ? `${trainer.memberRating.averageRating}/5 ★ (${trainer.memberRating.ratingCount})`
                  : `${trainer.trainerScore}/100`}
              </span>
            )}
          </div>

          <div
            style={{
              padding: compact ? 16 : 20,
              display: 'flex',
              flexDirection: 'column',
              gap: 8,
              flex: 1,
            }}
          >
            <div>
              <h3 style={{ fontSize: compact ? '1.05rem' : '1.15rem', fontWeight: 700 }}>
                {trainer.name}
              </h3>
              {trainer.specialty && (
                <div
                  style={{
                    fontSize: '0.82rem',
                    fontWeight: 600,
                    color: 'var(--accent)',
                    marginTop: 2,
                  }}
                >
                  {trainer.specialty}
                </div>
              )}
            </div>

            {trainer.shiftTiming && (
              <div
                className="mono tabular"
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 6,
                  fontSize: '0.76rem',
                  color: 'var(--text-secondary)',
                }}
              >
                <Clock size={12} color="var(--accent)" />
                <span>Timings: {trainer.shiftTiming}</span>
              </div>
            )}

            {trainer.experience && (
              <div
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 6,
                  fontSize: '0.78rem',
                  color: 'var(--text-secondary)',
                }}
              >
                <Award size={13} color="var(--accent)" />
                <span>{trainer.experience}</span>
              </div>
            )}

            {trainer.bio && (
              <p
                style={{
                  fontSize: '0.84rem',
                  color: 'var(--text-secondary)',
                  lineHeight: 1.5,
                  marginTop: 2,
                }}
              >
                {trainer.bio}
              </p>
            )}

            {(onRateTrainer || onChatTrainer) && (
              <div style={{ marginTop: 'auto', paddingTop: 8, display: 'flex', flexDirection: 'column', gap: 6 }}>
                {onChatTrainer && (
                  <button
                    type="button"
                    onClick={() => onChatTrainer(trainer)}
                    className="btn btn-primary btn-sm"
                    style={{ width: '100%' }}
                  >
                    <MessageSquare size={13} />
                    Chat In-App (Private)
                  </button>
                )}
                {onRateTrainer && (
                  <button
                    type="button"
                    onClick={() => onRateTrainer(trainer)}
                    className="btn btn-secondary btn-sm"
                    style={{ width: '100%' }}
                  >
                    <Star size={13} color="var(--accent)" />
                    {myRatings?.[trainer.id]
                      ? `Your Anonymous Score: ${myRatings[trainer.id].rating}/5 ★ (Edit)`
                      : 'Rate Coach Anonymously'}
                  </button>
                )}
              </div>
            )}
          </div>
        </article>
      ))}
    </div>
  );
}
