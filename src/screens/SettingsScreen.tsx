import React, { useState, useEffect } from 'react';
import { View, Image, StyleSheet, ScrollView, Linking } from 'react-native';
import { Text, TextInput, List, Divider, RadioButton, Switch, Portal, Dialog, Button, useTheme } from 'react-native-paper';
import { FontAwesome6 } from '@expo/vector-icons';
import { version as appVersion } from '../../package.json';
import { useSettings } from '../context/SettingsContext';
import { useCollection } from '../context/CollectionContext';
import { hasSystemColors } from '../theme';
import TabScreen from '../components/TabScreen';
import type { ThemeMode } from '../types';

const appIcon = require('../../assets/play-store-icon.png');

export default function SettingsScreen() {
  const theme = useTheme();
  const { settings, updateToken, updateThemeMode, updateSystemColors, updateRedApiKey, updateOpsApiKey, setFrogMode } = useSettings();
  const { albums } = useCollection();
  const [aboutVisible, setAboutVisible] = useState(false);
  // Keys are saved when editing ends, so a half-typed key is never used
  const [token, setToken] = useState(settings.discogsToken);
  const [redApiKey, setRedApiKey] = useState(settings.redApiKey);
  const [opsApiKey, setOpsApiKey] = useState(settings.opsApiKey);

  // Follow the saved values, which can load after this screen mounts
  useEffect(() => {
    setToken(settings.discogsToken);
  }, [settings.discogsToken]);

  useEffect(() => {
    setRedApiKey(settings.redApiKey);
  }, [settings.redApiKey]);

  useEffect(() => {
    setOpsApiKey(settings.opsApiKey);
  }, [settings.opsApiKey]);

  return (
    <TabScreen>
      <ScrollView
        style={[styles.container, { backgroundColor: theme.colors.background }]}
        contentContainerStyle={styles.content}
      >
        <List.Section>
          <List.Subheader>Discogs API</List.Subheader>
          <View style={styles.inputContainer}>
            <TextInput
              label="Personal Access Token"
              value={token}
              onChangeText={setToken}
              onBlur={() => updateToken(token.trim())}
              mode="outlined"
              secureTextEntry
              autoCapitalize="none"
              autoCorrect={false}
              right={<TextInput.Icon icon="key" />}
            />
            <Text
              variant="bodySmall"
              style={[styles.hint, { color: theme.colors.onSurfaceVariant }]}
              onPress={() => Linking.openURL('https://www.discogs.com/settings/developers')}
            >
              Get a token at discogs.com/settings/developers. Discogs requires one for every lookup.
            </Text>
            {settings.discogsToken.length > 0 && (
              <Text
                variant="bodySmall"
                style={{ color: theme.colors.onSurfaceVariant, marginTop: 4 }}
              >
                Current key prefix: {settings.discogsToken.slice(0, 8)}
              </Text>
            )}
          </View>
        </List.Section>

        <Divider />

        <List.Section>
          <List.Subheader>RED (Redacted)</List.Subheader>
          <View style={styles.inputContainer}>
            <TextInput
              label="API Key"
              value={redApiKey}
              onChangeText={setRedApiKey}
              onBlur={() => updateRedApiKey(redApiKey.trim())}
              mode="outlined"
              secureTextEntry
              autoCapitalize="none"
              autoCorrect={false}
              right={<TextInput.Icon icon="key" />}
            />
            <Text
              variant="bodySmall"
              style={[styles.hint, { color: theme.colors.onSurfaceVariant }]}
            >
              Generate an API key for Torrents and Requests in your RED user settings. Enables checking whether scanned releases are already uploaded or requested.
            </Text>
            {settings.redApiKey.length > 0 && (
              <Text
                variant="bodySmall"
                style={{ color: theme.colors.onSurfaceVariant, marginTop: 4 }}
              >
                Current key prefix: {settings.redApiKey.slice(0, 8)}
              </Text>
            )}
          </View>
        </List.Section>

        <Divider />

        <List.Section>
          <List.Subheader>OPS (Orpheus)</List.Subheader>
          <View style={styles.inputContainer}>
            <TextInput
              label="API Token"
              value={opsApiKey}
              onChangeText={setOpsApiKey}
              onBlur={() => updateOpsApiKey(opsApiKey.trim())}
              mode="outlined"
              secureTextEntry
              autoCapitalize="none"
              autoCorrect={false}
              right={<TextInput.Icon icon="key" />}
            />
            <Text
              variant="bodySmall"
              style={[styles.hint, { color: theme.colors.onSurfaceVariant }]}
            >
              Create an API token in your OPS user settings. It has full access to your account, so revoke it if you lose this phone. Using Scout doesn't count as site activity, so keep logging in to OPS in a browser.
            </Text>
            {settings.opsApiKey.length > 0 && (
              <Text
                variant="bodySmall"
                style={{ color: theme.colors.onSurfaceVariant, marginTop: 4 }}
              >
                Current key prefix: {settings.opsApiKey.slice(0, 8)}
              </Text>
            )}
          </View>
        </List.Section>

        <Divider />

        <List.Section>
          <List.Subheader>Appearance</List.Subheader>
          <RadioButton.Group
            value={settings.themeMode}
            onValueChange={(value) => updateThemeMode(value as ThemeMode)}
          >
            <RadioButton.Item label="System default" value="system" />
            <RadioButton.Item label="Light" value="light" />
            <RadioButton.Item label="Dark" value="dark" />
          </RadioButton.Group>
          {hasSystemColors && (
            <List.Item
              title="System colors"
              description="From your wallpaper"
              right={(props) => (
                <Switch style={props.style} value={settings.systemColors} onValueChange={updateSystemColors} />
              )}
            />
          )}
        </List.Section>

        <Divider />

        {settings.frogModeActive && (
          <>
            <List.Section>
              <List.Subheader>Frog Mode</List.Subheader>
              <List.Item
                title="Disable frog mode"
                description="Return to normal theme and album covers"
                left={(props) => <FontAwesome6 name="frog" size={20} color={props.color} style={{ marginLeft: 16, marginRight: 8 }} />}
                onPress={() => setFrogMode(false)}
              />
            </List.Section>
            <Divider />
          </>
        )}

        <List.Section>
          <List.Subheader>About</List.Subheader>
          <List.Item
            title="Version"
            description={appVersion}
            left={(props) => <List.Icon {...props} icon="information-outline" />}
            onPress={() => setAboutVisible(true)}
          />
          <List.Item
            title="Total releases"
            description={`${albums.length} release${albums.length !== 1 ? 's' : ''}`}
            left={(props) => <List.Icon {...props} icon="album" />}
          />
        </List.Section>

        <Portal>
          <Dialog visible={aboutVisible} onDismiss={() => setAboutVisible(false)}>
            <View style={styles.dialogIcon}>
              <Image source={appIcon} style={styles.appIcon} />
            </View>
            <Dialog.Title style={styles.dialogTitle}>Scout</Dialog.Title>
            <Dialog.Content>
              <Text variant="bodyMedium" style={styles.dialogText}>
                Version {appVersion}
              </Text>
              <Text variant="bodyMedium" style={styles.dialogText}>
                Made with love by&nbsp;
                <Text 
                  onPress={() => Linking.openURL('https://redacted.sh/user.php?action=search&search=froggo')}
                  style={{
                    color: theme.colors.primary
                  }}
                >froggo</Text>.{'\n\n'}
                Report bugs (yum!) and request features on&nbsp;
                <Text 
                  onPress={() => Linking.openURL('https://github.com/frog-tools/Scout')}
                  style={{
                    color: theme.colors.primary
                  }}
                >GitHub</Text>.{'\n\n'}
                Data provided by&nbsp;
                <Text
                  onPress={() => Linking.openURL('https://www.discogs.com')}
                  style={{
                    color: theme.colors.primary
                  }}
                >Discogs</Text>.{'\n\n'}
              </Text>
              <Text variant="bodySmall" style={styles.dialogText}>
                {"This application uses Discogs' API but is not affiliated with, sponsored or endorsed by Discogs. 'Discogs' is a trademark of Zink Media, LLC."}{'\n'}
              </Text>
              <Text variant="bodyMedium" style={styles.dialogText}>{settings.frogModeFound ? "You have found Frog Mode." : "You have not found Frog Mode yet." }</Text>
            </Dialog.Content>
            <Dialog.Actions>
              <Button onPress={() => setAboutVisible(false)}>Close</Button>
            </Dialog.Actions>
          </Dialog>
        </Portal>
      </ScrollView>
    </TabScreen>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    paddingBottom: 32,
  },
  inputContainer: {
    paddingHorizontal: 16,
  },
  hint: {
    marginTop: 8,
    textDecorationLine: 'underline',
  },
  dialogTitle: {
    textAlign: 'center',
  },
  dialogIcon: {
    alignItems: 'center',
    marginTop: 24,
  },
  appIcon: {
    width: 64,
    height: 64,
    borderRadius: 16,
  },
  dialogText: {
    textAlign: 'center',
  },
});
