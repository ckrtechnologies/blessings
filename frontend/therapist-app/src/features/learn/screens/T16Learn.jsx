// T-16 Learn — YouTube videos, shorts, playlists & courses
import React, { useEffect, useMemo, useState } from 'react';
import { AppState, Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { IconPlayerPlay, IconSearch } from '@tabler/icons-react-native';
import Screen from '@shared/layout/Screen';
import { AppBar, Badge, Card, Input, StateView } from '@shared/ui';
import { ROUTES } from '@navigation/routes';
import { colors, radius, spacing, standards, typography } from '@theme';
import { useGetVideosQuery } from '../api';

const KINDS = [
  ['all', 'All'],
  ['video', 'Videos'],
  ['short', 'Shorts'],
  ['playlist', 'Playlists'],
  ['course', 'Courses'],
];

export default function T16Learn({ navigation }) {
  const q = useGetVideosQuery();
  const [kind, setKind] = useState('all');
  const [term, setTerm] = useState('');

  useEffect(() => {
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') q.refetch();
    });
    return () => sub.remove();
  }, [q]);

  const videos = useMemo(() => (Array.isArray(q.data) ? q.data : q.data?.items || []), [q.data]);

  const filtered = useMemo(() => {
    const s = term.trim().toLowerCase();
    return videos.filter((v) => {
      if (kind !== 'all' && (v.kind || 'video') !== kind) return false;
      if (s && !`${v.title || ''} ${v.category || ''}`.toLowerCase().includes(s)) return false;
      return true;
    });
  }, [videos, kind, term]);

  return (
    <Screen
      variant="scroll"
      edges={[]}
      refreshing={q.isFetching}
      onRefresh={q.refetch}
      backgroundColor={colors.bgSunken}
      header={<AppBar title="Learn" subtitle="Centre training & parent resources" />}
    >
      <View style={styles.stack}>
        <Input
          left={<IconSearch size={standards.sizeIconInline} color={colors.textMuted} strokeWidth={1.75} />}
          placeholder="Search videos..."
          returnKeyType="search"
          value={term}
          onChangeText={setTerm}
        />

        <View style={styles.chipsRow}>
          {KINDS.map(([val, lbl]) => {
            const active = kind === val;
            return (
              <Pressable key={val} onPress={() => setKind(val)} style={[styles.chip, active && styles.chipOn]}>
                <Text style={[styles.chipTxt, active && styles.chipTxtOn]}>{lbl}</Text>
              </Pressable>
            );
          })}
        </View>

        <StateView
          isLoading={q.isLoading}
          isError={q.isError}
          isEmpty={!q.isLoading && filtered.length === 0}
          emptyTitle="No videos yet"
          emptyText="Centre training videos will appear here."
          onRetry={q.refetch}
        >
          <View style={styles.list}>
            {filtered.map((v) => {
              const thumb = v.thumbnailUrl || (v.youtubeId ? `https://i.ytimg.com/vi/${v.youtubeId}/hqdefault.jpg` : null);
              return (
                <Card
                  key={v.id}
                  onPress={() => navigation.navigate(ROUTES.T17_VIDEO_PLAYER, { video: v, allVideos: filtered })}
                  style={styles.card}
                >
                  <View style={styles.row}>
                    <View style={styles.thumbBox}>
                      {thumb ? (
                        <Image source={{ uri: thumb }} style={styles.thumb} />
                      ) : (
                        <IconPlayerPlay size={24} color={colors.textInverse} />
                      )}
                    </View>
                    <View style={styles.body}>
                      <Text style={styles.title} numberOfLines={2}>{v.title}</Text>
                      <View style={styles.metaRow}>
                        <Badge label={v.kind || 'video'} tone="brand" />
                        {!!v.category && <Text style={styles.cat} numberOfLines={1}>{v.category}</Text>}
                      </View>
                    </View>
                  </View>
                </Card>
              );
            })}
          </View>
        </StateView>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  stack: { gap: spacing[3] },
  chipsRow: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing[2] },
  chip: {
    paddingHorizontal: spacing[3],
    paddingVertical: spacing[1] + 2,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    backgroundColor: colors.bgSurface,
  },
  chipOn: { backgroundColor: colors.actionPrimary, borderColor: colors.actionPrimary },
  chipTxt: { fontSize: typography.size.xs, fontWeight: typography.weight.bold, color: colors.textSecondary },
  chipTxtOn: { color: colors.textInverse },
  list: { gap: spacing[3] },
  card: { padding: spacing[3] },
  row: { flexDirection: 'row', gap: spacing[3], alignItems: 'center' },
  thumbBox: {
    width: 108,
    height: 64,
    borderRadius: radius.sm,
    backgroundColor: colors.actionPrimary,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
  thumb: { width: '100%', height: '100%' },
  body: { flex: 1, gap: spacing[1] },
  title: { fontSize: typography.size.sm, fontWeight: typography.weight.bold, color: colors.textPrimary },
  metaRow: { flexDirection: 'row', alignItems: 'center', gap: spacing[2] },
  cat: { fontSize: typography.size.xs, color: colors.textSecondary, flex: 1 },
});
