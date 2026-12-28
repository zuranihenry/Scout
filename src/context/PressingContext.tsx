import React, { createContext, useCallback, useContext, useMemo, useRef, useState } from 'react';
import { router } from 'expo-router';
import type { DiscogsSearchResult, DiscogsReleaseDetail } from '../types';

export interface PressingSession {
  candidates: DiscogsSearchResult[];
  coverMap?: Map<number, string>;
  currentId?: number;
  loading: boolean;
  error: string | null;
  errorRemovable: boolean;
  onSelect: (result: DiscogsSearchResult, detail?: DiscogsReleaseDetail) => void;
  onUnsure?: (result: DiscogsSearchResult, detail?: DiscogsReleaseDetail) => void;
  onErrorDismiss: () => void;
  onDismiss: () => void;
}

interface PressingContextValue {
  session: PressingSession | null;
  open: (session: PressingSession) => number;
  update: (id: number, changes: Partial<PressingSession>) => void;
  close: (id: number) => void;
  details: React.RefObject<Map<number, DiscogsReleaseDetail | null>>;
}

const PressingContext = createContext<PressingContextValue | null>(null);

export function PressingProvider({ children }: { children: React.ReactNode }) {
  const [current, setCurrent] = useState<{ id: number; session: PressingSession } | null>(null);
  const lastId = useRef(0);
  // Release details fetched while choosing, kept for later sessions
  const details = useRef(new Map<number, DiscogsReleaseDetail | null>());

  const open = useCallback((session: PressingSession) => {
    const id = ++lastId.current;
    setCurrent({ id, session });
    router.push('/pressing');
    return id;
  }, []);

  // Several screens open the picker, so a stale id must not touch someone else's session
  const update = useCallback((id: number, changes: Partial<PressingSession>) => {
    setCurrent((prev) => {
      if (prev?.id !== id) return prev;
      const keys = Object.keys(changes) as (keyof PressingSession)[];
      if (keys.every((key) => Object.is(prev.session[key], changes[key]))) return prev;
      return { id, session: { ...prev.session, ...changes } };
    });
  }, []);

  const close = useCallback((id: number) => {
    setCurrent((prev) => (prev?.id === id ? null : prev));
  }, []);

  const session = current?.session ?? null;
  const value = useMemo(() => ({ session, open, update, close, details }), [session, open, update, close]);

  return (
    <PressingContext.Provider value={value}>
      {children}
    </PressingContext.Provider>
  );
}

export function usePressing() {
  const ctx = useContext(PressingContext);
  if (!ctx) throw new Error('usePressing must be used within PressingProvider');
  return ctx;
}
