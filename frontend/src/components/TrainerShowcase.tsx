import { useMemo, useState, type ReactNode } from 'react';
import { Award, MessageSquare, Star } from 'lucide-react';
import LanyardCard from './LanyardCard';
import { generateTrainerBackImage } from '../utils/trainerCardCanvas';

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

function TrainerLanyardItem({
  trainer,
  horizontal,
  onRateTrainer,
  onChatTrainer,
  myRating,
}: {
  trainer: TrainerProfile;
  horizontal: boolean;
  onRateTrainer?: (trainer: TrainerProfile) => void;
  onChatTrainer?: (trainer: TrainerProfile) => void;
  myRating?: { rating: number; comment?: string };
}) {
  const [badgesOpen, setBadgesOpen] = useState(false);

  const backImage = useMemo(() => generateTrainerBackImage(trainer), [trainer]);

  return (
    <LanyardCard
      frontImage={trainer.photoUrl}
      backImage={backImage}
      label="FORGE & IRON"
      style={
        horizontal
          ? {
              flex: '0 0 min(82vw, 330px)',
              scrollSnapAlign: 'start',
            }
          : undefined
      }
    >
      {/* Compact Name / Role Caption + Actions (details live on the back of the 3D badge) */}
      <div
        className="panel"
        style={{
          padding: '10px 12px',
          display: 'flex',
          flexDirection: 'column',
          gap: 8,
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
          <div style={{ minWidth: 0 }}>
            <div style={{ fontWeight: 700, fontSize: '0.96rem', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
              {trainer.name}
            </div>
            <div style={{ fontSize: '0.74rem', color: 'var(--text-secondary)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
              {trainer.designation}
            </div>
          </div>
          {typeof trainer.awardedBadgesCount === 'number' && trainer.awardedBadgesCount > 0 && (
            <button
              type="button"
              onClick={() => setBadgesOpen((v) => !v)}
              className="badge badge-neutral"
              style={{ border: '1px solid var(--border-subtle)', cursor: 'pointer', flexShrink: 0 }}
            >
              <Award size={12} color="var(--accent)" />
              {trainer.awardedBadgesCount}
            </button>
          )}
        </div>

        {badgesOpen && (trainer.awardedBadges?.length ?? 0) > 0 && (
          <div
            style={{
              padding: '8px 10px',
              borderRadius: 'var(--radius-sm)',
              backgroundColor: 'var(--bg-surface)',
              border: '1px solid var(--border-subtle)',
              display: 'flex',
              flexDirection: 'column',
              gap: 4,
              fontSize: '0.74rem',
            }}
          >
            {trainer.awardedBadges!.map((b) => (
              <div key={b.id} style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
                <span>
                  <strong>{b.label}</strong> → {b.memberName}
                </span>
                <span className="mono" style={{ color: 'var(--text-muted)', whiteSpace: 'nowrap' }}>
                  {b.awardedDate}
                </span>
              </div>
            ))}
          </div>
        )}

        {(onChatTrainer || onRateTrainer) && (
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
                {myRating ? `Rated ${myRating.rating}/5 ★` : 'Rate Coach'}
              </button>
            )}
          </div>
        )}
      </div>
    </LanyardCard>
  );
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
                ? 'repeat(auto-fit, minmax(min(100%, 280px), 1fr))'
                : 'repeat(auto-fit, minmax(min(100%, 310px), 1fr))',
              gap: compact ? 16 : 22,
            }
      }
    >
      {trainers.map((trainer) => (
        <TrainerLanyardItem
          key={trainer.id}
          trainer={trainer}
          horizontal={horizontal}
          onRateTrainer={onRateTrainer}
          onChatTrainer={onChatTrainer}
          myRating={myRatings?.[trainer.id]}
        />
      ))}
      {endAction}
    </div>
  );
}
