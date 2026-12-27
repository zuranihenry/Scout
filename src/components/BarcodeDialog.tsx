import React, { useState, useEffect } from 'react';
import { Keyboard } from 'react-native';
import { Portal, Dialog, TextInput, HelperText, Button } from 'react-native-paper';
import { parseBarcode } from '../services/barcode';

interface Props {
  visible: boolean;
  onSubmit: (barcode: string) => void;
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

  const barcode = parseBarcode(text);

  const submit = () => {
    if (visible && barcode) onSubmit(barcode);
  };

  return (
    <Portal>
      <Dialog
        visible={visible}
        onDismiss={onDismiss}
        style={keyboardHeight ? { marginBottom: keyboardHeight } : undefined}
      >
        <Dialog.Title>Enter barcode</Dialog.Title>
        <Dialog.Content>
          <TextInput
            mode="outlined"
            label="Barcode"
            value={text}
            onChangeText={setText}
            onSubmitEditing={submit}
            keyboardType="number-pad"
            returnKeyType="search"
            autoFocus
          />
          <HelperText type="info">
            The 8 to 14 digits under the bars
          </HelperText>
        </Dialog.Content>
        <Dialog.Actions>
          <Button onPress={onDismiss}>Cancel</Button>
          <Button onPress={submit} disabled={!barcode}>
            Look up
          </Button>
        </Dialog.Actions>
      </Dialog>
    </Portal>
  );
}
