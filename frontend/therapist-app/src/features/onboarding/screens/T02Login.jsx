// T-02 Login — mobile + password
import React, { useRef, useState } from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { useDispatch } from 'react-redux';
import { z } from 'zod';
import { IconAlertCircle, IconDeviceMobile, IconLock } from '@tabler/icons-react-native';
import Screen from '@shared/layout/Screen';
import { Button, Input, Sheet } from '@shared/ui';
import { setCredentials } from '@store/authSlice';
import { pushToast } from '@store/toastSlice';
import { colors, radius, spacing, standards, typography } from '@theme';
import logoMark from '@shared/assets/logo-mark.png';
import { useLoginMutation } from '../api';

const LoginSchema = z.object({
  mobile: z.string().regex(/^[6-9]\d{9}$/, 'Enter a valid 10-digit Indian mobile number'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
});

export default function T02Login() {
  const dispatch = useDispatch();
  const pwRef = useRef(null);
  const [loginApi, { isLoading }] = useLoginMutation();

  const [phone, setPhone] = useState('');
  const [pw, setPw] = useState('');
  const [errs, setErrs] = useState({});
  const [serverErr, setServerErr] = useState('');
  const [help, setHelp] = useState(false);

  const submit = async () => {
    setServerErr('');
    const digits = phone.replace(/\D/g, '').slice(-10);
    const parsed = LoginSchema.safeParse({ mobile: digits, password: pw });
    if (!parsed.success) {
      const next = {};
      for (const issue of parsed.error.issues) {
        const key = issue.path[0];
        if (key && !next[key]) next[key] = issue.message;
      }
      setErrs(next);
      return;
    }
    setErrs({});

    try {
      const data = await loginApi({ mobile: digits, password: pw }).unwrap();
      if (data?.user?.role && !['therapist', 'super_admin', 'admin'].includes(data.user.role)) {
        setServerErr('This app is for Blessings teachers & therapists.');
        return;
      }
      dispatch(
        setCredentials({
          accessToken: data.accessToken,
          refreshToken: data.refreshToken,
          user: data.user,
          mustChangePassword: !!data.mustChangePassword,
          tempPassword: data.mustChangePassword ? pw : null,
        })
      );
      dispatch(pushToast({ message: `Welcome, ${data?.user?.name || 'Teacher'}` }));
    } catch (err) {
      const msg =
        err?.data?.error?.message ||
        (err?.status === 'FETCH_ERROR' ? 'Cannot reach server. Check API_BASE_URL / adb reverse.' : null) ||
        'Mobile number or password is incorrect.';
      setServerErr(msg);
    }
  };

  return (
    <Screen
      variant="form"
      edges={['top', 'bottom']}
      footer={<Button title="Log in" onPress={submit} loading={isLoading} disabled={isLoading} />}
    >
      <View style={styles.wrap}>
        <View style={styles.head}>
          <View style={styles.logoTile}>
            <Image source={logoMark} style={styles.logoImg} resizeMode="contain" />
          </View>
          <Text style={styles.title}>Therapist login</Text>
          <Text style={styles.sub}>Use the mobile number the centre registered for you.</Text>
        </View>

        {!!serverErr && (
          <View style={styles.formErr}>
            <IconAlertCircle size={standards.sizeIconInline} color={colors.error} strokeWidth={1.75} />
            <Text style={styles.formErrTxt}>{serverErr}</Text>
          </View>
        )}

        <Input
          label="Mobile number"
          left={<IconDeviceMobile size={standards.sizeIconInline} color={colors.textMuted} strokeWidth={1.75} />}
          keyboardType="phone-pad"
          autoComplete="tel"
          maxLength={10}
          returnKeyType="next"
          placeholder="98120 44871"
          value={phone}
          onChangeText={(t) => setPhone(t.replace(/\D/g, '').slice(0, 10))}
          onSubmitEditing={() => pwRef.current?.focus()}
          error={errs.mobile}
        />

        <Input
          ref={pwRef}
          label="Password"
          left={<IconLock size={standards.sizeIconInline} color={colors.textMuted} strokeWidth={1.75} />}
          secureTextEntry
          autoComplete="password"
          returnKeyType="done"
          placeholder="Enter password"
          value={pw}
          onChangeText={setPw}
          onSubmitEditing={submit}
          error={errs.password}
        />

        <Pressable onPress={() => setHelp(true)} hitSlop={8} style={styles.forgot}>
          <Text style={styles.forgotTxt}>Forgot password?</Text>
        </Pressable>
      </View>

      <Sheet open={help} onClose={() => setHelp(false)} title="Forgot password?" snapPoints={['32%']}>
        <Text style={styles.sub}>Ask the centre admin to reset your password from the admin panel.</Text>
        <Button title="OK" onPress={() => setHelp(false)} />
      </Sheet>
    </Screen>
  );
}

const styles = StyleSheet.create({
  wrap: {
    flex: 1,
    justifyContent: 'center',
    gap: spacing[4],
    paddingVertical: spacing[6],
  },
  head: {
    alignItems: 'flex-start',
    gap: spacing[2],
    marginBottom: spacing[2],
  },
  logoTile: {
    width: 64,
    height: 64,
    borderRadius: radius.lg,
    backgroundColor: colors.bgSurface,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing[2],
  },
  logoImg: {
    width: 46,
    height: 46,
  },
  title: {
    fontSize: typography.size.xl2,
    fontWeight: typography.weight.heavy,
    color: colors.textPrimary,
  },
  sub: {
    fontSize: typography.size.md,
    color: colors.textSecondary,
    lineHeight: typography.size.md * typography.leading.normal,
  },
  formErr: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[2],
    padding: spacing[3],
    borderRadius: radius.md,
    backgroundColor: colors.errorBg,
  },
  formErrTxt: {
    flex: 1,
    color: colors.error,
    fontSize: typography.size.sm,
    fontWeight: typography.weight.semibold,
  },
  forgot: {
    alignSelf: 'flex-end',
  },
  forgotTxt: {
    color: colors.textBrand,
    fontSize: typography.size.sm,
    fontWeight: typography.weight.bold,
  },
});
