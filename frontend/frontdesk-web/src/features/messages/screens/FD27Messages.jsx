import { useEffect, useMemo, useRef, useState } from 'react';
import { useSelector } from 'react-redux';
import { IconBell, IconMessageCircle, IconPlus, IconSearch, IconSend } from '@tabler/icons-react';
import { Avatar, Badge, Button, Chip, Modal } from '@shared/ui';
import useToast from '@shared/hooks/useToast';
import { getApiErrorMessage } from '@shared/utils/errorMessage';
import { listenForegroundFcm, registerFrontdeskFcmToken } from '../../../lib/firebase';
import { socket } from '../../../lib/socket';
import {
  useGetChatContactsQuery,
  useGetChatThreadQuery,
  useGetMyChatsQuery,
  useRegisterDeviceTokenMutation,
  useSendChatMessageMutation,
} from '../../../store/deskApi';
import s from './Messages.module.css';

export const meta = { id: 'FD-27', title: 'Messages', path: 'messages', section: 'Operations', states: ['default', 'loading', 'error'] };

export default function FD27Messages() {
  const toast = useToast();
  const me = useSelector((st) => st.auth.user);
  const accessToken = useSelector((st) => st.auth.accessToken);

  const [socketStatus, setSocketStatus] = useState('Disconnected');
  const [fcmStatus, setFcmStatus] = useState(() => (typeof Notification !== 'undefined' ? Notification.permission : 'unsupported'));
  const [searchMyChats, setSearchMyChats] = useState('');
  const [selectedChatUser, setSelectedChatUser] = useState(null);
  const [content, setContent] = useState('');
  const [isTyping, setIsTyping] = useState(false);

  const [showNewChat, setShowNewChat] = useState(false);
  const [newChatSearch, setNewChatSearch] = useState('');
  const [newChatRole, setNewChatRole] = useState('all');

  const selectedPeerRef = useRef(null);
  const typingTimeoutRef = useRef(null);
  const messagesEndRef = useRef(null);

  selectedPeerRef.current = selectedChatUser;

  const chatsQ = useGetMyChatsQuery();
  const threadQ = useGetChatThreadQuery(selectedChatUser?.id, { skip: !selectedChatUser?.id });
  const contactsQ = useGetChatContactsQuery();
  const [sendMessage, { isLoading: sending }] = useSendChatMessageMutation();
  const [registerDeviceToken] = useRegisterDeviceTokenMutation();

  const enableFcm = async () => {
    try {
      const res = await registerFrontdeskFcmToken((body) => registerDeviceToken(body).unwrap());
      setFcmStatus(res.status || 'default');
      if (res.status === 'granted') toast('Push notifications enabled');
      else if (res.status === 'denied') toast.error('Browser notification permission blocked');
    } catch (err) {
      toast.error(err?.message || 'Unable to enable FCM push');
    }
  };

  useEffect(() => {
    if (me?.id && typeof Notification !== 'undefined' && Notification.permission === 'granted') {
      registerFrontdeskFcmToken((body) => registerDeviceToken(body).unwrap()).catch(() => {});
    }
    let unsub = () => {};
    listenForegroundFcm((payload) => {
      const title = payload?.notification?.title || 'New Message';
      const body = payload?.notification?.body || '';
      toast(`${title}: ${body}`);
    }).then((fn) => {
      unsub = fn;
    });
    return () => unsub();
  }, [me?.id]);

  const chatList = Array.isArray(chatsQ.data) ? chatsQ.data : chatsQ.data?.items || [];
  const threadMessages = Array.isArray(threadQ.data) ? threadQ.data : threadQ.data?.items || [];
  const allUsers = Array.isArray(contactsQ.data) ? contactsQ.data : contactsQ.data?.items || [];

  useEffect(() => {
    if (!me?.id) return undefined;
    socket.auth = { token: accessToken };
    if (!socket.connected) {
      socket.connect();
    } else {
      setSocketStatus('Connected');
      socket.emit('identify', me.id);
    }

    const onConnect = () => {
      setSocketStatus('Connected');
      socket.emit('identify', me.id);
      if (selectedPeerRef.current?.id) {
        socket.emit('join_chat', { senderId: me.id, receiverId: selectedPeerRef.current.id });
      }
    };
    const onDisconnect = () => setSocketStatus('Disconnected');
    const onTypingStart = ({ senderId } = {}) => {
      if (selectedPeerRef.current?.id && senderId === selectedPeerRef.current.id) {
        setIsTyping(true);
      }
    };
    const onTypingStop = ({ senderId } = {}) => {
      if (!selectedPeerRef.current?.id || senderId === selectedPeerRef.current.id) {
        setIsTyping(false);
      }
    };
    const onReceiveMessage = (msg) => {
      setIsTyping(false);
      chatsQ.refetch();
      if (
        selectedPeerRef.current?.id &&
        (msg.senderId === selectedPeerRef.current.id || msg.receiverId === selectedPeerRef.current.id)
      ) {
        threadQ.refetch();
      }
    };

    socket.on('connect', onConnect);
    socket.on('disconnect', onDisconnect);
    socket.on('typing_start', onTypingStart);
    socket.on('typing_stop', onTypingStop);
    socket.on('receive_message', onReceiveMessage);

    return () => {
      socket.off('connect', onConnect);
      socket.off('disconnect', onDisconnect);
      socket.off('typing_start', onTypingStart);
      socket.off('typing_stop', onTypingStop);
      socket.off('receive_message', onReceiveMessage);
    };
  }, [me?.id, accessToken]);

  useEffect(() => {
    if (me?.id && selectedChatUser?.id && socket.connected) {
      socket.emit('join_chat', { senderId: me.id, receiverId: selectedChatUser.id });
    }
    setIsTyping(false);
  }, [me?.id, selectedChatUser?.id]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [threadMessages.length, selectedChatUser?.id]);

  const filteredChats = useMemo(() => {
    const q = searchMyChats.trim().toLowerCase();
    return chatList.filter((u) => !q || `${u.name || ''} ${u.role || ''} ${u.lastMessage || ''}`.toLowerCase().includes(q));
  }, [chatList, searchMyChats]);

  const newChatUsers = useMemo(() => {
    const q = newChatSearch.trim().toLowerCase();
    return allUsers.filter((u) => {
      if (u.id === me?.id) return false;
      if (newChatRole !== 'all' && u.role !== newChatRole) return false;
      if (q && !`${u.name || ''} ${u.mobile || ''} ${u.role || ''} ${u.speciality || ''}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [allUsers, me?.id, newChatRole, newChatSearch]);

  const handleTextChange = (e) => {
    setContent(e.target.value);
    if (!me?.id || !selectedChatUser?.id || !socket.connected) return;
    socket.emit('typing_start', { senderId: me.id, receiverId: selectedChatUser.id });
    if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
    typingTimeoutRef.current = setTimeout(() => {
      socket.emit('typing_stop', { senderId: me.id, receiverId: selectedChatUser.id });
    }, 1500);
  };

  const handleSend = async (e) => {
    if (e) e.preventDefault();
    const text = content.trim();
    if (!text || !selectedChatUser?.id || sending) return;
    try {
      if (socket.connected && me?.id) {
        socket.emit('typing_stop', { senderId: me.id, receiverId: selectedChatUser.id });
      }
      setContent('');
      await sendMessage({ receiverId: selectedChatUser.id, body: text }).unwrap();
    } catch (err) {
      setContent(text);
      toast.error(getApiErrorMessage(err, 'Unable to send message'));
    }
  };

  return (
    <div className={s.wrap}>
      <div className={s.topBar}>
        <strong style={{ fontSize: 15 }}>Direct Messages</strong>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          {fcmStatus !== 'granted' && (
            <Button size="xs" block={false} variant="outline" onClick={enableFcm}>
              <IconBell size={13} />Enable Push
            </Button>
          )}
          <Badge tone={fcmStatus === 'granted' ? 'success' : 'neutral'}>
            FCM: {fcmStatus}
          </Badge>
          <Badge tone={socketStatus === 'Connected' ? 'success' : 'warn'}>
            Live Socket: {socketStatus}
          </Badge>
        </div>
      </div>

      <div className={s.split}>
        <div className={s.side}>
          <div className={s.sideHead}>
            <h3>Messages</h3>
            <Button size="xs" block={false} onClick={() => setShowNewChat(true)}>
              <IconPlus size={13} />New Chat
            </Button>
          </div>
          <div className={s.sideSearch}>
            <label className={s.searchBox}>
              <IconSearch size={14} />
              <input
                placeholder="Search chats..."
                value={searchMyChats}
                onChange={(e) => setSearchMyChats(e.target.value)}
              />
            </label>
          </div>
          <div className={s.list}>
            {filteredChats.map((u) => {
              const isUnread = u.hasUnread && selectedChatUser?.id !== u.id;
              return (
                <button
                  key={u.id}
                  type="button"
                  onClick={() => setSelectedChatUser(u)}
                  className={[s.item, selectedChatUser?.id === u.id ? s.itemActive : ''].join(' ')}
                >
                  <span className={s.avatarWrap}>
                    <Avatar id={u.avatarUrl || u.id} name={u.name} size="sm" />
                    {isUnread && <span className={s.unreadDot}>{u.unreadCount || 1}</span>}
                  </span>
                  <span className={s.itemBody}>
                    <span className={s.itemTop}>
                      <b>{u.name}</b>
                      <small>
                        {u.lastMessageAt
                          ? new Date(u.lastMessageAt).toLocaleDateString('en-IN', { month: 'short', day: 'numeric' })
                          : ''}
                      </small>
                    </span>
                    <span className={[s.itemPreview, isUnread ? s.itemPreviewUnread : ''].join(' ')}>
                      {u.lastMessage || String(u.role || '').replace(/_/g, ' ')}
                    </span>
                  </span>
                </button>
              );
            })}
            {filteredChats.length === 0 && (
              <div className={s.emptyState}>
                <p>No active conversations.</p>
              </div>
            )}
          </div>
        </div>

        <div className={s.chatPane}>
          {selectedChatUser ? (
            <>
              <div className={s.chatHead}>
                <div className={s.chatPeer}>
                  <Avatar id={selectedChatUser.avatarUrl || selectedChatUser.id} name={selectedChatUser.name} size="sm" />
                  <div>
                    <b>{selectedChatUser.name}</b>
                    <small>
                      {String(selectedChatUser.role || '').replace(/_/g, ' ')}
                      {isTyping && <span className={s.typing}>Typing...</span>}
                    </small>
                  </div>
                </div>
              </div>

              <div className={s.feed}>
                {threadMessages.map((msg) => {
                  const isMe = msg.senderId === me?.id;
                  return (
                    <div key={msg.id} className={isMe ? s.rowMine : s.rowTheirs}>
                      <div className={[s.bubble, isMe ? s.mine : s.theirs].join(' ')}>
                        <div style={{ whiteSpace: 'pre-wrap' }}>{msg.body}</div>
                        <div className={s.bubbleTime} style={{ textAlign: isMe ? 'right' : 'left' }}>
                          {new Date(msg.createdAt).toLocaleString('en-IN', {
                            month: 'short',
                            day: 'numeric',
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </div>
                      </div>
                    </div>
                  );
                })}
                {threadMessages.length === 0 && (
                  <div className={s.emptyState}>
                    <p>Say hello to {selectedChatUser.name}!</p>
                  </div>
                )}
                <div ref={messagesEndRef} />
              </div>

              <form className={s.composer} onSubmit={handleSend}>
                <input
                  value={content}
                  onChange={handleTextChange}
                  placeholder={`Message ${selectedChatUser.name}...`}
                />
                <Button type="submit" size="sm" block={false} loading={sending} disabled={sending || !content.trim()}>
                  <IconSend size={15} />Send
                </Button>
              </form>
            </>
          ) : (
            <div className={s.emptyState}>
              <IconMessageCircle size={42} stroke={1.4} />
              <h4>Your Messages</h4>
              <p>Select a chat to start messaging or click + New Chat.</p>
            </div>
          )}
        </div>
      </div>

      <Modal open={showNewChat} onClose={() => setShowNewChat(false)} title="Start New Chat" width="md">
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <label className={s.searchBox}>
            <IconSearch size={14} />
            <input
              placeholder="Search teacher, parent or staff..."
              value={newChatSearch}
              onChange={(e) => setNewChatSearch(e.target.value)}
            />
          </label>
          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
            {[
              ['all', 'All'],
              ['therapist', 'Teachers'],
              ['parent', 'Parents'],
              ['front_desk', 'Front Desk'],
              ['admin', 'Admins'],
            ].map(([val, lbl]) => (
              <Chip key={val} active={newChatRole === val} onClick={() => setNewChatRole(val)}>
                {lbl}
              </Chip>
            ))}
          </div>
          <div style={{ maxHeight: 320, overflowY: 'auto', border: '1px solid var(--color-border)', borderRadius: 6 }}>
            {newChatUsers.map((u) => (
              <button
                key={u.id}
                type="button"
                className={s.item}
                onClick={() => {
                  setSelectedChatUser(u);
                  setShowNewChat(false);
                }}
              >
                <Avatar id={u.avatarUrl || u.id} name={u.name} size="sm" />
                <span className={s.itemBody}>
                  <span className={s.itemTop}>
                    <b>{u.name}</b>
                    <Badge tone="brand">{String(u.role || '').replace(/_/g, ' ')}</Badge>
                  </span>
                  <span className={s.itemPreview}>{u.speciality || u.mobile || 'User'}</span>
                </span>
              </button>
            ))}
            {newChatUsers.length === 0 && (
              <div className={s.emptyState}>
                <p>No users match your search.</p>
              </div>
            )}
          </div>
        </div>
      </Modal>
    </div>
  );
}
