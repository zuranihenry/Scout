import { useCallback, useRef, useState } from 'react';
import { Platform } from 'react-native';
import * as Haptics from 'expo-haptics';
import type { Album } from '../types';

const NONE: Set<string> = new Set();

export function useSelection(visible: Album[], canEnter: () => boolean) {
  const [selected, setSelected] = useState<Set<string> | null>(null);
  // A memoized row can keep an old onLongPress, so enter reads this from a ref
  const canEnterRef = useRef(canEnter);
  canEnterRef.current = canEnter;

  const enter = useCallback((id?: string) => {
    if (!canEnterRef.current()) return;
    if (Platform.OS === 'android') Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    setSelected(new Set(id ? [id] : []));
  }, []);

  // Deselecting the last one ends the selection
  const toggle = useCallback((id: string) => {
    setSelected((prev) => {
      const next = new Set(prev);
      if (!next.delete(id)) next.add(id);
      return next.size > 0 ? next : null;
    });
  }, []);

  const exit = useCallback(() => setSelected(null), []);

  const selectWhere = useCallback((test: (album: Album) => boolean) => {
    const ids = visible.filter(test).map((a) => a.id);
    if (ids.length > 0) setSelected(new Set(ids));
    return ids.length;
  }, [visible]);

  const selectAll = useCallback(() => {
    selectWhere(() => true);
  }, [selectWhere]);

  const ids = selected ?? NONE;
  return { active: selected !== null, ids, count: ids.size, enter, toggle, exit, selectAll, selectWhere };
}
