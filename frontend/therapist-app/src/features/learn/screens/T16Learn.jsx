// T-16 Learn — prototype T16Learn parity (5 tabs, playlists & courses, full-bleed rows, 500 video limit)
import React, { useEffect, useMemo, useState } from 'react';
import { AppState, Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { IconMessageCircle, IconPlayerPlay, IconPlaylist, IconSearch } from '@tabler/icons-react-native';
import Screen from '@shared/layout/Screen';
import { AppBar, Badge, Button, Chip, Input, StateView } from '@shared/ui';
import { ROUTES } from '@navigation/routes';
import { colors, radius, spacing, standards, typography } from '@theme';
import {
  useGetPlaylistsQuery,
  useGetVideosQuery,
  useLazyGetPlaylistVideosQuery,
} from '../api';

function formatDuration(sec) {
  const n = Number(sec || 0);
  if (!n) return '';
  const m = Math.floor(n / 60);
  const s = n % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
}

export default function T16Learn({ navigation }) {
  const q = useGetVideosQuery({ limit: 500 });
  const plQ = useGetPlaylistsQuery();
  const [fetchPlaylistVideos, plItemsQ] = useLazyGetPlaylistVideosQuery();

  const [tab, setTab] = useState('videos');
  const [term, setTerm] = useState('');
  const [activePlaylist, setActivePlaylist] = useState(null);

  useEffect(() => {
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') {
        q.refetch();
        plQ.refetch();
      }
    });
    return () => sub.remove();
  }, [q, plQ]);

  const allVideos = useMemo(() => (Array.isArray(q.data) ? q.data : q.data?.items || []), [q.data]);
  const videosOnly = useMemo(() => allVideos.filter((v) => !v.isShort), [allVideos]);
  const shortsOnly = useMemo(() => allVideos.filter((v) => v.isShort), [allVideos]);
  const playlists = useMemo(() => (Array.isArray(plQ.data) ? plQ.data : plQ.data?.items || []), [plQ.data]);
  const courses = useMemo(() => playlists.filter((p) => p.isCourse), [playlists]);
  const playlistVideos = useMemo(
    () => (Array.isArray(plItemsQ.data) ? plItemsQ.data : plItemsQ.data?.items || []),
    [plItemsQ.data]
  );

  const searchQ = term.trim().toLowerCase();

  const filteredVideos = useMemo(() => {
    const base = activePlaylist
      ? playlistVideos
      : tab === 'videos'
        ? videosOnly
        : tab === 'shorts'
          ? shortsOnly
          : allVideos;
    if (!searchQ) return base;
    return base.filter((v) => `${v.title || ''} ${v.description || ''} ${v.topic || ''}`.toLowerCase().includes(searchQ));
  }, [activePlaylist, playlistVideos, tab, videosOnly, shortsOnly, allVideos, searchQ]);

  const filteredPlaylists = useMemo(() => {
    const base = tab === 'courses' ? courses : playlists;
    if (!searchQ) return base;
    return base.filter((p) => `${p.title || ''} ${p.description || ''}`.toLowerCase().includes(searchQ));
  }, [tab, courses, playlists, searchQ]);

  const openPlaylist = (pl) => {
    setActivePlaylist(pl);
    fetchPlaylistVideos(pl.id);
  };

  return (
    <Screen
      variant="scroll"
      edges={[]}
      refreshing={q.isFetching || plQ.isFetching}
      onRefresh={() => {
        q.refetch();
        plQ.refetch();
      }}
      backgroundColor={colors.bgApp}
      contentContainerStyle={styles.screenPad}
      header={
        <AppBar
          variant="root"
          title="Blessings"
          right={
            <Pressable
              onPress={() => navigation.getParent()?.getParent()?.navigate(ROUTES.T18_MESSAGES)}
              hitSlop={10}
              accessibilityLabel="Messages"
            >
              <IconMessageCircle size={standards.sizeIconBar} color={colors.textInverse} strokeWidth={1.75} />
            </Pressable>
          }
        />
      }
    >
      <View style={styles.searchWrap}>
        <Input
          left={<IconSearch size={standards.sizeIconInline} color={colors.textMuted} strokeWidth={1.75} />}
          placeholder="Search videos, shorts, playlists..."
          returnKeyType="search"
          value={term}
          onChangeText={setTerm}
        />
      </View>

      <View style={styles.chipsRow}>
        <Chip label={`Videos (${videosOnly.length})`} active={tab === 'videos'} onPress={() => { setTab('videos'); setActivePlaylist(null); }} />
        <Chip label={`Shorts (${shortsOnly.length})`} active={tab === 'shorts'} onPress={() => { setTab('shorts'); setActivePlaylist(null); }} />
        <Chip label={`Playlists (${playlists.length})`} active={tab === 'playlists'} onPress={() => { setTab('playlists'); setActivePlaylist(null); }} />
        <Chip label={`Courses (${courses.length})`} active={tab === 'courses'} onPress={() => { setTab('courses'); setActivePlaylist(null); }} />
        <Chip label={`All (${allVideos.length})`} active={tab === 'all'} onPress={() => { setTab('all'); setActivePlaylist(null); }} />
      </View>

      {activePlaylist && (
        <View style={styles.plBar}>
          <Button title="← Back" size="sm" variant="outline" block={false} onPress={() => setActivePlaylist(null)} />
          <Text style={styles.plTitle} numberOfLines={1}>{activePlaylist.title}</Text>
        </View>
      )}

      {!activePlaylist && (tab === 'playlists' || tab === 'courses') ? (
        <StateView
          isLoading={plQ.isLoading}
          isError={plQ.isError}
          isEmpty={!plQ.isLoading && filteredPlaylists.length === 0}
          emptyTitle={tab === 'courses' ? 'No courses yet' : 'No playlists found'}
          emptyText={
            tab === 'courses'
              ? 'Playlists with Course / Series / Training in title appear here.'
              : 'Synced YouTube playlists will appear here.'
          }
          onRetry={plQ.refetch}
        >
          <View>
            {filteredPlaylists.map((pl) => (
              <Pressable
                key={pl.id}
                onPress={() => openPlaylist(pl)}
                style={({ pressed }) => [styles.row, pressed && { backgroundColor: colors.bgSunken }]}
              >
                <View style={styles.thumbBox}>
                  {pl.thumbnailUrl ? (
                    <Image source={{ uri: pl.thumbnailUrl }} style={styles.thumb} />
                  ) : (
                    <IconPlaylist size={24} color={colors.textInverse} />
                  )}
                </View>
                <View style={styles.body}>
                  <Text style={styles.title} numberOfLines={2}>{pl.title}</Text>
                  <View style={styles.metaRow}>
                    <Badge label={pl.isCourse ? 'Course' : 'Playlist'} tone="brand" />
                    <Text style={styles.metaTxt}>{pl.itemCount} videos</Text>
                  </View>
                </View>
              </Pressable>
            ))}
          </View>
        </StateView>
      ) : (
        <StateView
          isLoading={activePlaylist ? plItemsQ.isFetching : q.isLoading}
          isError={activePlaylist ? plItemsQ.isError : q.isError}
          isEmpty={!(activePlaylist ? plItemsQ.isFetching : q.isLoading) && filteredVideos.length === 0}
          emptyTitle="No videos found"
          emptyText="Sync YouTube videos from Admin → Learn."
          onRetry={activePlaylist ? () => fetchPlaylistVideos(activePlaylist.id) : q.refetch}
        >
          <View>
            {filteredVideos.map((v) => {
              const thumb = v.thumbnailUrl || (v.youtubeId ? `https://i.ytimg.com/vi/${v.youtubeId}/hqdefault.jpg` : null);
              const dur = formatDuration(v.durationSec);
              return (
                <Pressable
                  key={v.id || v.youtubeId}
                  onPress={() => navigation.navigate(ROUTES.T17_VIDEO_PLAYER, { video: v, allVideos: filteredVideos })}
                  style={({ pressed }) => [styles.row, pressed && { backgroundColor: colors.bgSunken }]}
                >
                  <View style={styles.thumbBox}>
                    {thumb ? (
                      <Image source={{ uri: thumb }} style={styles.thumb} />
                    ) : (
                      <IconPlayerPlay size={24} color={colors.textInverse} />
                    )}
                    {!!dur && (
                      <View style={styles.durBadge}>
                        <Text style={styles.durTxt}>{dur}</Text>
                      </View>
                    )}
                  </View>
                  <View style={styles.body}>
                    <Text style={styles.title} numberOfLines={2}>{v.title}</Text>
                    <View style={styles.metaRow}>
                      <Badge label={v.isShort ? 'Short' : v.topic || 'Video'} tone="brand" />
                      {!!dur && <Text style={styles.metaTxt}>{dur}</Text>}
                    </View>
                  </View>
                </Pressable>
              );
            })}
          </View>
        </StateView>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  screenPad: { paddingHorizontal: 0, paddingTop: 0 },
  searchWrap: {
    paddingHorizontal: spacing.gutter,
    paddingTop: spacing[3],
  },
  chipsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: spacing[2],
    paddingHorizontal: spacing.gutter,
    paddingTop: spacing[3],
    paddingBottom: spacing[3],
  },
  plBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing[3],
    paddingHorizontal: spacing.gutter,
    paddingBottom: spacing[2],
  },
  plTitle: {
    flex: 1,
    textAlign: 'right',
    fontSize: typography.size.sm,
    fontWeight: typography.weight.bold,
    color: colors.textPrimary,
  },
  row: {
    flexDirection: 'row',
    gap: spacing[3],
    paddingHorizontal: spacing.gutter,
    paddingVertical: spacing[3],
    backgroundColor: colors.bgSurface,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  thumbBox: {
    width: 112,
    height: 64,
    borderRadius: radius.sm,
    backgroundColor: colors.actionPrimary,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
  thumb: { width: '100%', height: '100%' },
  durBadge: {
    position: 'absolute',
    right: 4,
    bottom: 4,
    backgroundColor: colors.bgOverlay,
    borderRadius: 4,
    paddingHorizontal: 4,
    paddingVertical: 1,
  },
  durTxt: { color: colors.textInverse, fontSize: 10, fontWeight: typography.weight.bold },
  body: { flex: 1, minWidth: 0, gap: spacing[2] },
  title: { fontSize: typography.size.md, fontWeight: typography.weight.semibold, color: colors.textPrimary },
  metaRow: { flexDirection: 'row', alignItems: 'center', gap: spacing[2] },
  metaTxt: { fontSize: typography.size.xs, fontWeight: typography.weight.semibold, color: colors.textSecondary },
});
