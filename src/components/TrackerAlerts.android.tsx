import React, { useRef } from 'react';
import { Portal, Dialog, Text, Button } from 'react-native-paper';
import { useRedError } from '../context/RedErrorContext';

export default function TrackerAlerts() {
  const { message, dismissMessage } = useRedError();
  // Keeps the text in place while the dialog fades out
  const shownRef = useRef(message);
  if (message) shownRef.current = message;

  return (
    <Portal>
      <Dialog visible={!!message} onDismiss={dismissMessage}>
        <Dialog.Title>{shownRef.current?.title}</Dialog.Title>
        <Dialog.Content>
          <Text variant="bodyMedium">{shownRef.current?.text}</Text>
        </Dialog.Content>
        <Dialog.Actions>
          <Button onPress={dismissMessage}>OK</Button>
        </Dialog.Actions>
      </Dialog>
    </Portal>
  );
}
