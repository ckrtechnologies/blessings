// T-17 Video Player — prototype T17VideoPlayer parity (inline 16:9 player, no YouTube redirect, More videos with thumbs)
import React from 'react';
import { Dimensions, Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { WebView } from 'react-native-webview';
import { IconPlayerPlay } from '@tabler/icons-react-native';
import Screen from '@shared/layout/Screen';
import { AppBar, Badge } from '@shared/ui';
import { ROUTES } from '@navigation/routes';
import { formatDate } from '@utils/format';
import { colors, radius, spacing, typography } from '@theme';

function formatDuration(sec) {
  const n = Number(sec || 0);
  if (!n) return '';
  const m = Math.floor(n / 60);
  const s = n % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
}

const SCREEN_WIDTH = Dimensions.get('window').width;
const PLAYER_HEIGHT = Math.round((SCREEN_WIDTH * 9) / 16);

export default function T17VideoPlayer({ route, navigation }) {
  const { video = {}, allVideos = [] } = route.params || {};
  const ytId = video.youtubeId || video.id;
  const dur = formatDuration(video.durationSec);
  const more = allVideos.filter((v) => (v.id || v.youtubeId) !== (video.id || video.youtubeId)).slice(0, 6);

  const embedHtml = ytId
    ? `<!DOCTYPE html><html><head><meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1"><style>html,body{margin:0;padding:0;width:100%;height:100%;background:#000;overflow:hidden}iframe{width:100%;height:100%;border:0;display:block}</style></head><body><iframe src="https://www.youtube.com/embed/${encodeURIComponent(ytId)}?rel=0&playsinline=1" referrerpolicy="strict-origin-when-cross-origin" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowfullscreen></iframe></body></html>`
    : null;

  return (
    <Screen
      variant="scroll"
      edges={['bottom']}
      backgroundColor={colors.bgApp}
      contentContainerStyle={styles.screenPad}
      header={<AppBar title="Learn" onBack={() => navigation.goBack()} />}
    >
      <View style={styles.playerBox}>
        {embedHtml ? (
          <WebView
            source={{ html: embedHtml, baseUrl: 'https://blessings.ckr.local' }}
            style={styles.webview}
            originWhitelist={['*']}
            allowsFullscreenVideo
            allowsInlineMediaPlayback
            mediaPlaybackRequiresUserAction={false}
            javaScriptEnabled
            domStorageEnabled
            mixedContentMode="always"
          />
        ) : (
          <IconPlayerPlay size={40} color={colors.textInverse} />
        )}
      </View>

      <View style={styles.details}>
        <Text style={styles.title}>{video.title || 'Training Video'}</Text>
        <Text style={styles.metaLine}>
          Blessings
          {video.publishedAt ? ` · ${formatDate(video.publishedAt)}` : ''}
          {dur ? ` · ${dur}` : ''}
        </Text>
        <View style={styles.badgeWrap}>
          <Badge label={video.isShort ? 'Short' : video.topic || 'Video'} tone="brand" />
        </View>
        {!!video.description && <Text style={styles.desc}>{video.description}</Text>}
      </View>

      {more.length > 0 && (
        <View>
          <Text style={styles.sectionTitle}>More videos</Text>
          {more.map((x) => {
            const thumb = x.thumbnailUrl || (x.youtubeId ? `https://i.ytimg.com/vi/${x.youtubeId}/hqdefault.jpg` : null);
            const xDur = formatDuration(x.durationSec);
            return (
              <Pressable
                key={x.id || x.youtubeId}
                onPress={() => navigation.replace(ROUTES.T17_VIDEO_PLAYER, { video: x, allVideos })}
                style={({ pressed }) => [styles.moreRow, pressed && { backgroundColor: colors.bgSunken }]}
              >
                <View style={styles.thumbBox}>
                  {thumb ? (
                    <Image source={{ uri: thumb }} style={styles.thumb} />
                  ) : (
                    <IconPlayerPlay size={22} color={colors.textInverse} />
                  )}
                  {!!xDur && (
                    <View style={styles.durBadge}>
                      <Text style={styles.durTxt}>{xDur}</Text>
                    </View>
                  )}
                </View>
                <View style={styles.moreBody}>
                  <Text style={styles.moreTitle} numberOfLines={2}>{x.title}</Text>
                  <Text style={styles.moreSub}>
                    {x.isShort ? 'Short' : 'Video'}
                    {xDur ? ` · ${xDur}` : x.publishedAt ? ` · ${formatDate(x.publishedAt)}` : ''}
                  </Text>
                </View>
              </Pressable>
            );
          })}
        </View>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  screenPad: { paddingHorizontal: 0, paddingTop: 0 },
  playerBox: {
    width: SCREEN_WIDTH,
    height: PLAYER_HEIGHT,
    backgroundColor: '#000000',
    overflow: 'hidden',
  },
  webview: {
    width: SCREEN_WIDTH,
    height: PLAYER_HEIGHT,
    backgroundColor: '#000000',
  },
  details: {
    padding: spacing.gutter,
    gap: spacing[3],
    backgroundColor: colors.bgSurface,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  title: {
    fontSize: 18,
    fontWeight: typography.weight.bold,
    color: colors.textPrimary,
    lineHeight: 24,
  },
  metaLine: {
    fontSize: 13,
    color: colors.textSecondary,
    fontWeight: typography.weight.medium,
  },
  badgeWrap: {
    flexDirection: 'row',
  },
  desc: {
    fontSize: 13,
    color: colors.textSecondary,
    lineHeight: 19,
  },
  sectionTitle: {
    fontSize: typography.size.lg,
    fontWeight: typography.weight.bold,
    color: colors.textPrimary,
    paddingHorizontal: spacing.gutter,
    paddingTop: spacing[4],
    paddingBottom: spacing[2],
  },
  moreRow: {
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
  moreBody: { flex: 1, minWidth: 0, gap: spacing[1] },
  moreTitle: { fontSize: typography.size.md, fontWeight: typography.weight.semibold, color: colors.textPrimary },
  moreSub: { fontSize: typography.size.xs, fontWeight: typography.weight.semibold, color: colors.textSecondary },
});
