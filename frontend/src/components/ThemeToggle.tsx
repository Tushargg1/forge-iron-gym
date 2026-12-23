import { useEffect, useState } from 'react';
import { flushSync } from 'react-dom';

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
 * Magic UI Animated Theme Toggler (https://magicui.design/docs/components/animated-theme-toggler)
 * Single circular icon button that switches Light/Dark with a View Transitions API circular reveal.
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
          duration: 400,
          easing: 'ease-in-out',
          pseudoElement: '::view-transition-new(root)',
        }
      );
    })
    .catch(() => {
      // Theme already applied synchronously inside callback
    });
}

export default function ThemeToggle({ variant: _variant }: { variant?: 'button' | 'segmented' }) {
  const [theme, setTheme] = useState<Theme>(() => getInitialTheme());

  useEffect(() => {
    applyTheme(theme);
  }, [theme]);

  const nextTheme: Theme = theme === 'light' ? 'dark' : 'light';

  const handleToggle = (e: React.MouseEvent<HTMLButtonElement>) => {
    runAnimatedThemeTransition(nextTheme, e.currentTarget, setTheme);
  };

  const isDark = theme === 'dark';

  return (
    <button
      type="button"
      role="switch"
      aria-checked={isDark}
      onClick={handleToggle}
      aria-label={`Switch to ${nextTheme} theme`}
      title={`Switch to ${nextTheme} theme`}
      className={`uiverse-theme-switch${isDark ? ' is-dark' : ''}`}
    >
      <span className="uiverse-theme-toggle" aria-hidden="true" />
      <span className="uiverse-theme-names" aria-hidden="true">
        <span className="uiverse-theme-light">Light</span>
        <span className="uiverse-theme-dark">Dark</span>
      </span>
    </button>
  );
}
