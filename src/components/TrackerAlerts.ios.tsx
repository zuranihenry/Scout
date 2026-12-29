import { useEffect } from 'react';
import { Alert, type AlertButton } from 'react-native';
import { router } from 'expo-router';
import { noticeText, useRedError } from '../context/RedErrorContext';
import { TRACKERS } from '../services/gazelle';

export default function TrackerAlerts() {
  const { message, dismissMessage, notice, noticeSeq, retryNotice } = useRedError();

  useEffect(() => {
    if (!notice) return;
    const { name, authRetry } = TRACKERS[notice.tracker];
    if (notice.kind === 'banned') {
      Alert.alert(`${name} Banned This IP Address`, noticeText(notice), [{ text: 'OK' }]);
      return;
    }
    const buttons: AlertButton[] = [
      { text: 'Settings', onPress: () => router.dismissTo('/settings'), isPreferred: true },
      { text: 'Cancel', style: 'cancel' },
    ];
    if (authRetry) buttons.splice(1, 0, { text: 'Try Again', onPress: retryNotice });
    Alert.alert(`${name} ${notice.tracker === 'red' ? 'Key' : 'Token'} Rejected`, noticeText(notice), buttons);
  }, [noticeSeq]);

  useEffect(() => {
    if (!message) return;
    Alert.alert(message.title, message.text, [{ text: 'OK' }]);
    dismissMessage();
  }, [message, dismissMessage]);

  return null;
}
