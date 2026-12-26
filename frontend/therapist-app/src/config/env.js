import { Platform } from 'react-native';
import Config from 'react-native-config';

const DEFAULT_API_BASE_URL =
  Platform.OS === 'android' ? 'http://10.0.2.2:4000/api/v1' : 'http://localhost:4000/api/v1';

export const env = {
  apiBaseUrl: (Config?.API_BASE_URL || DEFAULT_API_BASE_URL).replace(/\/+$/, ''),
};
