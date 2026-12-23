import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Folder, { type FolderEntry } from './official/Folder';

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
  const navigate = useNavigate();
  const [folderOpen, setFolderOpen] = useState(true);
  const [folderSize, setFolderSize] = useState(() => {
    if (typeof window === 'undefined') return 1.05;
    if (window.innerWidth < 430) return 0.68;
    if (window.innerWidth < 640) return 0.82;
    return 1.1;
  });

  useEffect(() => {
    const onResize = () => {
      if (window.innerWidth < 430) setFolderSize(0.68);
      else if (window.innerWidth < 640) setFolderSize(0.82);
      else setFolderSize(1.1);
    };
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  const folderItems: FolderEntry[] = useMemo(
    () =>
      plans.map((plan, idx) => {
        const isPopular = idx === 1;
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
                background: isPopular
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
                    opacity: 0.82,
                  }}
                >
                  {isPopular ? 'Popular' : `Tier ${idx + 1}`}
                </span>
                <span
                  style={{
                    fontSize: '0.82rem',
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
                  style={{ fontSize: '1rem', fontWeight: 800, lineHeight: 1 }}
                >
                  ₹{plan.price.toLocaleString('en-IN')}
                </div>
                <div style={{ fontSize: '0.6rem', opacity: 0.78, marginTop: 3 }}>
                  {plan.durationDays} days
                </div>
              </div>
            </div>
          ),
        };
      }),
    [plans]
  );

  if (loading) {
    return (
      <div
        className={darkSurface ? 'obsidian-card' : 'panel'}
        style={{ padding: 28, display: 'flex', flexDirection: 'column', gap: 14, maxWidth: 420, margin: '0 auto' }}
      >
        <div className="skeleton" style={{ height: 22, width: '55%', backgroundColor: 'rgba(255,255,255,0.08)' }} />
        <div className="skeleton" style={{ height: 120, width: '100%', backgroundColor: 'rgba(255,255,255,0.08)' }} />
      </div>
    );
  }

  if (!plans.length) return null;

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        minHeight: folderSize < 0.8 ? 270 : 340,
        padding: '64px 8px 24px',
        overflow: 'visible',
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
        size={folderSize}
        open={folderOpen}
        onOpenChange={setFolderOpen}
        onItemClick={(_item, idx) => {
          const picked = plans[idx];
          if (picked) {
            navigate(`/plans?plan=${encodeURIComponent(picked.name)}`);
          }
        }}
        peek
        closeOnOutsideClick={false}
        theme={darkSurface ? 'dark' : 'light'}
      />
      <span
        className="mono"
        style={{
          marginTop: 28,
          fontSize: '0.72rem',
          letterSpacing: '0.06em',
          color: darkSurface ? 'var(--text-muted-on-obsidian)' : 'var(--text-muted)',
          textAlign: 'center',
        }}
      >
        {folderOpen ? 'Click any plan sheet to open Fees & Plans' : 'Tap the folder to view all plans'}
      </span>
    </div>
  );
}
