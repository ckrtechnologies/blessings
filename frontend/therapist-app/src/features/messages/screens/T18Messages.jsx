// T-18 Messages — real-time direct chat (Socket.IO + FCM)
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AppState, FlatList, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { useDispatch, useSelector } from 'react-redux';
import { IconMessagePlus, IconSearch, IconSend } from '@tabler/icons-react-native';
import Screen from '@shared/layout/Screen';
import { AppBar, Avatar, Badge, BottomSheetTextInput, Card, Sheet, StateView } from '@shared/ui';
import { pushToast } from '@store/toastSlice';
import { socket } from '../../../services/socket';
import { colors, radius, spacing, standards, typography } from '@theme';
import {
  useGetChatContactsQuery,
  useGetChatThreadQuery,
  useGetMyChatsQuery,
  useSendChatMessageMutation,
} from '../api';

export default function T18Messages({ route, navigation }) {
  const dispatch = useDispatch();
  const me = useSelector((st) => st.auth.user);
  const accessToken = useSelector((st) => st.auth.accessToken);

  const [peer, setPeer] = useState(null);
  const [body, setBody] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [newChatOpen, setNewChatOpen] = useState(false);
  const [contactSearch, setContactSearch] = useState('');
  const typingTimerRef = useRef(null);
  const peerRef = useRef(null);
  peerRef.current = peer;

  const chatsQ = useGetMyChatsQuery();
  const contactsQ = useGetChatContactsQuery();
  const threadQ = useGetChatThreadQuery(peer?.id, { skip: !peer?.id });
  const [sendMessage, { isLoading: sending }] = useSendChatMessageMutation();

  const chats = useMemo(() => (Array.isArray(chatsQ.data) ? chatsQ.data : chatsQ.data?.items || []), [chatsQ.data]);
  const contacts = useMemo(() => (Array.isArray(contactsQ.data) ? contactsQ.data : contactsQ.data?.items || []), [contactsQ.data]);
  const messages = useMemo(() => (Array.isArray(threadQ.data) ? threadQ.data : threadQ.data?.items || []), [threadQ.data]);

  const isTabRoot = Boolean(route?.params?.isTab);

  useEffect(() => {
    const parent = navigation.getParent();
    if (isTabRoot && parent) {
      parent.setOptions({ tabBarStyle: peer ? { display: 'none' } : undefined });
    }
  }, [isTabRoot, navigation, peer]);

  // Support deep-link peerId from FCM notification tap
  useEffect(() => {
    const targetId = route?.params?.peerId;
    if (!targetId) return;
    const found = chats.find((c) => c.id === targetId) || contacts.find((c) => c.id === targetId);
    if (found) setPeer(found);
  }, [route?.params?.peerId, chats, contacts]);

  useEffect(() => {
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') {
        chatsQ.refetch();
        if (peerRef.current?.id) threadQ.refetch();
      }
    });
    return () => sub.remove();
  }, [chatsQ, threadQ]);

  useEffect(() => {
    if (!me?.id) return undefined;
    socket.auth = { token: accessToken };
    if (!socket.connected) socket.connect();
    else socket.emit('identify', me.id);

    const onConnect = () => {
      socket.emit('identify', me.id);
      if (peerRef.current?.id) {
        socket.emit('join_chat', { senderId: me.id, receiverId: peerRef.current.id });
      }
    };
    const onTypingStart = ({ senderId } = {}) => {
      if (peerRef.current?.id && senderId === peerRef.current.id) setIsTyping(true);
    };
    const onTypingStop = ({ senderId } = {}) => {
      if (!peerRef.current?.id || senderId === peerRef.current.id) setIsTyping(false);
    };
    const onReceive = (msg) => {
      setIsTyping(false);
      chatsQ.refetch();
      if (peerRef.current?.id && (msg.senderId === peerRef.current.id || msg.receiverId === peerRef.current.id)) {
        threadQ.refetch();
      }
    };

    socket.on('connect', onConnect);
    socket.on('typing_start', onTypingStart);
    socket.on('typing_stop', onTypingStop);
    socket.on('receive_message', onReceive);

    return () => {
      socket.off('connect', onConnect);
      socket.off('typing_start', onTypingStart);
      socket.off('typing_stop', onTypingStop);
      socket.off('receive_message', onReceive);
    };
  }, [me?.id, accessToken, chatsQ, threadQ]);

  const handleTyping = (text) => {
    setBody(text);
    if (!me?.id || !peer?.id || !socket.connected) return;
    socket.emit('typing_start', { senderId: me.id, receiverId: peer.id });
    if (typingTimerRef.current) clearTimeout(typingTimerRef.current);
    typingTimerRef.current = setTimeout(() => {
      socket.emit('typing_stop', { senderId: me.id, receiverId: peer.id });
    }, 1500);
  };

  const handleSend = async () => {
    const trimmed = body.trim();
    if (!trimmed || !peer?.id || sending) return;
    try {
      if (socket.connected && me?.id) {
        socket.emit('typing_stop', { senderId: me.id, receiverId: peer.id });
      }
      setBody('');
      await sendMessage({ receiverId: peer.id, body: trimmed }).unwrap();
    } catch (err) {
      setBody(trimmed);
      dispatch(pushToast({ message: err?.data?.error?.message || 'Unable to send message', tone: 'error' }));
    }
  };

  const filteredContacts = useMemo(() => {
    const q = contactSearch.trim().toLowerCase();
    return contacts.filter((c) => !q || `${c.name || ''} ${c.role || ''} ${c.speciality || ''}`.toLowerCase().includes(q));
  }, [contacts, contactSearch]);

  if (peer) {
    return (
      <Screen
        variant="chat"
        edges={['bottom']}
        backgroundColor={colors.bgSunken}
        header={
          <AppBar
            title={peer.name || 'Chat'}
            subtitle={isTyping ? 'Typing...' : String(peer.role || '').replace(/_/g, ' ')}
            onBack={() => setPeer(null)}
          />
        }
        footer={
          <View style={styles.composer}>
            <TextInput
              value={body}
              onChangeText={handleTyping}
              placeholder={`Message ${peer.name}...`}
              placeholderTextColor={colors.textMuted}
              style={styles.composerInput}
              returnKeyType="send"
              onSubmitEditing={handleSend}
            />
            <Pressable
              onPress={handleSend}
              disabled={!body.trim() || sending}
              style={[styles.sendBtn, (!body.trim() || sending) && styles.sendDisabled]}
            >
              <IconSend size={18} color={colors.textInverse} strokeWidth={2} />
            </Pressable>
          </View>
        }
      >
        <FlatList
          data={messages}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.feedContent}
          renderItem={({ item }) => {
            const isMe = item.senderId === me?.id;
            return (
              <View style={[styles.bubbleWrap, isMe ? styles.wrapMine : styles.wrapTheirs]}>
                <View style={[styles.bubble, isMe ? styles.bubbleMine : styles.bubbleTheirs]}>
                  <Text style={[styles.bubbleTxt, isMe && styles.bubbleTxtMine]}>{item.body}</Text>
                </View>
              </View>
            );
          }}
        />
      </Screen>
    );
  }

  return (
    <Screen
      variant="scroll"
      edges={isTabRoot ? [] : ['bottom']}
      refreshing={chatsQ.isFetching}
      onRefresh={chatsQ.refetch}
      backgroundColor={colors.bgSunken}
      header={
        <AppBar
          variant={isTabRoot ? 'root' : 'stack'}
          title={isTabRoot ? 'Blessings' : 'Messages'}
          subtitle={isTabRoot ? undefined : 'Direct chats'}
          onBack={isTabRoot ? undefined : () => navigation.goBack()}
          right={
            <Pressable onPress={() => setNewChatOpen(true)} hitSlop={10} accessibilityLabel="New chat">
              <IconMessagePlus size={standards.sizeIconBar} color={colors.textInverse} strokeWidth={1.75} />
            </Pressable>
          }
        />
      }
    >
      <StateView
        isLoading={chatsQ.isLoading}
        isError={chatsQ.isError}
        isEmpty={!chatsQ.isLoading && chats.length === 0}
        emptyTitle="No conversations yet"
        emptyText="Tap + in the top right to start a chat with Admin, Front Desk, or Parents."
        onRetry={chatsQ.refetch}
      >
        <View style={styles.list}>
          {chats.map((c) => (
            <Card key={c.id} onPress={() => setPeer(c)} style={styles.chatCard}>
              <View style={styles.chatRow}>
                <View style={styles.avatarWrap}>
                  <Avatar id={c.id} uri={c.avatarUrl} name={c.name} role={c.role} size="md" />
                  {c.hasUnread && (
                    <View style={styles.unreadBadge}>
                      <Text style={styles.unreadTxt}>{c.unreadCount || 1}</Text>
                    </View>
                  )}
                </View>
                <View style={styles.chatBody}>
                  <Text style={styles.chatName}>{c.name}</Text>
                  <Text style={styles.chatPreview} numberOfLines={1}>{c.lastMessage || c.role}</Text>
                </View>
                <Badge label={String(c.role || '').replace(/_/g, ' ')} tone="neutral" />
              </View>
            </Card>
          ))}
        </View>
      </StateView>

      <Sheet open={newChatOpen} onClose={() => setNewChatOpen(false)} title="Start New Chat" snapPoints={['70%']}>
        <View style={styles.sheetSearch}>
          <IconSearch size={16} color={colors.textMuted} />
          <BottomSheetTextInput
            value={contactSearch}
            onChangeText={setContactSearch}
            placeholder="Search teacher, admin or parent..."
            placeholderTextColor={colors.textMuted}
            style={styles.sheetInput}
          />
        </View>
        <FlatList
          data={filteredContacts}
          keyExtractor={(item) => item.id}
          style={styles.sheetList}
          renderItem={({ item }) => (
            <Pressable
              onPress={() => {
                setPeer(item);
                setNewChatOpen(false);
              }}
              style={styles.contactRow}
            >
              <Avatar id={item.id} uri={item.avatarUrl} name={item.name} role={item.role} size="sm" />
              <View style={styles.chatBody}>
                <Text style={styles.chatName}>{item.name}</Text>
                <Text style={styles.chatPreview}>{String(item.role || '').replace(/_/g, ' ')}</Text>
              </View>
            </Pressable>
          )}
        />
      </Sheet>
    </Screen>
  );
}

