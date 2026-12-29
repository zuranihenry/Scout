import React, { useEffect, useState } from 'react';
import { Keyboard, Linking, StyleSheet, View } from 'react-native';
import { Button, Dialog, HelperText, IconButton, Portal, TextInput } from 'react-native-paper';
import { monoText } from '../theme/type';

interface Props {
  visible: boolean;
  title: string;
  hint: string;
  link?: { label: string; url: string };
  value: string;
  scanned: boolean;
  onScan: (text: string) => void;
  onSave: (value: string) => void;
  onDismiss: () => void;
}

export default function KeyDialog({ visible, title, hint, link, value, scanned, onScan, onSave, onDismiss }: Props) {
  const [text, setText] = useState('');
  const [shown, setShown] = useState(false);
  const [keyboardHeight, setKeyboardHeight] = useState(0);

  // Start from the given key each time the dialog opens
  const [prevVisible, setPrevVisible] = useState(false);
  if (visible !== prevVisible) {
    setPrevVisible(visible);
    if (visible) {
      setText(value);
      setShown(scanned);
      setKeyboardHeight(0);
    }
  }

  // Dialogs are centered on the screen, so move this one up out of the keyboard's way
  useEffect(() => {
    if (!visible) return;
    const show = Keyboard.addListener('keyboardDidShow', (e) => setKeyboardHeight(e.endCoordinates.height));
    const hide = Keyboard.addListener('keyboardDidHide', () => setKeyboardHeight(0));
    return () => {
      show.remove();
      hide.remove();
    };
  }, [visible]);

  const save = () => {
    if (visible) onSave(text.trim());
  };

  return (
    <Portal>
      <Dialog
        visible={visible}
        onDismiss={onDismiss}
        style={keyboardHeight ? { marginBottom: keyboardHeight } : undefined}
      >
        <Dialog.Title>{title}</Dialog.Title>
        <Dialog.Content>
          <View style={styles.row}>
            <TextInput
              mode="outlined"
              value={text}
              onChangeText={setText}
              onSubmitEditing={save}
              secureTextEntry={!shown}
              multiline={scanned && shown}
              submitBehavior="blurAndSubmit"
              autoCapitalize="none"
              autoCorrect={false}
              returnKeyType="done"
              autoFocus={!scanned}
              accessibilityLabel={title}
              style={styles.input}
              contentStyle={scanned && shown && monoText}
              right={
                <TextInput.Icon
                  icon={shown ? 'eye-off' : 'eye'}
                  accessibilityLabel={shown ? 'Hide' : 'Show'}
                  onPress={() => setShown(!shown)}
                  forceTextInputFocus={false}
                />
              }
            />
            <IconButton
              icon="text-recognition"
              accessibilityLabel="Scan from a screen"
              onPress={() => {
                Keyboard.dismiss();
                onScan(text);
              }}
              style={styles.scan}
            />
          </View>
          <HelperText type="info">
            {scanned ? 'Compare it with the screen. l, I and 1 or O and 0 are easily mixed up.' : hint}
          </HelperText>
          {link && (
            <Button compact onPress={() => Linking.openURL(link.url)} style={styles.link}>
              {link.label}
            </Button>
          )}
        </Dialog.Content>
        <Dialog.Actions>
          <Button onPress={onDismiss}>Cancel</Button>
          <Button onPress={save}>Save</Button>
        </Dialog.Actions>
      </Dialog>
    </Portal>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    columnGap: 4,
  },
  input: {
    flex: 1,
  },
  scan: {
    margin: 0,
    marginRight: -8,
  },
  link: {
    alignSelf: 'flex-start',
  },
});
