import React, { createContext, useCallback, useContext, useMemo, useRef } from 'react';
import { router } from 'expo-router';

type OnClose = (key: string | null) => void;

interface KeyScanContextValue {
  open: (onClose: OnClose) => void;
  close: (key: string | null) => void;
}

const KeyScanContext = createContext<KeyScanContextValue | null>(null);

export function KeyScanProvider({ children }: { children: React.ReactNode }) {
  const onCloseRef = useRef<OnClose | null>(null);

  const open = useCallback((onClose: OnClose) => {
    if (onCloseRef.current) return;
    onCloseRef.current = onClose;
    router.push('/key-scan');
  }, []);

  const close = useCallback((key: string | null) => {
    const onClose = onCloseRef.current;
    onCloseRef.current = null;
    onClose?.(key);
  }, []);

  const value = useMemo(() => ({ open, close }), [open, close]);

  return (
    <KeyScanContext.Provider value={value}>
      {children}
    </KeyScanContext.Provider>
  );
}

export function useKeyScanner() {
  const ctx = useContext(KeyScanContext);
  if (!ctx) throw new Error('useKeyScanner must be used within KeyScanProvider');
  return ctx;
}
