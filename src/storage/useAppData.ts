import { useCallback, useState } from 'preact/hooks';
import type { AppData } from '../domain/types';
import { loadData, saveData } from './store';

export type Update = (fn: (d: AppData) => AppData) => void;

/** App state backed by localStorage: every update is saved immediately. */
export function useAppData(): [AppData, Update] {
  const [data, setData] = useState<AppData>(() => loadData());
  const update = useCallback<Update>((fn) => {
    setData((prev) => {
      const next = fn(prev);
      if (next !== prev) saveData(next);
      return next;
    });
  }, []);
  return [data, update];
}
