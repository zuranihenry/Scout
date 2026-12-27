import { createContext, useCallback, useContext } from 'react';
import { useFocusEffect } from 'expo-router';

export const TabBarHidden = createContext<(hidden: boolean) => void>(() => {});

export function useTabBarHidden(hidden: boolean): void {
  const setHidden = useContext(TabBarHidden);

  useFocusEffect(
    useCallback(() => {
      setHidden(hidden);
      return () => setHidden(false);
    }, [setHidden, hidden]),
  );
}
