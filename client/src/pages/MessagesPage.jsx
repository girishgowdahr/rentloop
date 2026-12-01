import { useEffect, useState, useRef } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { Send, MessageSquare, Circle } from 'lucide-react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useSocket } from '../context/SocketContext';
import { useToast } from '../context/ToastContext';
import { formatDateTime } from '../utils/formatters';

export const MessagesPage = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const { user } = useAuth();
  const { socket, onlineUsers } = useSocket();
  const { showToast } = useToast();

  const [conversations, setConversations] = useState([]);
  const [activeId, setActiveId] = useState(searchParams.get('conversation') || '');
  const [messages, setMessages] = useState([]);
  const [text, setText] = useState('');
  const [typingUser, setTypingUser] = useState('');
  const [loading, setLoading] = useState(true);
  const bottomRef = useRef(null);
  const typingTimerRef = useRef(null);

  useEffect(() => {
    const loadConversations = async () => {
      try {
        const { data } = await api.get('/chat/conversations');
        const list = data.conversations || [];
        setConversations(list);
        if (!activeId && list.length > 0) {
          setActiveId(list[0]._id);
        }
      } catch (err) {
        showToast(err.message, 'error');
      } finally {
        setLoading(false);
      }
    };
    loadConversations();
  }, [activeId, showToast]);

  useEffect(() => {
    if (!activeId) return;
    setSearchParams({ conversation: activeId }, { replace: true });

    api
      .get(`/chat/conversations/${activeId}/messages`)
      .then(({ data }) => setMessages(data.messages || []))
      .catch((err) => showToast(err.message, 'error'));

    if (socket) {
      socket.emit('chat:join', { conversationId: activeId });
      socket.emit('chat:mark_read', { conversationId: activeId });
    }

    return () => {
      if (socket) {
        socket.emit('chat:leave', { conversationId: activeId });
      }
    };
  }, [activeId, socket, setSearchParams, showToast]);

  useEffect(() => {
    if (!socket) return;

    const handleNewMessage = ({ conversationId, message }) => {
      if (conversationId === activeId) {
        setMessages((prev) => {
          if (prev.some((m) => m._id === message._id)) return prev;
          return [...prev, message];
        });
        socket.emit('chat:mark_read', { conversationId });
      }
      setConversations((prev) =>
        prev.map((c) =>
          c._id === conversationId
            ? { ...c, lastMessage: message, lastMessageAt: message.createdAt }
            : c
        )
      );
    };

    const handleTyping = ({ conversationId, userId, userName, isTyping }) => {
      if (conversationId === activeId && userId !== user?._id) {
        setTypingUser(isTyping ? `${userName} is typing...` : '');
      }
    };

    socket.on('chat:message', handleNewMessage);
    socket.on('chat:typing', handleTyping);

    return () => {
      socket.off('chat:message', handleNewMessage);
      socket.off('chat:typing', handleTyping);
    };
  }, [socket, activeId, user]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleInputChange = (val) => {
    setText(val);
    if (!socket || !activeId) return;
    socket.emit('chat:typing', { conversationId: activeId, isTyping: true });
    clearTimeout(typingTimerRef.current);
    typingTimerRef.current = setTimeout(() => {
      socket.emit('chat:typing', { conversationId: activeId, isTyping: false });
    }, 1200);
  };

  const handleSend = async (e) => {
    e.preventDefault();
    if (!text.trim() || !activeId) return;
    const content = text.trim();
    setText('');

    if (socket && socket.connected) {
      socket.emit('chat:send', { conversationId: activeId, content }, (ack) => {
        if (ack && !ack.ok) {
          showToast(ack.error || 'Failed to send message', 'error');
        }
      });
    } else {
      try {
        const { data } = await api.post(`/chat/conversations/${activeId}/messages`, {
          content,
        });
        setMessages((prev) => [...prev, data.message]);
      } catch (err) {
        showToast(err.message, 'error');
      }
    }
  };

  const activeConvo = conversations.find((c) => c._id === activeId);
  const otherParticipant = activeConvo?.participants?.find(
    (p) => String(p._id) !== String(user?._id)
  );
  const isOtherOnline = otherParticipant
    ? onlineUsers[otherParticipant._id] ?? otherParticipant.isOnline
    : false;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <h1 className="font-display text-2xl font-bold text-slate-900 mb-6">
        Real-Time Messages
      </h1>

      <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden grid grid-cols-1 md:grid-cols-3 min-h-[540px]">
        {/* Left Conversation List */}
        <div className="border-r border-slate-200 divide-y divide-slate-100 overflow-y-auto max-h-[600px]">
          {loading ? (
            <div className="p-6 text-sm text-slate-500">Loading conversations...</div>
          ) : conversations.length === 0 ? (
            <div className="p-8 text-center text-sm text-slate-500">
              <MessageSquare className="w-8 h-8 text-slate-300 mx-auto mb-2" />
              No conversations yet. Message an owner from any product page!
            </div>
          ) : (
            conversations.map((c) => {
              const peer = c.participants?.find(
                (p) => String(p._id) !== String(user?._id)
              );
              const peerOnline = peer ? onlineUsers[peer._id] ?? peer.isOnline : false;
              return (
                <button
                  key={c._id}
                  type="button"
                  onClick={() => setActiveId(c._id)}
                  className={`w-full text-left p-4 hover:bg-slate-50 transition flex items-start gap-3 ${
                    c._id === activeId ? 'bg-indigo-50/70' : ''
                  }`}
                >
                  <div className="relative shrink-0">
                    <div className="w-10 h-10 rounded-full bg-indigo-900 text-white font-bold flex items-center justify-center text-sm">
                      {peer?.name?.charAt(0) || 'U'}
                    </div>
                    <Circle
                      className={`w-3 h-3 absolute -bottom-0.5 -right-0.5 ${
                        peerOnline
                          ? 'text-emerald-500 fill-emerald-500'
                          : 'text-slate-300 fill-slate-300'
                      }`}
                    />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <p className="font-semibold text-sm text-slate-900 truncate">
                        {peer?.name || 'RentLoop User'}
                      </p>
                      <span className="text-[10px] uppercase font-semibold text-slate-400">
                        {peer?.role}
                      </span>
                    </div>
                    {c.product && (
                      <p className="text-xs text-indigo-700 font-medium truncate">
                        {c.product.title}
                      </p>
                    )}
                    <p className="text-xs text-slate-500 truncate mt-0.5">
                      {c.lastMessage?.content || 'Start chatting...'}
                    </p>
                  </div>
                </button>
              );
            })
          )}
        </div>

        {/* Right Chat Pane */}
        <div className="md:col-span-2 flex flex-col max-h-[600px]">
          {activeConvo ? (
            <>
              <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between bg-slate-50/60">
                <div>
                  <div className="flex items-center gap-2">
                    <h2 className="font-semibold text-slate-900">
                      {otherParticipant?.name}
                    </h2>
                    <span
                      className={`text-[11px] font-semibold px-2 py-0.5 rounded-full ${
                        isOtherOnline
                          ? 'bg-emerald-100 text-emerald-800'
                          : 'bg-slate-200 text-slate-600'
                      }`}
                    >
                      {isOtherOnline ? 'Online' : 'Offline'}
                    </span>
                  </div>
                  {activeConvo.product && (
                    <Link
                      to={`/products/${activeConvo.product._id}`}
                      className="text-xs text-indigo-700 hover:underline"
                    >
                      Listing: {activeConvo.product.title}
                    </Link>
                  )}
                </div>
              </div>

              <div className="flex-1 overflow-y-auto p-6 space-y-3 bg-slate-50/30">
                {messages.map((msg) => {
                  const mine = String(msg.sender?._id || msg.sender) === String(user?._id);
                  return (
                    <div
                      key={msg._id}
                      className={`flex ${mine ? 'justify-end' : 'justify-start'}`}
                    >
                      <div
                        className={`max-w-[75%] rounded-2xl px-4 py-2.5 text-sm shadow-sm ${
                          mine
                            ? 'bg-indigo-900 text-white rounded-br-sm'
                            : 'bg-white border border-slate-200 text-slate-900 rounded-bl-sm'
                        }`}
                      >
                        <p>{msg.content}</p>
                        <p
                          className={`text-[10px] mt-1 ${
                            mine ? 'text-indigo-200' : 'text-slate-400'
                          }`}
                        >
                          {formatDateTime(msg.createdAt)}
                        </p>
                      </div>
                    </div>
                  );
                })}
                {typingUser && (
                  <p className="text-xs italic text-slate-500">{typingUser}</p>
                )}
                <div ref={bottomRef} />
              </div>

              <form
                onSubmit={handleSend}
                className="p-4 border-t border-slate-200 bg-white flex gap-2"
              >
                <input
                  type="text"
                  value={text}
                  onChange={(e) => handleInputChange(e.target.value)}
                  placeholder="Write a message..."
                  className="flex-1 px-4 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-indigo-600"
                />
                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-sm flex items-center gap-1.5"
                >
                  <Send className="w-4 h-4" /> Send
                </button>
              </form>
            </>
          ) : (
            <div className="flex-1 flex items-center justify-center text-sm text-slate-500">
              Select a conversation to begin messaging
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
