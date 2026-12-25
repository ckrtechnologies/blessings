import * as Keychain from 'react-native-keychain';

const SERVICE = 'blessings.therapist.auth';

export async function saveTokens({ accessToken, refreshToken, user }) {
  try {
    await Keychain.setGenericPassword(
      'auth',
      JSON.stringify({ accessToken, refreshToken, user }),
      { service: SERVICE }
    );
  } catch {
    // Keychain fallback silent in unsupported simulators
  }
}

export async function loadTokens() {
  try {
    const creds = await Keychain.getGenericPassword({ service: SERVICE });
    if (!creds?.password) return null;
    return JSON.parse(creds.password);
  } catch {
    return null;
  }
}

export async function clearTokens() {
  try {
    await Keychain.resetGenericPassword({ service: SERVICE });
  } catch {
    // ignore
  }
}
