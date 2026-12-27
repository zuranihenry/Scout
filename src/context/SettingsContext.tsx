import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import type { Settings, ThemeMode } from '../types';
import { loadSettings, saveSettings } from '../services/storage';

interface SettingsContextValue {
  settings: Settings;
  updateToken: (token: string) => void;
  updateThemeMode: (mode: ThemeMode) => void;
  updateSystemColors: (value: boolean) => void;
  updateRedApiKey: (key: string) => void;
  updateOpsApiKey: (key: string) => void;
  setFrogMode: (enabled: boolean) => void;
  isLoading: boolean;
}

const SettingsContext = createContext<SettingsContextValue | null>(null);

export function SettingsProvider({ children }: { children: React.ReactNode }) {
  const [settings, setSettings] = useState<Settings>({ discogsToken: '', themeMode: 'system', redApiKey: '', opsApiKey: '', frogModeActive: false, frogModeFound: false, systemColors: true });
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    loadSettings().then((data) => {
      setSettings(data);
      setIsLoading(false);
    });
  }, []);

  const updateToken = useCallback((token: string) => {
    setSettings((prev) => {
      const next = { ...prev, discogsToken: token } as Settings;
      saveSettings(next);
      return next;
    });
  }, []);

  const updateThemeMode = useCallback((mode: ThemeMode) => {
    setSettings((prev) => {
      const next = { ...prev, themeMode: mode } as Settings;
      saveSettings(next);
      return next;
    });
  }, []);

  const updateSystemColors = useCallback((value: boolean) => {
    setSettings((prev) => {
      const next = { ...prev, systemColors: value } as Settings;
      saveSettings(next);
      return next;
    });
  }, []);

  const updateRedApiKey = useCallback((key: string) => {
    setSettings((prev) => {
      const next = { ...prev, redApiKey: key } as Settings;
      saveSettings(next);
      return next;
    });
  }, []);

  const updateOpsApiKey = useCallback((key: string) => {
    setSettings((prev) => {
      const next = { ...prev, opsApiKey: key } as Settings;
      saveSettings(next);
      return next;
    });
  }, []);

  const setFrogMode = useCallback((enabled: boolean) => {
    setSettings((prev) => {
      const next = { ...prev, frogModeActive: enabled, frogModeFound: true} as Settings;
      saveSettings(next);
      return next;
    });
  }, []);

  return (
    <SettingsContext.Provider value={{ settings, updateToken, updateThemeMode, updateSystemColors, updateRedApiKey, updateOpsApiKey, setFrogMode, isLoading }}>
      {children}
    </SettingsContext.Provider>
  );
}

export function useSettings() {
  const ctx = useContext(SettingsContext);
  if (!ctx) throw new Error('useSettings must be used within SettingsProvider');
  return ctx;
}
