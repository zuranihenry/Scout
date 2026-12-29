import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { Platform } from 'react-native';
import { useSettings } from './SettingsContext';
import { TRACKERS, TrackerAuthError, TrackerForbiddenError, unblockTracker, type TrackerId } from '../services/gazelle';

export interface TrackerNotice {
  tracker: TrackerId;
  kind: 'rejected' | 'banned';
  retry?: () => void;
}

interface RedErrorContextValue {
  showRedError: (title: string, message: string) => void;
  reportTrackerError: (err: unknown, opts?: { retry?: () => void; quiet?: boolean }) => boolean;
  message: { title: string; text: string } | null;
  dismissMessage: () => void;
  notice: TrackerNotice | null;
  noticeSeq: number;  // Goes up each time the notice should be shown again
  retryNotice: () => void;
}

const RedErrorContext = createContext<RedErrorContextValue | null>(null);

export function useRedError() {
  const ctx = useContext(RedErrorContext);
  if (!ctx) throw new Error('useRedError must be used within RedErrorProvider');
  return ctx;
}

/** Why Scout stopped asking a tracker. */
export function noticeText({ tracker, kind }: TrackerNotice): string {
  const { name } = TRACKERS[tracker];
  if (kind === 'banned') return `Scout has stopped asking ${name}. Check your account on the site.`;
  const reason = tracker === 'red' ? `${name} answered 401 for this key.` : `${name} rejected this token.`;
  return `${reason} Scout has stopped asking ${name}.`;
}

export function RedErrorProvider({ children }: { children: React.ReactNode }) {
  const { settings } = useSettings();
  const [message, setMessage] = useState<{ title: string; text: string } | null>(null);
  const [{ notice, seq }, setCurrent] = useState<{ notice: TrackerNotice | null; seq: number }>({ notice: null, seq: 0 });

  const showRedError = useCallback((title: string, text: string) => setMessage({ title, text }), []);
  const dismissMessage = useCallback(() => setMessage(null), []);

  const clearNotice = useCallback((tracker: TrackerId) => {
    setCurrent((prev) => (prev.notice?.tracker === tracker ? { ...prev, notice: null } : prev));
  }, []);

  // A notice is about the key it was reported for
  useEffect(() => clearNotice('red'), [settings.redApiKey, clearNotice]);
  useEffect(() => clearNotice('ops'), [settings.opsApiKey, clearNotice]);

  const reportTrackerError = useCallback((err: unknown, { retry, quiet }: { retry?: () => void; quiet?: boolean } = {}) => {
    if (err instanceof TrackerAuthError) {
      const { tracker, banned } = err;
      setCurrent((prev) => ({
        notice: { tracker, kind: banned ? 'banned' : 'rejected', retry },
        seq: quiet && prev.notice?.tracker === tracker ? prev.seq : prev.seq + 1,
      }));
      return true;
    }
    if (err instanceof TrackerForbiddenError) {
      const { name } = TRACKERS[err.tracker];
      showRedError(Platform.OS === 'ios' ? `${name} Refused the Request` : `${name} refused the request`, err.message);
      return true;
    }
    return false;
  }, [showRedError]);

  const retryNotice = useCallback(() => {
    if (!notice) return;
    unblockTracker(notice.tracker);
    clearNotice(notice.tracker);
    notice.retry?.();
  }, [notice, clearNotice]);

  const value = useMemo(
    () => ({ showRedError, reportTrackerError, message, dismissMessage, notice, noticeSeq: seq, retryNotice }),
    [showRedError, reportTrackerError, message, dismissMessage, notice, seq, retryNotice],
  );

  return <RedErrorContext.Provider value={value}>{children}</RedErrorContext.Provider>;
}
