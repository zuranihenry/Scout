import React, { useState } from 'react';
import { Linking, ScrollView, StyleSheet, View, useWindowDimensions } from 'react-native';
import { Appbar, Button, Dialog, Portal, Text, useTheme } from 'react-native-paper';
import { router } from 'expo-router';
import { version as appVersion } from '../../package.json';
import type { AppTheme } from '../theme';
import { OFL_TEXT, ROBOTO_MONO_NOTICE } from '../theme/ofl';
import { useCollection } from '../context/CollectionContext';
import { useSettings } from '../context/SettingsContext';
import { DISCOGS_NOTICE, DISCOGS_URL, FROGGO_URL, GITHUB_URL, ZURANI_URL } from '../services/links';
import { ListEntry, ListGroup } from '../components/ListGroup';

// The license is wrapped for a wide screen
const license = OFL_TEXT.replace(/(.{60,})\n(?=.)/g, '$1 ');

export default function AboutScreen() {
  const { colors } = useTheme<AppTheme>();
  const { height } = useWindowDimensions();
  const { settings } = useSettings();
  const { albums } = useCollection();
  const [licenseOpen, setLicenseOpen] = useState(false);

  return (
    <View style={[styles.screen, { backgroundColor: colors.surface }]}>
      <Appbar.Header mode="small">
        <Appbar.BackAction onPress={() => router.back()} />
        <Appbar.Content title="About Scout" />
      </Appbar.Header>
      <ScrollView contentContainerStyle={styles.content}>
        <ListGroup>
          <ListEntry position="first" title="Version" text={appVersion} />
          <ListEntry position="last" title="Total releases" text={String(albums.length)} />
        </ListGroup>
        <ListGroup>
          <ListEntry position="first" title="Made by froggo" link onPress={() => Linking.openURL(FROGGO_URL)} />
          <ListEntry position="middle" title="Fork maintained by Zurani" link onPress={() => Linking.openURL(ZURANI_URL)} />
          <ListEntry
            position="middle"
            title="Report bugs and request features on GitHub"
            link
            onPress={() => Linking.openURL(GITHUB_URL)}
          />
          <ListEntry
            position="last"
            title="Data provided by Discogs"
            text={DISCOGS_NOTICE}
            link
            onPress={() => Linking.openURL(DISCOGS_URL)}
          />
        </ListGroup>
        <Text variant="bodyMedium" style={[styles.frog, { color: colors.onSurfaceVariant }]}>
          {settings.frogModeFound ? 'You have found Frog Mode.' : 'You have not found Frog Mode yet.'}
        </Text>
        <ListEntry position="only" title="Roboto Mono license" onPress={() => setLicenseOpen(true)} />
      </ScrollView>
      <Portal>
        <Dialog visible={licenseOpen} onDismiss={() => setLicenseOpen(false)}>
          <Dialog.Title>Roboto Mono license</Dialog.Title>
          <Dialog.ScrollArea style={{ maxHeight: height * 0.6 }}>
            <ScrollView>
              <Text variant="bodySmall" style={styles.license}>{`${ROBOTO_MONO_NOTICE}\n\n${license}`}</Text>
            </ScrollView>
          </Dialog.ScrollArea>
          <Dialog.Actions>
            <Button onPress={() => setLicenseOpen(false)}>OK</Button>
          </Dialog.Actions>
        </Dialog>
      </Portal>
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
    rowGap: 16,
  },
  frog: {
    marginHorizontal: 16,
  },
  license: {
    paddingVertical: 16,
  },
});
