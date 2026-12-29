import React, { useCallback, useEffect, useMemo, useRef } from 'react';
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
  Toggle,
  useNativeState,
  type SecureFieldRef,
} from '@expo/ui/swift-ui';
import {
  accessibilityHidden,
  accessibilityLabel,
  autocorrectionDisabled,
  font,
  foregroundStyle,
  layoutPriority,
  multilineTextAlignment,
  scrollDismissesKeyboard,
  submitLabel,
  textInputAutocapitalization,
} from '@expo/ui/swift-ui/modifiers';
import { version as appVersion } from '../../package.json';
import { useCollection } from '../context/CollectionContext';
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
  const text = useNativeState(saved);
  const { setText, commit } = useKeyField(saved, onSave);

  useEffect(() => {
    text.set(saved);
  }, [text, saved]);

  // Leaving the screen ends editing too
  useFocusEffect(useCallback(() => commit, [commit]));

  return (
    <HStack>
      <Text modifiers={[layoutPriority(1), accessibilityHidden()]}>{label}</Text>
      <SecureField
        ref={ref}
        text={text}
        placeholder={placeholder}
        onTextChange={setText}
        onFocusChange={(focused) => {
          if (!focused) commit();
        }}
        modifiers={[
          multilineTextAlignment('trailing'),
          autocorrectionDisabled(),
          textInputAutocapitalization('never'),
          submitLabel('done'),
          accessibilityLabel(label),
        ]}
      />
    </HStack>
  );
}

const styles = StyleSheet.create({
  host: {
    flex: 1,
  },
});
