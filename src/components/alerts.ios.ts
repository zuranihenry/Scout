import { AccessibilityInfo, ActionSheetIOS, Alert } from 'react-native';
import type { Notify } from '../hooks/useNotice';
import { parseBarcode } from '../services/barcode';
import type { AlbumList } from '../types';

/** Shows errors. Everything else can be seen on the screen, so it is only announced. */
export const notify: Notify = (text, opts) => {
  if (opts?.error) Alert.alert(text);
  else AccessibilityInfo.announceForAccessibility(text);
};

export function confirmDelete(label: string, message: string | undefined, onConfirm: () => void) {
  ActionSheetIOS.showActionSheetWithOptions(
    { message, options: [label, 'Cancel'], destructiveButtonIndex: 0, cancelButtonIndex: 1 },
    (index) => {
      if (index === 0) onConfirm();
    },
  );
}

/** Asks for the name of a new list, or of the one to rename, until submit returns no error. */
export function promptListName(submit: (name: string) => string | null, list?: AlbumList, text = list?.name) {
  Alert.prompt(
    list ? 'Rename List' : 'New List',
    undefined,
    [
      { text: 'Cancel', style: 'cancel' },
      {
        text: list ? 'Save' : 'Create',
        isPreferred: true,
        onPress: (name = '') => {
          const error = submit(name);
          if (error) Alert.alert(error, undefined, [{ text: 'OK', onPress: () => promptListName(submit, list, name) }]);
        },
      },
    ],
    'plain-text',
    text,
  );
}

/** Asks for the digits of a barcode. onClose runs once the user is done, with or without one. */
export function promptBarcode(onSubmit: (barcode: string) => void, onClose: () => void, text = '') {
  Alert.prompt(
    'Enter Barcode',
    undefined,
    [
      { text: 'Cancel', style: 'cancel', onPress: onClose },
      {
        text: 'Look Up',
        isPreferred: true,
        onPress: (entered = '') => {
          const barcode = parseBarcode(entered);
          if (!barcode) {
            Alert.alert('Enter the 8 to 14 digits under the bars.', undefined, [
              { text: 'OK', onPress: () => promptBarcode(onSubmit, onClose, entered) },
            ]);
            return;
          }
          onClose();
          onSubmit(barcode);
        },
      },
    ],
    'plain-text',
    text,
    'number-pad',
  );
}
