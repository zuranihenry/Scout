import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Linking, StyleSheet } from 'react-native';
import { Stack, router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import {
  Button,
  Form,
  HStack,
  Host,
  Image,
  LabeledContent,
  Section,
  SecureField,
  Spacer,
  Text,
  TextField,
  Toggle,
  VStack,
  useNativeState,
  type SecureFieldRef,
  type TextFieldRef,
} from '@expo/ui/swift-ui';
import {
  accessibilityHidden,
  accessibilityLabel,
  autocorrectionDisabled,
  buttonStyle,
  font,
  foregroundStyle,
  labelStyle,
  layoutPriority,
  multilineTextAlignment,
  scrollDismissesKeyboard,
  submitLabel,
  textInputAutocapitalization,
} from '@expo/ui/swift-ui/modifiers';
import { version as appVersion } from '../../package.json';
import { useCollection } from '../context/CollectionContext';
import { useKeyScanner } from '../context/KeyScanContext';
import { useSettings } from '../context/SettingsContext';
import { notify } from '../components/alerts';
import { useBackup } from '../hooks/useBackup';
import { useKeyField } from '../hooks/useKeyField';
import { KEY_CHECK_TEXT, useKeyChecks, type KeyName } from '../hooks/useKeyChecks';
import { DISCOGS_TOKEN_URL } from '../services/links';
import { usePalette } from '../theme/palette';

export default function SettingsScreen() {
  const palette = usePalette();
  const { focus } = useLocalSearchParams<{ focus?: string }>();
  const { settings, updateToken, updateRedApiKey, updateOpsApiKey, setFrogMode } = useSettings();
  const { albums } = useCollection();
  const tokenField = useRef<SecureFieldRef>(null);
  const { checks, check } = useKeyChecks();
  const { exportToFile, importFromFile } = useBackup();
  const report = (text: string | null) => {
    if (text) notify(text, { error: true });
  };

  const save = useMemo(() => {
    const checked = (name: KeyName, update: (value: string) => void) => (value: string) => {
      update(value);
      check(name, value);
    };
    return {
      discogsToken: checked('discogsToken', updateToken),
      redApiKey: checked('redApiKey', updateRedApiKey),
      opsApiKey: checked('opsApiKey', updateOpsApiKey),
    };
  }, [check, updateToken, updateRedApiKey, updateOpsApiKey]);

  const status = (name: KeyName) =>
    !!settings[name] && !!checks[name] && (
      <LabeledContent label="Status">
        <Text>{KEY_CHECK_TEXT[checks[name]]}</Text>
      </LabeledContent>
    );

  useFocusEffect(
    useCallback(() => {
      if (focus !== 'discogs') return;
      // Changing tabs closes the keyboard, so wait until that has happened
      const timer = setTimeout(() => {
        tokenField.current?.focus();
        router.setParams({ focus: undefined });
      }, 300);
      return () => clearTimeout(timer);
    }, [focus]),
  );

  return (
    <>
      <Stack.Screen options={{ title: 'Settings', headerLargeTitleEnabled: true }} />
      <Host style={styles.host} seedColor={palette.accentText}>
        <Form modifiers={[scrollDismissesKeyboard('interactively')]}>
          <Section title="Discogs" footer={<Text>Required for every lookup.</Text>}>
            <KeyField
              ref={tokenField}
              label="Personal Access Token"
              placeholder="Required"
              saved={settings.discogsToken}
              onSave={save.discogsToken}
            />
            {status('discogsToken')}
            <Button label="Get a Token…" onPress={() => Linking.openURL(DISCOGS_TOKEN_URL)} />
          </Section>
          <Section title="RED" footer={<Text>Needs an API key for Torrents and Requests.</Text>}>
            <KeyField
              label="API Key"
              placeholder="Optional"
              saved={settings.redApiKey}
              onSave={save.redApiKey}
            />
            {status('redApiKey')}
          </Section>
          <Section title="OPS" footer={<Text>The API token has full access to your account.</Text>}>
            <KeyField
              label="API Token"
              placeholder="Optional"
              saved={settings.opsApiKey}
              onSave={save.opsApiKey}
            />
            {status('opsApiKey')}
          </Section>
          <Section title="Backup" footer={<Text>Releases you already have are skipped on import.</Text>}>
            <Button label="Export Collection…" onPress={() => exportToFile().then(report)} />
            <Button label="Import Collection…" onPress={() => importFromFile().then(report)} />
          </Section>
          <Section title="About">
            <Button onPress={() => router.push('/settings/about')}>
              <HStack>
                <Text modifiers={[foregroundStyle(palette.text)]}>Version</Text>
                <Spacer />
                <Text modifiers={[foregroundStyle(palette.muted)]}>{appVersion}</Text>
                <Image
                  systemName="chevron.right"
                  modifiers={[font({ textStyle: 'footnote', weight: 'semibold' }), foregroundStyle(palette.faint)]}
                />
              </HStack>
            </Button>
            <LabeledContent label="Total Releases">
              <Text>{String(albums.length)}</Text>
            </LabeledContent>
            {settings.frogModeFound && (
              <Toggle label="Frog Mode" isOn={settings.frogModeActive} onIsOnChange={setFrogMode} />
            )}
          </Section>
        </Form>
      </Host>
    </>
  );
}

interface KeyFieldProps {
  ref?: React.Ref<SecureFieldRef>;
  label: string;
  placeholder: string;
  saved: string;
  onSave: (value: string) => void;
}

function KeyField({ ref, label, placeholder, saved, onSave }: KeyFieldProps) {
  const palette = usePalette();
  const text = useNativeState(saved);
  const { setText, commit } = useKeyField(saved, onSave);
  const { open: openKeyScan } = useKeyScanner();
  const scannedField = useRef<TextFieldRef>(null);
  const [scanned, setScanned] = useState<string | null>(null);
  const hasScanned = scanned !== null;

  useEffect(() => {
    text.set(saved);
  }, [text, saved]);

  // Leaving the screen ends editing too
  const finish = useCallback(() => {
    commit();
    setScanned(null);
  }, [commit]);
  useFocusEffect(useCallback(() => finish, [finish]));

  // The sheet takes the focus with it, so wait until it has closed
  useEffect(() => {
    if (!hasScanned) return;
    const timer = setTimeout(() => scannedField.current?.focus(), 700);
    return () => clearTimeout(timer);
  }, [hasScanned]);

  const scan = () => openKeyScan((key) => {
    if (!key) return;
    text.set(key);
    setText(key);
    setScanned(key);
  });

  const field = {
    text,
    placeholder,
    onFocusChange: (focused: boolean) => {
      if (!focused) finish();
    },
    modifiers: [
      multilineTextAlignment('trailing'),
      autocorrectionDisabled(),
      textInputAutocapitalization('never'),
      submitLabel('done'),
      accessibilityLabel(label),
    ],
  };

  return (
    <>
      <HStack>
        <Text modifiers={[layoutPriority(1), accessibilityHidden()]}>{label}</Text>
        {hasScanned ? (
          <TextField
            ref={scannedField}
            {...field}
            onTextChange={(value) => {
              setText(value);
              setScanned(value);
            }}
          />
        ) : (
          <SecureField ref={ref} {...field} onTextChange={setText} />
        )}
        <Button
          label={`Scan ${label} from a Screen`}
          systemImage="text.viewfinder"
          onPress={scan}
          modifiers={[labelStyle('iconOnly'), buttonStyle('borderless')]}
        />
      </HStack>
      {hasScanned && (
        <VStack alignment="leading" spacing={4}>
          <Text modifiers={[font({ textStyle: 'body', design: 'monospaced' })]}>{scanned}</Text>
          <Text modifiers={[font({ textStyle: 'footnote' }), foregroundStyle(palette.muted)]}>
            Compare it with the screen. l, I and 1 or O and 0 are easily mixed up.
          </Text>
        </VStack>
      )}
    </>
  );
}

const styles = StyleSheet.create({
  host: {
    flex: 1,
  },
});
