import { useEffect, useMemo, useRef, useState } from 'react';
import { useSelector } from 'react-redux';
import { IconActivity, IconBell, IconMessageCircle, IconPlus, IconSearch, IconSend } from '@tabler/icons-react';
import { Avatar, Badge, Button, Chip, Modal } from '@shared/ui';
import useToast from '@shared/hooks/useToast';
import { getApiErrorMessage } from '@shared/utils/errorMessage';
import { listenForegroundFcm, registerAdminFcmToken } from '../../../lib/firebase';
import { socket } from '../../../lib/socket';
import {
  useGetChatThreadQuery,
  useGetMonitorHistoryQuery,
  useGetMonitorPairsQuery,
  useGetMyChatsQuery,
  useGetUsersQuery,
  useRegisterDeviceTokenMutation,
  useSendChatMessageMutation,
} from '../../../store/adminApi';
import s from './Messages.module.css';

export const meta = { id: 'A-35', title: 'Messages', path: 'messages', section: 'Overview', states: ['default', 'loading', 'error'] };

export default function A35Messages() {
  const toast = useToast();
  const me = useSelector((st) => st.auth.user);
  const accessToken = useSelector((st) => st.auth.accessToken);

  const [activeTab, setActiveTab] = useState('my_chats');
  const [socketStatus, setSocketStatus] = useState('Disconnected');
  const [fcmStatus, setFcmStatus] = useState(() => (typeof Notification !== 'undefined' ? Notification.permission : 'unsupported'));
  const [searchMyChats, setSearchMyChats] = useState('');
  const [searchMonitor, setSearchMonitor] = useState('');
  const [selectedChatUser, setSelectedChatUser] = useState(null);
  const [selectedMonitorChat, setSelectedMonitorChat] = useState(null);
  const [monitorFrom, setMonitorFrom] = useState('');
  const [monitorTo, setMonitorTo] = useState('');
  const [content, setContent] = useState('');
  const [isTyping, setIsTyping] = useState(false);

  const [showNewChat, setShowNewChat] = useState(false);
  const [newChatSearch, setNewChatSearch] = useState('');
  const [newChatRole, setNewChatRole] = useState('all');

  const selectedPeerRef = useRef(null);
  const typingTimeoutRef = useRef(null);
  const messagesEndRef = useRef(null);

  selectedPeerRef.current = selectedChatUser;

  const chatsQ = useGetMyChatsQuery(undefined, { skip: activeTab !== 'my_chats' });
  const threadQ = useGetChatThreadQuery(selectedChatUser?.id, { skip: !selectedChatUser?.id || activeTab !== 'my_chats' });
  const usersQ = useGetUsersQuery();
  const monitorQ = useGetMonitorPairsQuery(undefined, { skip: activeTab !== 'system_monitor' });
  const monitorHistoryQ = useGetMonitorHistoryQuery(
    {
      user1Id: selectedMonitorChat?.user1?.id,
      user2Id: selectedMonitorChat?.user2?.id,
      ...(monitorFrom ? { from: monitorFrom } : {}),
      ...(monitorTo ? { to: monitorTo } : {}),
    },
    { skip: !selectedMonitorChat || activeTab !== 'system_monitor' }
  );
  const [sendMessage, { isLoading: sending }] = useSendChatMessageMutation();
  const [registerDeviceToken] = useRegisterDeviceTokenMutation();

  const enableFcm = async () => {
    try {
      const res = await registerAdminFcmToken((body) => registerDeviceToken(body).unwrap());
      setFcmStatus(res.status || 'default');
      if (res.status === 'granted') toast('Push notifications enabled');
      else if (res.status === 'denied') toast.error('Browser notification permission blocked');
    } catch (err) {
      toast.error(err?.message || 'Unable to enable FCM push');
    }
  };

  useEffect(() => {
    if (me?.id && typeof Notification !== 'undefined' && Notification.permission === 'granted') {
      registerAdminFcmToken((body) => registerDeviceToken(body).unwrap()).catch(() => {});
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
  const allUsers = Array.isArray(usersQ.data) ? usersQ.data : usersQ.data?.items || [];
  const monitorPairs = Array.isArray(monitorQ.data) ? monitorQ.data : monitorQ.data?.items || [];
  const monitorMessages = Array.isArray(monitorHistoryQ.data) ? monitorHistoryQ.data : monitorHistoryQ.data?.items || [];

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

  const filteredMonitor = useMemo(() => {
    const q = searchMonitor.trim().toLowerCase();
    return monitorPairs.filter((p) => {
      if (!q) return true;
      return `${p.user1?.name || ''} ${p.user2?.name || ''} ${p.lastMessage || ''}`.toLowerCase().includes(q);
    });
  }, [monitorPairs, searchMonitor]);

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
        <div className={s.tabs}>
          <button
            type="button"
            onClick={() => setActiveTab('my_chats')}
            className={[s.tabBtn, activeTab === 'my_chats' ? s.tabActive : ''].join(' ')}
          >
            <IconMessageCircle size={16} /> My Chats
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('system_monitor')}
            className={[s.tabBtn, activeTab === 'system_monitor' ? s.tabActive : ''].join(' ')}
          >
            <IconActivity size={16} /> System Monitor
          </button>
        </div>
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

      {activeTab === 'my_chats' && (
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
      )}

      {activeTab === 'system_monitor' && (
        <div className={s.split}>
          <div className={s.side}>
            <div className={s.sideHead}>
              <h3>
                <IconActivity size={16} color="#dc2626" /> All Conversations
              </h3>
            </div>
            <div className={s.sideSearch}>
              <label className={s.searchBox}>
                <IconSearch size={14} />
                <input
                  placeholder="Search users..."
                  value={searchMonitor}
                  onChange={(e) => setSearchMonitor(e.target.value)}
                />
              </label>
            </div>
            <div className={s.list}>
              {filteredMonitor.map((chat) => (
                <button
                  key={chat.id}
                  type="button"
                  onClick={() => setSelectedMonitorChat(chat)}
                  className={[s.item, selectedMonitorChat?.id === chat.id ? s.itemMonitorActive : ''].join(' ')}
                >
                  <span className={s.itemBody}>
                    <span className={s.itemTop}>
                      <b>
                        {chat.user1?.name} ({String(chat.user1?.role || '').replace(/_/g, ' ')})
                      </b>
                      <small>{chat.messageCount} msgs</small>
                    </span>
                    <span style={{ fontSize: 11, color: '#64748b' }}>
                      ↔ {chat.user2?.name} ({String(chat.user2?.role || '').replace(/_/g, ' ')})
                    </span>
                    <span className={s.itemPreview}>{chat.lastMessage}</span>
                  </span>
                </button>
              ))}
              {filteredMonitor.length === 0 && (
                <div className={s.emptyState}>
                  <p>No system conversations recorded yet.</p>
                </div>
              )}
            </div>
          </div>

          <div className={s.chatPane}>
            {selectedMonitorChat ? (
              <>
                <div className={s.chatHead}>
                  <div className={s.chatPeer}>
                    <div>
                      <b>
                        {selectedMonitorChat.user1?.name} ↔ {selectedMonitorChat.user2?.name}
                      </b>
                      <small>
                        {String(selectedMonitorChat.user1?.role || '').replace(/_/g, ' ')} &amp;{' '}
                        {String(selectedMonitorChat.user2?.role || '').replace(/_/g, ' ')}
                      </small>
                    </div>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                    <input
                      type="date"
                      value={monitorFrom}
                      onChange={(e) => setMonitorFrom(e.target.value)}
                      style={{ height: 32, padding: '0 8px', border: '1px solid var(--color-border-strong)', borderRadius: 4, fontSize: 12 }}
                    />
                    <span style={{ fontSize: 12, color: '#64748b' }}>to</span>
                    <input
                      type="date"
                      value={monitorTo}
                      onChange={(e) => setMonitorTo(e.target.value)}
                      style={{ height: 32, padding: '0 8px', border: '1px solid var(--color-border-strong)', borderRadius: 4, fontSize: 12 }}
                    />
                  </div>
                </div>
                <div className={s.feed}>
                  {monitorMessages.map((msg) => {
                    const isUser1 = msg.senderId === selectedMonitorChat.user1?.id;
                    return (
                      <div key={msg.id} className={isUser1 ? s.rowTheirs : s.rowMine}>
                        <div className={[s.bubble, isUser1 ? s.theirs : s.mine].join(' ')}>
                          <div className={s.bubbleSender} style={!isUser1 ? { color: '#d1fae5' } : undefined}>
                            {msg.senderName} ({String(msg.senderRole || '').replace(/_/g, ' ')})
                          </div>
                          <div style={{ whiteSpace: 'pre-wrap' }}>{msg.body}</div>
                          <div className={s.bubbleTime}>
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
                  {monitorMessages.length === 0 && (
                    <div className={s.emptyState}>
                      <p>No messages in this date range.</p>
                    </div>
                  )}
                </div>
              </>
            ) : (
              <div className={s.emptyState}>
                <IconActivity size={42} stroke={1.4} />
                <h4>System Chat Monitor</h4>
                <p>Select any conversation on the left to inspect message history.</p>
              </div>
            )}
          </div>
        </div>
      )}

      <Modal open={showNewChat} onClose={() => setShowNewChat(false)} title="Start New Chat" size="md">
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
