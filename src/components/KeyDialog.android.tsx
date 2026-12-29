import React, { useEffect, useState } from 'react';
import { Keyboard, Linking, StyleSheet } from 'react-native';
import { Button, Dialog, HelperText, Portal, TextInput } from 'react-native-paper';

interface Props {
  visible: boolean;
  title: string;
  hint: string;
  link?: { label: string; url: string };
  value: string;
  onSave: (value: string) => void;
  onDismiss: () => void;
}

export default function KeyDialog({ visible, title, hint, link, value, onSave, onDismiss }: Props) {
  const [text, setText] = useState('');
  const [shown, setShown] = useState(false);
  const [keyboardHeight, setKeyboardHeight] = useState(0);

  // Start from the saved key each time the dialog opens
  const [prevVisible, setPrevVisible] = useState(false);
  if (visible !== prevVisible) {
    setPrevVisible(visible);
    if (visible) {
      setText(value);
      setShown(false);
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
          <TextInput
            mode="outlined"
            value={text}
            onChangeText={setText}
            onSubmitEditing={save}
            secureTextEntry={!shown}
            autoCapitalize="none"
            autoCorrect={false}
            returnKeyType="done"
            autoFocus
            accessibilityLabel={title}
            right={
              <TextInput.Icon
                icon={shown ? 'eye-off' : 'eye'}
                accessibilityLabel={shown ? 'Hide' : 'Show'}
                onPress={() => setShown(!shown)}
                forceTextInputFocus={false}
              />
            }
          />
          <HelperText type="info">{hint}</HelperText>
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
  link: {
    alignSelf: 'flex-start',
  },
});
