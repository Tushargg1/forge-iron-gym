import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Check } from 'lucide-react';
import Folder, { type FolderEntry } from './official/Folder';
import PixelCard from './PixelCard';

export interface GymPlan {
  name: string;
  price: number;
  durationDays: number;
  perks: string[];
}

interface MembershipPlansFolderProps {
  plans: GymPlan[];
  loading?: boolean;
  darkSurface?: boolean;
}

export default function MembershipPlansFolder({
  plans,
  loading = false,
  darkSurface = true,
}: MembershipPlansFolderProps) {
  const defaultIdx = plans.length > 1 ? 1 : 0;
  const [selectedIdx, setSelectedIdx] = useState(defaultIdx);
  const [folderOpen, setFolderOpen] = useState(true);

  const safeIdx = plans.length === 0 ? 0 : Math.min(selectedIdx, plans.length - 1);
  const activePlan = plans[safeIdx];

  const folderItems: FolderEntry[] = useMemo(
    () =>
      plans.map((plan, idx) => {
        const isCurrent = idx === safeIdx;
        return {
          title: plan.name,
          description: `₹${plan.price.toLocaleString('en-IN')} / ${plan.durationDays}d`,
          content: (
            <div
              style={{
                width: '100%',
                height: '100%',
                padding: '12px 10px',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                background: isCurrent
                  ? 'linear-gradient(155deg, #ea0029 0%, #8a001a 100%)'
                  : 'linear-gradient(155deg, #25252d 0%, #141418 100%)',
                color: '#f5f2eb',
                fontFamily: 'var(--font-sans)',
                boxSizing: 'border-box',
              }}
            >
              <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                <span
                  style={{
                    fontSize: '0.58rem',
                    fontWeight: 700,
                    textTransform: 'uppercase',
                    letterSpacing: '0.08em',
                    opacity: 0.78,
                  }}
                >
                  {idx === 1 ? 'Popular' : `Tier ${idx + 1}`}
                </span>
                <span
                  style={{
                    fontSize: '0.78rem',
                    fontWeight: 800,
                    lineHeight: 1.15,
                  }}
                >
                  {plan.name}
                </span>
              </div>

              <div>
                <div
                  className="mono tabular"
                  style={{ fontSize: '0.96rem', fontWeight: 800, lineHeight: 1 }}
                >
                  ₹{plan.price.toLocaleString('en-IN')}
                </div>
                <div style={{ fontSize: '0.58rem', opacity: 0.75, marginTop: 3 }}>
                  {plan.durationDays} days
                </div>
              </div>
            </div>
          ),
        };
      }),
    [plans, safeIdx]
  );

  if (loading) {
    return (
      <div
        className={darkSurface ? 'obsidian-card' : 'panel'}
        style={{ padding: 28, display: 'flex', flexDirection: 'column', gap: 14, maxWidth: 480 }}
      >
        <div className="skeleton" style={{ height: 22, width: '55%', backgroundColor: 'rgba(255,255,255,0.08)' }} />
        <div className="skeleton" style={{ height: 38, width: '40%', backgroundColor: 'rgba(255,255,255,0.08)' }} />
        <div className="skeleton" style={{ height: 90, width: '100%', backgroundColor: 'rgba(255,255,255,0.08)' }} />
      </div>
    );
  }

  if (!plans.length) return null;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 26 }}>
      {/* Quick Plan Pills (no horizontal scroll — clean wrapping) */}
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
        {plans.map((plan, idx) => {
          const isCurrent = idx === safeIdx;
          return (
            <button
              key={plan.name}
              type="button"
              onClick={() => {
                setSelectedIdx(idx);
                setFolderOpen(true);
              }}
              className={`btn btn-sm ${isCurrent ? 'btn-primary' : 'btn-secondary'}`}
              style={
                darkSurface && !isCurrent
                  ? {
                      backgroundColor: 'rgba(255,255,255,0.06)',
                      borderColor: 'rgba(255,255,255,0.16)',
                      color: 'var(--text-on-obsidian)',
                    }
                  : undefined
              }
            >
              <span>{plan.name}</span>
              <span className="mono tabular" style={{ opacity: 0.82, fontSize: '0.76rem' }}>
                ₹{plan.price.toLocaleString('en-IN')}
              </span>
            </button>
          );
        })}
      </div>

      {/* Folder + Active Plan Detail */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 310px), 1fr))',
          gap: 32,
          alignItems: 'center',
        }}
      >
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            minHeight: 330,
            padding: '54px 16px 26px',
            borderRadius: 'var(--radius-lg)',
            background: darkSurface
              ? 'radial-gradient(ellipse 80% 70% at 50% 55%, rgba(234, 0, 41, 0.16), rgba(255, 255, 255, 0.02) 72%)'
              : 'radial-gradient(ellipse 80% 70% at 50% 55%, rgba(234, 0, 41, 0.1), rgba(0, 0, 0, 0.03) 72%)',
            border: darkSurface ? '1px solid rgba(245, 242, 235, 0.1)' : '1px solid var(--border-subtle)',
          }}
        >
          <Folder
            items={folderItems}
            label="Plans"
            mode="flap"
            variant="matte"
            color="#ea0029"
            paperColor="#1a1a22"
            layout="spread"
            size={1.2}
            open={folderOpen}
            onOpenChange={setFolderOpen}
            onItemClick={(_item, idx) => {
              setSelectedIdx(idx);
            }}
            peek
            closeOnOutsideClick={false}
            theme={darkSurface ? 'dark' : 'light'}
          />
          <span
            className="mono"
            style={{
              marginTop: 22,
              fontSize: '0.72rem',
              letterSpacing: '0.06em',
              color: darkSurface ? 'var(--text-muted-on-obsidian)' : 'var(--text-muted)',
              textAlign: 'center',
            }}
          >
            {folderOpen ? 'Click any sheet to preview plan details' : 'Tap the folder to open membership plans'}
          </span>
        </div>

        {activePlan && (
          <PixelCard
            key={activePlan.name}
            variant="crimson"
            active
            className={darkSurface ? 'obsidian-card panel-interactive' : 'panel panel-interactive'}
            style={{
              padding: 28,
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
              gap: 20,
              borderColor: 'var(--accent)',
              boxShadow: '0 0 0 1px var(--accent), 0 0 32px rgba(234, 0, 41, 0.22), var(--shadow-elevated)',
              backgroundColor: darkSurface ? '#111114' : '#141418',
              color: '#f5f2eb',
            }}
          >
            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                <h3 style={{ fontSize: '1.35rem', fontWeight: 700, color: '#f5f2eb' }}>
                  {activePlan.name}
                </h3>
                {safeIdx === 1 && <span className="badge badge-accent">Popular</span>}
              </div>

              <div style={{ display: 'flex', alignItems: 'baseline', gap: 8 }}>
                <span className="mono tabular" style={{ fontSize: '2.5rem', fontWeight: 800, color: '#f5f2eb', lineHeight: 1 }}>
                  ₹{activePlan.price.toLocaleString('en-IN')}
                </span>
                <span style={{ color: 'rgba(245, 242, 235, 0.68)', fontSize: '0.9rem' }}>
                  / {activePlan.durationDays} days
                </span>
              </div>

              <ul
                style={{
                  listStyle: 'none',
                  padding: 0,
                  margin: '4px 0 0',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 10,
                }}
              >
                {activePlan.perks.map((perk) => (
                  <li
                    key={perk}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 10,
                      fontSize: '0.92rem',
                      color: 'rgba(245, 242, 235, 0.86)',
                    }}
                  >
                    <Check size={16} color="#34d399" style={{ flexShrink: 0 }} />
                    <span>{perk}</span>
                  </li>
                ))}
              </ul>
            </div>

            <Link
              to={`/login?mode=register&plan=${encodeURIComponent(activePlan.name)}`}
              className="btn btn-primary"
              style={{ width: '100%' }}
            >
              Start {activePlan.name}
              <ArrowRight size={16} />
            </Link>
          </PixelCard>
        )}
      </div>
    </div>
  );
}
