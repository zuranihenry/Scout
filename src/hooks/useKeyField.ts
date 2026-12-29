import { useCallback, useEffect, useRef } from 'react';

/** Holds a key while it is typed. It is saved when editing ends, so a half-typed key is never used. */
export function useKeyField(saved: string, save: (value: string) => void) {
  const text = useRef(saved);
  const savedRef = useRef(saved);

  // Follow the saved value, which can load after the screen mounts
  useEffect(() => {
    savedRef.current = saved;
    text.current = saved;
  }, [saved]);

  const setText = useCallback((value: string) => {
    text.current = value;
  }, []);

  const commit = useCallback(() => {
    const value = text.current.trim();
    if (value === savedRef.current) return;
    savedRef.current = value;
    save(value);
  }, [save]);

  return { setText, commit };
}
