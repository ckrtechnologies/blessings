import { initializeApp } from 'firebase/app';
import { getMessaging, getToken, isSupported, onMessage } from 'firebase/messaging';

const firebaseConfig = {
  apiKey: 'AIzaSyBJQcQ8PzRGouHHD0YKIKfijaSzE9ADppc',
  authDomain: 'blessings-54c98.firebaseapp.com',
  projectId: 'blessings-54c98',
  storageBucket: 'blessings-54c98.firebasestorage.app',
  messagingSenderId: '615562813487',
  appId: '1:615562813487:web:a1f968f4b981f4646666da',
  measurementId: 'G-NLPWHM86PL',
};

export const firebaseApp = initializeApp(firebaseConfig);

export async function registerFrontdeskFcmToken(saveTokenFn) {
  if (typeof window === 'undefined' || !('Notification' in window) || !('serviceWorker' in navigator)) {
    return { supported: false, status: 'unsupported' };
  }
  const supported = await isSupported().catch(() => false);
  if (!supported) return { supported: false, status: 'unsupported' };

  const permission = Notification.permission === 'granted' ? 'granted' : await Notification.requestPermission();
  if (permission !== 'granted') {
    return { supported: true, status: permission };
  }

  const swReg = await navigator.serviceWorker.register(`${import.meta.env.BASE_URL}firebase-messaging-sw.js`);
  const messaging = getMessaging(firebaseApp);
  const vapidKey = import.meta.env.VITE_FIREBASE_VAPID_KEY || undefined;
  const fcmToken = await getToken(messaging, {
    ...(vapidKey ? { vapidKey } : {}),
    serviceWorkerRegistration: swReg,
  });

  if (fcmToken && saveTokenFn) {
    await saveTokenFn({ fcmToken, platform: 'web', app: 'frontdesk' });
  }
  return { supported: true, status: 'granted', fcmToken };
}

export async function listenForegroundFcm(onPayload) {
  const supported = await isSupported().catch(() => false);
  if (!supported) return () => {};
  const messaging = getMessaging(firebaseApp);
  return onMessage(messaging, onPayload);
}
