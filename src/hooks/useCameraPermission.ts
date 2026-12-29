import { useEffect } from 'react';
import { AppState, Linking } from 'react-native';
import { useCameraPermissions } from 'expo-camera';

export function useCameraPermission() {
  const [permission, requestPermission, getPermission] = useCameraPermissions();

  // Pick up a permission granted in the system settings
  useEffect(() => {
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') getPermission();
    });
    return () => sub.remove();
  }, [getPermission]);

  let status: 'loading' | 'denied' | 'granted' = 'loading';
  if (permission) status = permission.granted ? 'granted' : 'denied';
  const canAsk = !!permission?.canAskAgain;

  const request = () => {
    if (canAsk) requestPermission();
    else Linking.openSettings();
  };

  return { status, canAsk, request };
}
