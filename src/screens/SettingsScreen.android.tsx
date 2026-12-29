import React, { useEffect, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { Appbar, Dialog, Portal, RadioButton, Snackbar, Text, useTheme } from 'react-native-paper';
import { router, useLocalSearchParams } from 'expo-router';
import { hasSystemColors, type AppTheme } from '../theme';
import type { ThemeMode } from '../types';
import { useKeyScanner } from '../context/KeyScanContext';
import { useSettings } from '../context/SettingsContext';
import { useBackup } from '../hooks/useBackup';
import { KEY_CHECK_TEXT, useKeyChecks } from '../hooks/useKeyChecks';
import { DISCOGS_TOKEN_URL } from '../services/links';
import KeyDialog from '../components/KeyDialog';
import { ListEntry, ListGroup } from '../components/ListGroup';

const KEYS = {
  discogsToken: {
    title: 'Discogs personal access token',
    hint: 'Required for every lookup.',
    link: { label: 'Get a token', url: DISCOGS_TOKEN_URL },
  },
  redApiKey: {
    title: 'RED API key',
    hint: 'Needs an API key for Torrents and Requests.',
    link: undefined,
  },
  opsApiKey: {
    title: 'OPS API token',
    hint: 'The API token has full access to your account.',
    link: undefined,
  },
};

const THEMES: Record<ThemeMode, string> = {
  system: 'System default',
  light: 'Light',
  dark: 'Dark',
};

interface KeyDialogState {
  visible: boolean;
  field: keyof typeof KEYS;
  text?: string;  // Entered before a scan or read by it
  scanned?: boolean;
}

export default function SettingsScreen() {
  const { colors } = useTheme<AppTheme>();
  const { focus } = useLocalSearchParams<{ focus?: string }>();
  const { settings, updateToken, updateThemeMode, updateSystemColors, updateRedApiKey, updateOpsApiKey, setFrogMode } = useSettings();
  const { open: openKeyScan } = useKeyScanner();
  const [keyDialog, setKeyDialog] = useState<KeyDialogState>({ visible: false, field: 'discogsToken' });
  const [themeDialog, setThemeDialog] = useState(false);
  const { checks, check } = useKeyChecks();
  const { exportToFile, importFromFile } = useBackup();
  const [message, setMessage] = useState('');
  const report = (text: string | null) => setMessage(text ?? '');

  useEffect(() => {
    if (focus !== 'discogs') return;
    setKeyDialog({ visible: true, field: 'discogsToken' });
    router.setParams({ focus: undefined });
  }, [focus]);

  const { field } = keyDialog;
  const save = { discogsToken: updateToken, redApiKey: updateRedApiKey, opsApiKey: updateOpsApiKey }[field];
  const closeKeyDialog = () => setKeyDialog((prev) => ({ ...prev, visible: false }));

  // The dialog would cover the camera, so it closes for the scan
  const scanKey = (text: string) => {
    closeKeyDialog();
    openKeyScan((key) => setKeyDialog({ visible: true, field, text: key ?? text, scanned: !!key }));
  };

  const header = [styles.header, { color: colors.primary }];
  const keyEntry = (name: keyof typeof KEYS, position: 'first' | 'middle' | 'last') => (
    <ListEntry
      position={position}
      title={KEYS[name].title}
      text={!settings[name] ? 'Not set' : checks[name] ? KEY_CHECK_TEXT[checks[name]] : '••••••••'}
      onPress={() => setKeyDialog({ visible: true, field: name })}
    />
  );

  return (
    <View style={[styles.screen, { backgroundColor: colors.surface }]}>
      <Appbar.Header mode="small">
        <Appbar.Content title="Settings" />
      </Appbar.Header>
      <ScrollView contentContainerStyle={styles.content}>
        <Text variant="labelLarge" accessibilityRole="header" style={[header, styles.firstHeader]}>Keys and tokens</Text>
        <ListGroup>
          {keyEntry('discogsToken', 'first')}
          {keyEntry('redApiKey', 'middle')}
          {keyEntry('opsApiKey', 'last')}
        </ListGroup>
        <Text variant="labelLarge" accessibilityRole="header" style={header}>Appearance</Text>
        <ListGroup>
          <ListEntry
            position={hasSystemColors || settings.frogModeFound ? 'first' : 'only'}
            title="Theme"
            text={THEMES[settings.themeMode]}
            onPress={() => setThemeDialog(true)}
          />
          {hasSystemColors && (
            <ListEntry
              position={settings.frogModeFound ? 'middle' : 'last'}
              title="System colors"
              text="From your wallpaper"
              checked={settings.systemColors}
              onPress={() => updateSystemColors(!settings.systemColors)}
            />
          )}
          {settings.frogModeFound && (
            <ListEntry
              position="last"
              title="Frog mode"
              checked={settings.frogModeActive}
              onPress={() => setFrogMode(!settings.frogModeActive)}
            />
          )}
        </ListGroup>
        <Text variant="labelLarge" accessibilityRole="header" style={header}>Backup</Text>
        <ListGroup>
          <ListEntry
            position="first"
            title="Export collection"
            text="Save it as a file in a folder you choose"
            onPress={() => exportToFile().then(report)}
          />
          <ListEntry
            position="last"
            title="Import collection"
            text="Releases you already have are skipped"
            onPress={() => importFromFile().then(report)}
          />
        </ListGroup>
        <View style={styles.about}>
          <ListEntry position="only" title="About Scout" onPress={() => router.push('/settings/about')} />
        </View>
      </ScrollView>
      <KeyDialog
        visible={keyDialog.visible}
        {...KEYS[field]}
        value={keyDialog.text ?? settings[field]}
        scanned={!!keyDialog.scanned}
        onScan={scanKey}
        onSave={(value) => {
          save(value);
          check(field, value);
          closeKeyDialog();
        }}
        onDismiss={closeKeyDialog}
      />
      <Portal>
        <Dialog visible={themeDialog} onDismiss={() => setThemeDialog(false)}>
          <Dialog.Title>Theme</Dialog.Title>
          <Dialog.Content style={styles.themes}>
            <RadioButton.Group
              value={settings.themeMode}
              onValueChange={(value) => {
                updateThemeMode(value as ThemeMode);
                setThemeDialog(false);
              }}
            >
              {Object.entries(THEMES).map(([value, label]) => (
                <RadioButton.Item key={value} label={label} value={value} style={styles.theme} />
              ))}
            </RadioButton.Group>
          </Dialog.Content>
        </Dialog>
      </Portal>
      <Snackbar visible={!!message} onDismiss={() => setMessage('')} duration={4000}>
        {message}
      </Snackbar>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
  },
  content: {
    paddingHorizontal: 16,
    paddingBottom: 16,
  },
  header: {
    marginTop: 16,
    marginBottom: 8,
  },
  firstHeader: {
    marginTop: 2,
  },
  about: {
    marginTop: 16,
  },
  themes: {
    paddingHorizontal: 0,
  },
  theme: {
    paddingHorizontal: 24,
  },
});
