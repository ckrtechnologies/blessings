/**
 * @format
 */

import { AppRegistry } from 'react-native';
import messaging from '@react-native-firebase/messaging';
import App from './App';
import { name as appName } from './app.json';

try {
  const msg = messaging();
  if (msg && typeof msg.setBackgroundMessageHandler === 'function') {
    msg.setBackgroundMessageHandler(async () => {});
  }
} catch {
  // ignore if messaging is not ready at boot
}

AppRegistry.registerComponent(appName, () => App);
