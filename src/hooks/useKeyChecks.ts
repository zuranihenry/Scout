import { useCallback, useRef, useState } from 'react';
import { checkToken } from '../services/discogs';
import { checkApiKey, type KeyCheck } from '../services/gazelle';

export type KeyName = 'discogsToken' | 'redApiKey' | 'opsApiKey';

type KeyState = KeyCheck | 'checking';

export const KEY_CHECK_TEXT: Record<KeyState, string> = {
  checking: 'Checking…',
  ok: 'Works',
  rejected: 'Rejected',
  forbidden: 'Missing permission',
  failed: 'Could not check',
};

/** Asks each service once whether it accepts a key that was just saved. */
export function useKeyChecks() {
  const [checks, setChecks] = useState<Partial<Record<KeyName, KeyState>>>({});
  const latest = useRef<Partial<Record<KeyName, string>>>({});

  const check = useCallback((name: KeyName, value: string) => {
    const key = value.trim();
    latest.current[name] = key;
    if (!key) {
      setChecks((prev) => ({ ...prev, [name]: undefined }));
      return;
    }
    setChecks((prev) => ({ ...prev, [name]: 'checking' }));
    const answer = name === 'discogsToken' ? checkToken(key) : checkApiKey(name === 'redApiKey' ? 'red' : 'ops', key);
    answer.then((result) => {
      if (latest.current[name] === key) setChecks((prev) => ({ ...prev, [name]: result }));
    });
  }, []);

  return { checks, check };
}