const styles = StyleSheet.create({
  list: { gap: spacing[2] },
  chatCard: { padding: spacing[3] },
  chatRow: { flexDirection: 'row', alignItems: 'center', gap: spacing[3] },
  avatarWrap: { position: 'relative' },
  unreadBadge: {
    position: 'absolute',
    top: -4,
    right: -4,
    minWidth: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: colors.accent,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 4,
  },
  unreadTxt: { fontSize: 10, fontWeight: typography.weight.heavy, color: colors.textPrimary },
  chatBody: { flex: 1, minWidth: 0, gap: 2 },
  chatName: { fontSize: typography.size.md, fontWeight: typography.weight.bold, color: colors.textPrimary },
  chatPreview: { fontSize: typography.size.xs, color: colors.textSecondary },
  feedContent: { padding: spacing.gutter, gap: spacing[2] },
  bubbleWrap: { flexDirection: 'row' },
  wrapMine: { justifyContent: 'flex-end' },
  wrapTheirs: { justifyContent: 'flex-start' },
  bubble: {
    maxWidth: '78%',
    paddingHorizontal: spacing[3],
    paddingVertical: spacing[2],
    borderRadius: radius.md,
  },
  bubbleMine: { backgroundColor: colors.actionPrimary },
  bubbleTheirs: { backgroundColor: colors.bgSurface, borderWidth: 1, borderColor: colors.border },
  bubbleTxt: { fontSize: typography.size.md, color: colors.textPrimary },
  bubbleTxtMine: { color: colors.textInverse },
  composer: { flexDirection: 'row', alignItems: 'center', gap: spacing[2] },
  composerInput: {
    flex: 1,
    minHeight: 44,
    borderRadius: radius.md,
    borderWidth: 1.5,
    borderColor: colors.borderStrong,
    backgroundColor: colors.bgSunken,
    paddingHorizontal: spacing[3],
    fontSize: typography.size.md,
    color: colors.textPrimary,
  },
  sendBtn: {
    width: 44,
    height: 44,
    borderRadius: radius.md,
    backgroundColor: colors.actionPrimary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sendDisabled: { opacity: standards.opacityDisabled },
  sheetSearch: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[2],
    borderWidth: 1,
    borderColor: colors.borderStrong,
    borderRadius: radius.md,
    paddingHorizontal: spacing[3],
    height: 44,
    backgroundColor: colors.bgSunken,
  },
  sheetInput: { flex: 1, fontSize: typography.size.md, color: colors.textPrimary },
  sheetList: { maxHeight: 340 },
  contactRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[3],
    paddingVertical: spacing[3],
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
});
