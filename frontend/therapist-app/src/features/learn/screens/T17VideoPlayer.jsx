// T-17 Video Player — video preview + open in YouTube + More videos
import React from 'react';
import { Image, Linking, StyleSheet, Text, View } from 'react-native';
import { IconExternalLink, IconPlayerPlay } from '@tabler/icons-react-native';
import Screen from '@shared/layout/Screen';
import { AppBar, Badge, Button, Card } from '@shared/ui';
import { ROUTES } from '@navigation/routes';
import { colors, radius, spacing, standards, typography } from '@theme';

export default function T17VideoPlayer({ route, navigation }) {
  const { video = {}, allVideos = [] } = route.params || {};
  const thumb = video.thumbnailUrl || (video.youtubeId ? `https://i.ytimg.com/vi/${video.youtubeId}/hqdefault.jpg` : null);
  const watchUrl = video.url || (video.youtubeId ? `https://www.youtube.com/watch?v=${video.youtubeId}` : null);
  const more = allVideos.filter((v) => v.id !== video.id).slice(0, 6);

  const openVideo = () => {
    if (watchUrl) Linking.openURL(watchUrl);
  };

  return (
    <Screen
      variant="scroll"
      edges={['bottom']}
      backgroundColor={colors.bgSunken}
      header={<AppBar title="Watch video" subtitle={video.category || 'Learn'} onBack={() => navigation.goBack()} />}
    >
      <View style={styles.stack}>
        <Card style={styles.playerCard}>
          <View style={styles.posterBox}>
            {thumb ? <Image source={{ uri: thumb }} style={styles.poster} /> : null}
            <View style={styles.playOverlay}>
              <IconPlayerPlay size={34} color={colors.textInverse} />
            </View>
          </View>
          <Text style={styles.title}>{video.title || 'Training Video'}</Text>
          <View style={styles.metaRow}>
            <Badge label={video.kind || 'video'} tone="brand" />
            {!!video.category && <Text style={styles.sub}>{video.category}</Text>}
          </View>
          {!!video.description && <Text style={styles.desc}>{video.description}</Text>}
          {watchUrl && (
            <Button
              title="Open in YouTube"
              onPress={openVideo}
              icon={<IconExternalLink size={standards.sizeIconInline} color={colors.textInverse} strokeWidth={2} />}
            />
          )}
        </Card>

        {more.length > 0 && (
          <>
            <Text style={styles.sectionTitle}>More videos</Text>
            {more.map((v) => (
              <Card
                key={v.id}
                onPress={() => navigation.replace(ROUTES.T17_VIDEO_PLAYER, { video: v, allVideos })}
                style={styles.moreCard}
              >
                <Text style={styles.moreTitle}>{v.title}</Text>
                <Text style={styles.sub}>{v.kind || 'video'} · {v.category || 'Training'}</Text>
              </Card>
            ))}
          </>
        )}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  stack: { gap: spacing[3] },
  playerCard: { gap: spacing[3] },
  posterBox: {
    height: 190,
    borderRadius: radius.md,
    backgroundColor: colors.actionPrimary,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
  poster: { width: '100%', height: '100%' },
  playOverlay: {
    position: 'absolute',
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: colors.bgOverlay,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: { fontSize: typography.size.lg, fontWeight: typography.weight.heavy, color: colors.textPrimary },
  metaRow: { flexDirection: 'row', alignItems: 'center', gap: spacing[2] },
  sub: { fontSize: typography.size.xs, color: colors.textSecondary },
  desc: { fontSize: typography.size.sm, color: colors.textSecondary, lineHeight: typography.size.sm * typography.leading.normal },
  sectionTitle: { fontSize: typography.size.md, fontWeight: typography.weight.bold, color: colors.textPrimary, marginTop: spacing[1] },
  moreCard: { padding: spacing[3], gap: 2 },
  moreTitle: { fontSize: typography.size.sm, fontWeight: typography.weight.bold, color: colors.textPrimary },
});
