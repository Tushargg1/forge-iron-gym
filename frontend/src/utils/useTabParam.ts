import { useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';

export function useTabParam<T extends string>(
  validTabs: readonly T[],
  defaultTab: T
): [T, (next: T) => void] {
  const [searchParams, setSearchParams] = useSearchParams();
  const raw = searchParams.get('tab') as T | null;
  const current: T = raw && validTabs.includes(raw) ? raw : defaultTab;

  const setTab = useCallback(
    (next: T) => {
      setSearchParams(
        (prev) => {
          const updated = new URLSearchParams(prev);
          updated.set('tab', next);
          return updated;
        },
        { replace: true }
      );
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [setSearchParams]
  );

  return [current, setTab];
}
