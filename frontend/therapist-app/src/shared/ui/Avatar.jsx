import React, { useMemo } from 'react';
import { Image, StyleSheet, View } from 'react-native';
import { SvgXml } from 'react-native-svg';
import { env } from '@config/env';
import { colors, standards } from '@theme';
import avatars from '../assets/avatars';

const API_ORIGIN = String(env.apiBaseUrl || 'http://10.0.2.2:4000/api/v1').replace(/\/api\/v1\/?$/, '');

const STUDENT_KEYS = ['c01', 'c02', 'c03', 'c04', 'c05', 'c06', 'c07', 'c08', 'c09', 'c10', 'c11', 'c12'];
const TEACHER_KEYS = ['th1', 'th2', 'th3', 'th4', 'th5', 'th6'];

export function pickAvatarKey(id = '', name = '', role = '') {
  if (id && avatars[id]) return id;
  const seed = `${id || ''}${name || ''}`;
  let hash = 0;
  for (let i = 0; i < seed.length; i += 1) {
    hash = Math.abs(hash * 31 + seed.charCodeAt(i)) % 1000000007;
  }
  const isTeacher = role === 'teacher' || role === 'therapist' || /^th\d+/i.test(String(id));
  const pool = isTeacher ? TEACHER_KEYS : STUDENT_KEYS;
  return pool[hash % pool.length];
}

function decodeSvgDataUri(dataUri) {
  if (!dataUri || typeof dataUri !== 'string') return null;
  const prefix = 'data:image/svg+xml;utf8,';
  if (!dataUri.startsWith(prefix)) return null;
  try {
    return decodeURIComponent(dataUri.slice(prefix.length));
  } catch {
    return null;
  }
}

export default function Avatar({ id, uri, name = '', role = '', size = 'md', ring = false }) {
  const dim = size === 'sm' ? standards.sizeAvatarSm : size === 'lg' ? standards.sizeAvatarLg : standards.sizeAvatarMd;
  const ringStyle = ring ? { borderWidth: 2, borderColor: colors.accent } : null;

  const xml = useMemo(() => {
    const key = pickAvatarKey(id, name, role);
    return decodeSvgDataUri(avatars[key] || avatars.parent);
  }, [id, name, role]);

  const resolvedUri = uri && uri.startsWith('/cdn/') ? `${API_ORIGIN}${uri}` : uri;

  if (resolvedUri && /^https?:\/\//i.test(resolvedUri)) {
    return (
      <Image
        source={{ uri: resolvedUri }}
        style={[
          styles.circle,
          { width: dim, height: dim, borderRadius: dim / 2 },
          ringStyle,
        ]}
      />
    );
  }

  return (
    <View style={[styles.circle, { width: dim, height: dim, borderRadius: dim / 2 }, ringStyle]}>
      {xml ? <SvgXml xml={xml} width={dim} height={dim} /> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  circle: {
    backgroundColor: colors.bgBand,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
});
