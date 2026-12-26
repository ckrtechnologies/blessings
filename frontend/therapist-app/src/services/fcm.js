import { Platform } from 'react-native';
import messaging from '@react-native-firebase/messaging';
import { navigate } from '@navigation/navigationRef';
import { ROUTES } from '@navigation/routes';

export async function registerTherapistFcm(saveTokenFn) {
  try {
    const authStatus = await messaging().requestPermission();
    const enabled =
      authStatus === messaging.AuthorizationStatus.AUTHORIZED ||
      authStatus === messaging.AuthorizationStatus.PROVISIONAL;
    if (!enabled) return null;

    const fcmToken = await messaging().getToken();
    if (fcmToken && saveTokenFn) {
      await saveTokenFn({
        fcmToken,
        platform: Platform.OS === 'ios' ? 'ios' : 'android',
        app: 'therapist',
      });
    }
    return fcmToken;
  } catch {
    return null;
  }
}

export function attachFcmListeners({ onForegroundMessage, saveTokenFn } = {}) {
  try {
    const msg = messaging();
    if (!msg || typeof msg.onTokenRefresh !== 'function') {
      return () => {};
    }

    const unsubToken = msg.onTokenRefresh((fcmToken) => {
      if (fcmToken && saveTokenFn) {
        saveTokenFn({
          fcmToken,
          platform: Platform.OS === 'ios' ? 'ios' : 'android',
          app: 'therapist',
        }).catch(() => {});
      }
    });

    const unsubForeground = msg.onMessage((remoteMessage) => {
      onForegroundMessage?.(remoteMessage);
    });

    const unsubOpened = msg.onNotificationOpenedApp((remoteMessage) => {
      if (remoteMessage?.data?.kind === 'chat') {
        navigate(ROUTES.T18_MESSAGES, { peerId: remoteMessage.data.senderId });
      }
    });

    msg
      .getInitialNotification()
      .then((remoteMessage) => {
        if (remoteMessage?.data?.kind === 'chat') {
          navigate(ROUTES.T18_MESSAGES, { peerId: remoteMessage.data.senderId });
        }
      })
      .catch(() => {});

    return () => {
      unsubToken?.();
      unsubForeground?.();
      unsubOpened?.();
    };
  } catch {
    return () => {};
  }
}
