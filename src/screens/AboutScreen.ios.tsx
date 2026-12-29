import React from 'react';
import { Linking, StyleSheet } from 'react-native';
import { Stack } from 'expo-router';
import { Button, Form, Host, LabeledContent, Section, Text } from '@expo/ui/swift-ui';
import { version as appVersion } from '../../package.json';
import { useSettings } from '../context/SettingsContext';
import { DISCOGS_NOTICE, DISCOGS_URL, FROGGO_URL, GITHUB_URL, ZURANI_URL } from '../services/links';
import { usePalette } from '../theme/palette';

export default function AboutScreen() {
  const palette = usePalette();
  const { settings } = useSettings();

  return (
    <>
      <Stack.Screen options={{ title: 'About' }} />
      <Host style={styles.host} seedColor={palette.accentText}>
        <Form>
          <Section>
            <LabeledContent label="Version">
              <Text>{appVersion}</Text>
            </LabeledContent>
            <Button label="Made by froggo" onPress={() => Linking.openURL(FROGGO_URL)} />
            <Button label="Fork maintained by Zurani" onPress={() => Linking.openURL(ZURANI_URL)} />
            <Button label="Report bugs and request features on GitHub" onPress={() => Linking.openURL(GITHUB_URL)} />
          </Section>
          <Section footer={<Text>{DISCOGS_NOTICE}</Text>}>
            <Button label="Data provided by Discogs" onPress={() => Linking.openURL(DISCOGS_URL)} />
          </Section>
          <Section>
            <Text>{settings.frogModeFound ? 'You have found Frog Mode.' : 'You have not found Frog Mode yet.'}</Text>
          </Section>
        </Form>
      </Host>
    </>
  );
}

const styles = StyleSheet.create({
  host: {
    flex: 1,
  },
});
