// T-01 Splash — session check & bootstrap
import React, { useEffect } from 'react';
import { ActivityIndicator, Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { useDispatch } from 'react-redux';
import Screen from '@shared/layout/Screen';
import { clearTokens, loadTokens } from '@utils/keychain';
import { setBootstrapped, setCredentials } from '@store/authSlice';
import { colors, elevation, palette, radius, spacing, typography } from '@theme';
import logoMark from '@shared/assets/logo-mark.png';
import { useLazyGetMeQuery } from '../api';

export default function T01Splash() {
  const dispatch = useDispatch();
  const [fetchMe] = useLazyGetMeQuery();

  const bootstrap = async () => {
    try {
      const stored = await loadTokens();
      if (stored?.accessToken) {
        dispatch(setCredentials(stored));
        try {
          const me = await fetchMe().unwrap();
          if (me?.id) {
            dispatch(setCredentials({ ...stored, user: me }));
            return;
          }
        } catch {
          await clearTokens();
        }
      }
    } finally {
      dispatch(setBootstrapped());
    }
  };

  useEffect(() => {
    const t = setTimeout(bootstrap, 900);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <Screen
      variant="static"
      backgroundColor={palette.primary900}
      statusBarColor={palette.primary900}
      barStyle="light-content"
      edges={['top', 'bottom']}
    >
      <Pressable onPress={bootstrap} style={styles.splash}>
        <View style={styles.logoTile}>
          <Image source={logoMark} style={styles.logoImg} resizeMode="contain" />
        </View>
        <View style={styles.brandBlock}>
          <Text style={styles.splashName}>Blessings</Text>
          <Text style={styles.splashSub}>Therapist App</Text>
        </View>
        <Text style={styles.splashTag}>A ray of hope for every child</Text>
        <ActivityIndicator size="small" color={colors.accent} style={styles.loader} />
        <Text style={styles.splashFoot}>For Blessings therapists &amp; special educators</Text>
      </Pressable>
    </Screen>
  );
}

const styles = StyleSheet.create({
  splash: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing[6],
    gap: spacing[4],
  },
  logoTile: {
    width: 92,
    height: 92,
    borderRadius: radius.xl,
    backgroundColor: colors.bgSurface,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing[3],
    ...elevation[2],
  },
  logoImg: {
    width: 68,
    height: 68,
  },
  brandBlock: {
    alignItems: 'center',
    gap: spacing[1],
  },
  splashName: {
    fontSize: typography.size.xl3,
    fontWeight: typography.weight.heavy,
    color: colors.textInverse,
  },
  splashSub: {
    fontSize: typography.size.md,
    fontWeight: typography.weight.semibold,
    color: colors.bgBrandSoft,
  },
  splashTag: {
    fontSize: typography.size.sm,
    color: colors.bgBrandSoft,
    fontWeight: typography.weight.medium,
  },
  loader: {
    marginTop: spacing[2],
  },
  splashFoot: {
    position: 'absolute',
    bottom: spacing[6],
    fontSize: typography.size.xs,
    color: colors.bgBrandSoft,
    fontWeight: typography.weight.medium,
  },
});
