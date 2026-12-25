import React from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';
import { colors, standards, typography } from '@theme';

export default function Avatar({ uri, name = '', size = 'md' }) {
  const dim = size === 'sm' ? standards.sizeAvatarSm : size === 'lg' ? standards.sizeAvatarLg : standards.sizeAvatarMd;
  const initials = String(name || '?')
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() || '')
    .join('');

  if (uri && /^https?:\/\//i.test(uri)) {
    return <Image source={{ uri }} style={{ width: dim, height: dim, borderRadius: dim / 2, backgroundColor: colors.bgBand }} />;
  }

  return (
    <View style={[styles.circle, { width: dim, height: dim, borderRadius: dim / 2 }]}>
      <Text style={[styles.txt, { fontSize: Math.round(dim * 0.36) }]}>{initials || '?'}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  circle: {
    backgroundColor: colors.bgBrandSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  txt: {
    color: colors.textBrand,
    fontWeight: typography.weight.bold,
  },
});
