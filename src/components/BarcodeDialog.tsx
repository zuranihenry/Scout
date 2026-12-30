import React, { useState, useEffect } from 'react';
import { Keyboard } from 'react-native';
import { Portal, Dialog, TextInput, HelperText, Button } from 'react-native-paper';

interface Props {
  visible: boolean;
  onSubmit: (text: string) => void;
  onDismiss: () => void;
}

export default function BarcodeDialog({ visible, onSubmit, onDismiss }: Props) {
  const [text, setText] = useState('');
  const [keyboardHeight, setKeyboardHeight] = useState(0);

  // Start empty each time the dialog opens
  const [prevVisible, setPrevVisible] = useState(visible);
  if (visible !== prevVisible) {
    setPrevVisible(visible);
    if (visible) {
      setText('');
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

  const query = text.trim();
  const ready = query.length >= 3;

  const submit = () => {
    if (visible && ready) onSubmit(query);
  };

  return (
    <Portal>
      <Dialog
        visible={visible}
        onDismiss={onDismiss}
        style={keyboardHeight ? { marginBottom: keyboardHeight } : undefined}
      >
        <Dialog.Title>Look up a release</Dialog.Title>
        <Dialog.Content>
          <TextInput
            mode="outlined"
            label="Barcode, catalog number or title"
            value={text}
            onChangeText={setText}
            onSubmitEditing={submit}
            returnKeyType="search"
            autoFocus
          />
          <HelperText type="info">
            Without a barcode you pick the pressing from a list
          </HelperText>
        </Dialog.Content>
        <Dialog.Actions>
          <Button onPress={onDismiss}>Cancel</Button>
          <Button onPress={submit} disabled={!ready}>
            Look up
          </Button>
        </Dialog.Actions>
      </Dialog>
    </Portal>
  );
}
