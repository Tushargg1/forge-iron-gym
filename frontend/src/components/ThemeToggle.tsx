import { useEffect, useState } from 'react';
import { flushSync } from 'react-dom';
import { Moon, Sun } from 'lucide-react';

export type Theme = 'light' | 'dark';

export function getInitialTheme(): Theme {
  const saved = localStorage.getItem('forge_theme');
  if (saved === 'dark' || saved === 'light') return saved;
  return 'light';
}

export function applyTheme(theme: Theme) {
  document.documentElement.setAttribute('data-theme', theme);
  localStorage.setItem('forge_theme', theme);
}

/**
 * Magic UI-style Animated Theme Toggler using the View Transitions API.
 * Expands a smooth circular clip-path reveal from the clicked button's center.
 */
function runAnimatedThemeTransition(
  nextTheme: Theme,
  sourceEl: HTMLElement | null,
  commitTheme: (t: Theme) => void
) {
  const prefersReduced =
    typeof window !== 'undefined' &&
    window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  const startViewTransition = (document as any).startViewTransition;

  if (!startViewTransition || !sourceEl || prefersReduced) {
    applyTheme(nextTheme);
    commitTheme(nextTheme);
    return;
  }

  const transition = startViewTransition.call(document, () => {
    flushSync(() => {
      applyTheme(nextTheme);
      commitTheme(nextTheme);
    });
  });

  transition.ready
    .then(() => {
      const { top, left, width, height } = sourceEl.getBoundingClientRect();
      const x = left + width / 2;
      const y = top + height / 2;
      const maxRadius = Math.hypot(
        Math.max(x, window.innerWidth - x),
        Math.max(y, window.innerHeight - y)
      );

      document.documentElement.animate(
        {
          clipPath: [
            `circle(0px at ${x}px ${y}px)`,
            `circle(${maxRadius}px at ${x}px ${y}px)`,
          ],
        },
        {
          duration: 420,
          easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
          pseudoElement: '::view-transition-new(root)',
        }
      );
    })
    .catch(() => {
      // Fallback already applied inside callback
    });
}

export default function ThemeToggle({ variant = 'button' }: { variant?: 'button' | 'segmented' }) {
  const [theme, setTheme] = useState<Theme>(() => getInitialTheme());

  useEffect(() => {
    applyTheme(theme);
  }, [theme]);

  const nextTheme: Theme = theme === 'light' ? 'dark' : 'light';

  const handleToggle = (target: Theme, e: React.MouseEvent<HTMLButtonElement>) => {
    if (target === theme) return;
    runAnimatedThemeTransition(target, e.currentTarget, setTheme);
  };

  if (variant === 'segmented') {
    return (
      <div
        role="group"
        aria-label="Color theme"
        style={{
          display: 'grid',
          gridTemplateColumns: '1fr 1fr',
          gap: 4,
          padding: 4,
          borderRadius: 'var(--radius-sm)',
          backgroundColor: 'var(--bg-canvas)',
          border: '1px solid var(--border-subtle)',
        }}
      >
        {(
          [
            ['light', 'Light', Sun],
            ['dark', 'Dark', Moon],
          ] as const
        ).map(([mode, label, Icon]) => {
          const active = theme === mode;
          return (
            <button
              key={mode}
              type="button"
              onClick={(e) => handleToggle(mode, e)}
              aria-pressed={active}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 6,
                minHeight: 32,
                borderRadius: 'var(--radius-sm)',
                border: active ? '1px solid var(--border-strong)' : '1px solid transparent',
                backgroundColor: active ? 'var(--bg-elevated)' : 'transparent',
                color: active ? 'var(--text-primary)' : 'var(--text-secondary)',
                fontWeight: active ? 700 : 500,
                fontSize: '0.8rem',
                boxShadow: active ? '0 1px 4px rgba(0,0,0,0.08)' : 'none',
                transition: 'all 160ms var(--ease-out)',
              }}
            >
              <Icon size={14} color={active ? 'var(--accent)' : undefined} />
              <span>{label}</span>
            </button>
          );
        })}
      </div>
    );
  }

  return (
    <button
      type="button"
      onClick={(e) => handleToggle(nextTheme, e)}
      className="btn btn-secondary btn-sm"
      aria-label={`Switch to ${nextTheme} theme`}
      title={`Switch to ${nextTheme} theme`}
    >
      {theme === 'light' ? <Moon size={15} /> : <Sun size={15} />}
      <span>{theme === 'light' ? 'Dark' : 'Light'}</span>
    </button>
  );
}
