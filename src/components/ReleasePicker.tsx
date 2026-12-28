import { useEffect, useRef } from 'react';
import type { DiscogsSearchResult, DiscogsReleaseDetail } from '../types';
import { usePressing } from '../context/PressingContext';

interface ReleasePickerProps {
  visible: boolean;
  candidates: DiscogsSearchResult[];
  coverMap?: Map<number, string>;
  currentId?: number;
  loading?: boolean;
  error: string | null;
  errorRemovable: boolean;
  onErrorDismiss: () => void;
  onSelect: (result: DiscogsSearchResult, detail?: DiscogsReleaseDetail) => void;
  onUnsure?: (result: DiscogsSearchResult, detail?: DiscogsReleaseDetail) => void;
  onDismiss: () => void;
}

/** Shows the pressing picker screen for as long as it is visible. */
export default function ReleasePicker(props: ReleasePickerProps) {
  const { visible, candidates, coverMap, currentId, loading = false, error, errorRemovable } = props;
  const { open, update, close } = usePressing();
  const idRef = useRef(0);
  // The session keeps its callbacks, so they read the current props from here
  const propsRef = useRef(props);
  propsRef.current = props;

  useEffect(() => {
    if (!visible) return;
    const id = open({
      candidates,
      coverMap,
      currentId,
      loading,
      error,
      errorRemovable,
      onSelect: (result, detail) => propsRef.current.onSelect(result, detail),
      onUnsure: propsRef.current.onUnsure && ((result, detail) => propsRef.current.onUnsure?.(result, detail)),
      onErrorDismiss: () => propsRef.current.onErrorDismiss(),
      onDismiss: () => propsRef.current.onDismiss(),
    });
    idRef.current = id;
    return () => close(id);
  }, [visible]);

  useEffect(() => {
    if (visible) update(idRef.current, { candidates, coverMap, currentId, loading, error, errorRemovable });
  }, [visible, candidates, coverMap, currentId, loading, error, errorRemovable]);

  return null;
}
