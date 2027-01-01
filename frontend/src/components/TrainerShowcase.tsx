import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Award, ChevronLeft, ChevronRight, MessageSquare, Star } from 'lucide-react';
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
        style={{
          padding: '12px 14px',
          display: 'flex',
          flexDirection: 'column',
          gap: 10,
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
  const trackRef = useRef<HTMLDivElement>(null);
  const dragRef = useRef<{ active: boolean; startX: number; scrollLeft: number; moved: boolean }>({
    active: false,
    startX: 0,
    scrollLeft: 0,
    moved: false,
  });
  const [dragging, setDragging] = useState(false);
  const [canScroll, setCanScroll] = useState({ left: false, right: false });

  const updateScrollState = () => {
    const el = trackRef.current;
    if (!el) return;
    setCanScroll({
      left: el.scrollLeft > 4,
      right: el.scrollLeft + el.clientWidth < el.scrollWidth - 4,
    });
  };

  useEffect(() => {
    if (!horizontal) return;
    updateScrollState();
    window.addEventListener('resize', updateScrollState);
    return () => window.removeEventListener('resize', updateScrollState);
  }, [horizontal, trainers?.length]);

  if (!trainers || trainers.length === 0) return null;

  const scrollByAmount = (delta: number) => {
    trackRef.current?.scrollBy({ left: delta, behavior: 'smooth' });
  };

  if (!horizontal) {
    return (
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: compact
            ? 'repeat(auto-fit, minmax(min(100%, 280px), 1fr))'
            : 'repeat(auto-fit, minmax(min(100%, 310px), 1fr))',
          gap: compact ? 16 : 22,
        }}
      >
        {trainers.map((trainer) => (
          <TrainerLanyardItem
            key={trainer.id}
            trainer={trainer}
            horizontal={false}
            onRateTrainer={onRateTrainer}
            onChatTrainer={onChatTrainer}
            myRating={myRatings?.[trainer.id]}
          />
        ))}
        {endAction}
      </div>
    );
  }

  return (
    <div style={{ position: 'relative', display: 'flex', flexDirection: 'column', gap: 12 }}>
      {(canScroll.left || canScroll.right) && (
        <div style={{ display: 'flex', justifyContent: 'flex-end', alignItems: 'center', gap: 8 }}>
          <button
            type="button"
            aria-label="Scroll trainers left"
            disabled={!canScroll.left}
            onClick={() => scrollByAmount(-360)}
            style={{
              width: 36,
              height: 36,
              borderRadius: '50%',
              display: 'grid',
              placeItems: 'center',
              padding: 0,
              cursor: canScroll.left ? 'pointer' : 'default',
              backgroundColor: canScroll.left ? 'var(--accent)' : 'rgba(255, 255, 255, 0.08)',
              border: `1px solid ${canScroll.left ? 'var(--accent)' : 'rgba(255, 255, 255, 0.16)'}`,
              color: canScroll.left ? '#ffffff' : 'rgba(150, 150, 160, 0.6)',
              boxShadow: canScroll.left ? '0 4px 14px rgba(234, 0, 41, 0.35)' : 'none',
              opacity: canScroll.left ? 1 : 0.55,
              transition: 'all 180ms ease',
            }}
          >
            <ChevronLeft size={18} />
          </button>
          <button
            type="button"
            aria-label="Scroll trainers right"
            disabled={!canScroll.right}
            onClick={() => scrollByAmount(360)}
            style={{
              width: 36,
              height: 36,
              borderRadius: '50%',
              display: 'grid',
              placeItems: 'center',
              padding: 0,
              cursor: canScroll.right ? 'pointer' : 'default',
              backgroundColor: canScroll.right ? 'var(--accent)' : 'rgba(255, 255, 255, 0.08)',
              border: `1px solid ${canScroll.right ? 'var(--accent)' : 'rgba(255, 255, 255, 0.16)'}`,
              color: canScroll.right ? '#ffffff' : 'rgba(150, 150, 160, 0.6)',
              boxShadow: canScroll.right ? '0 4px 14px rgba(234, 0, 41, 0.35)' : 'none',
              opacity: canScroll.right ? 1 : 0.55,
              transition: 'all 180ms ease',
            }}
          >
            <ChevronRight size={18} />
          </button>
        </div>
      )}

      <div
        ref={trackRef}
        onScroll={updateScrollState}
        onMouseDown={(e) => {
          const target = e.target as HTMLElement;
          if (target.closest('canvas, button, a, input, select, textarea')) return;
          const el = trackRef.current;
          if (!el) return;
          dragRef.current = {
            active: true,
            startX: e.pageX,
            scrollLeft: el.scrollLeft,
            moved: false,
          };
          setDragging(true);
        }}
        onMouseMove={(e) => {
          if (!dragRef.current.active || !trackRef.current) return;
          const dx = e.pageX - dragRef.current.startX;
          if (Math.abs(dx) > 4) dragRef.current.moved = true;
          trackRef.current.scrollLeft = dragRef.current.scrollLeft - dx;
        }}
        onMouseUp={() => {
          dragRef.current.active = false;
          setDragging(false);
        }}
        onMouseLeave={() => {
          dragRef.current.active = false;
          setDragging(false);
        }}
        style={{
          display: 'flex',
          gap: compact ? 14 : 18,
          overflowX: 'auto',
          scrollSnapType: dragging ? 'none' : 'x mandatory',
          WebkitOverflowScrolling: 'touch',
          paddingBottom: 10,
          alignItems: 'stretch',
          cursor: dragging ? 'grabbing' : 'grab',
          userSelect: dragging ? 'none' : 'auto',
          scrollbarWidth: 'thin',
        }}
      >
        {trainers.map((trainer) => (
          <TrainerLanyardItem
            key={trainer.id}
            trainer={trainer}
            horizontal
            onRateTrainer={onRateTrainer}
            onChatTrainer={onChatTrainer}
            myRating={myRatings?.[trainer.id]}
          />
        ))}
        {endAction}
      </div>
    </div>
  );
}
