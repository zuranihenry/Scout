import { useCallback, useRef, useState } from 'react';
import type { TrackerId } from '../services/gazelle';

export interface Notice {
  key: number;
  text: string;
  error?: boolean;  // Nothing else on the screen shows what happened
  duration?: number;
  action?: { label: string; onPress: () => void };
  tracker?: TrackerId;  // The tracker that rejected its key
}

export type Notify = (text: string, opts?: Omit<Notice, 'key' | 'text'>) => void;

export function useNotice() {
  const [notice, setNotice] = useState<Notice | null>(null);
  const lastKey = useRef(0);

  const notify = useCallback<Notify>((text, opts) => {
    setNotice({ ...opts, text, key: ++lastKey.current });
  }, []);

  const clear = useCallback(() => setNotice(null), []);

  return { notice, notify, clear };
}
