// T-10 Change Password — from Profile
import React, { useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useDispatch } from 'react-redux';
import { IconLock } from '@tabler/icons-react-native';
import Screen from '@shared/layout/Screen';
import { AppBar, Button, Input } from '@shared/ui';
import { useUpdateAccountPasswordMutation } from '../api';
import { pushToast } from '@store/toastSlice';
import { colors, spacing, standards } from '@theme';

export default function T10ChangePassword({ navigation }) {
  const dispatch = useDispatch();
  const [changePw, { isLoading }] = useUpdateAccountPasswordMutation();
  const [curPw, setCurPw] = useState('');
  const [nextPw, setNextPw] = useState('');
  const [confirmPw, setConfirmPw] = useState('');
  const nextRef = useRef(null);
  const confirmRef = useRef(null);

  const valid = curPw.length > 0 && nextPw.length >= 8 && nextPw === confirmPw;

  const submit = async () => {
    if (!valid || isLoading) return;
    try {
      await changePw({ currentPassword: curPw, newPassword: nextPw }).unwrap();
      dispatch(pushToast({ message: 'Password updated' }));
      navigation.goBack();
    } catch (err) {
      dispatch(pushToast({ message: err?.data?.error?.message || 'Unable to change password', tone: 'error' }));
    }
  };

  return (
    <Screen
      variant="form"
      edges={['bottom']}
      header={<AppBar title="Change password" onBack={() => navigation.goBack()} />}
      footer={<Button title="Update password" disabled={!valid} loading={isLoading} onPress={submit} />}
    >
      <View style={styles.stack}>
        <Input
          label="Current password"
          left={<IconLock size={standards.sizeIconInline} color={colors.textMuted} strokeWidth={1.75} />}
          secureTextEntry
          returnKeyType="next"
          value={curPw}
          onChangeText={setCurPw}
          onSubmitEditing={() => nextRef.current?.focus()}
        />
        <Input
          ref={nextRef}
          label="New password (min 8 chars)"
          left={<IconLock size={standards.sizeIconInline} color={colors.textMuted} strokeWidth={1.75} />}
          secureTextEntry
          autoComplete="new-password"
          returnKeyType="next"
          value={nextPw}
          onChangeText={setNextPw}
          onSubmitEditing={() => confirmRef.current?.focus()}
        />
        <Input
          ref={confirmRef}
          label="Confirm new password"
          left={<IconLock size={standards.sizeIconInline} color={colors.textMuted} strokeWidth={1.75} />}
          secureTextEntry
          autoComplete="new-password"
          returnKeyType="done"
          value={confirmPw}
          onChangeText={setConfirmPw}
          onSubmitEditing={submit}
        />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  stack: { gap: spacing[4] },
});
