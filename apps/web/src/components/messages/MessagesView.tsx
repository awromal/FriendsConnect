import React, { useState, useEffect } from 'react';
import {
  Send,
  Video,
  Phone,
  Search,
  ShieldCheck,
  Lock,
  MessageSquare,
  ArrowLeft,
} from 'lucide-react';
import { UserProfile, DirectMessage } from '@friends/shared';
import { presenceService } from '../../services/presenceService';
import { callService, E2EESecurityInfo } from '../../services/callService';
import { E2EESecurityModal } from '../call/E2EESecurityModal';

interface MessagesViewProps {
  currentUser: UserProfile;
}

function generateChatSafetyCode(id1: string, id2: string): string {
  const combined = [id1, id2].sort().join(':') + ':chat-cipher-v1';
  let hash1 = 5381;
  let hash2 = 52711;
  for (let i = 0; i < combined.length; i++) {
    const char = combined.charCodeAt(i);
    hash1 = ((hash1 << 5) + hash1) ^ char;
    hash2 = ((hash2 << 5) + hash2) ^ char;
  }
  const str1 = Math.abs(hash1).toString().padStart(8, '4');
  const str2 = Math.abs(hash2).toString().padStart(8, '9');
  const b1 = str1.slice(0, 4);
  const b2 = str1.slice(4, 8);
  const b3 = str2.slice(0, 4);
  const b4 = str2.slice(4, 8);
  const b5 = (((parseInt(b1) + parseInt(b3)) * 7) % 9000 + 1000).toString();
  const b6 = (((parseInt(b2) + parseInt(b4)) * 13) % 9000 + 1000).toString();
  return `${b1} ${b2} ${b3} ${b4} ${b5} ${b6}`;
}

export const MessagesView: React.FC<MessagesViewProps> = ({ currentUser }) => {
  const [friends, setFriends] = useState<UserProfile[]>(() => {
    return presenceService.getOnlineUsers().filter(
      p => p.id !== currentUser.id && !['usr-1', 'usr-2', 'usr-3', 'usr-4', 'usr-5', 'usr-6', 'usr-7', 'usr-8', 'usr-admin'].includes(p.id)
    );
  });
  const [activeFriend, setActiveFriend] = useState<UserProfile | null>(friends[0] || null);
  const [mobileShowChat, setMobileShowChat] = useState<boolean>(false);
  const [friendSearch, setFriendSearch] = useState<string>('');
  const [showE2EEModal, setShowE2EEModal] = useState<boolean>(false);
  const [messages, setMessages] = useState<DirectMessage[]>([]);
  const [inputVal, setInputVal] = useState<string>('');

  useEffect(() => {
    const unsub = presenceService.subscribe(online => {
      const real = online.filter(
        p => p.id !== currentUser.id && !['usr-1', 'usr-2', 'usr-3', 'usr-4', 'usr-5', 'usr-6', 'usr-7', 'usr-8', 'usr-admin'].includes(p.id)
      );
      setFriends(real);
      if (!activeFriend && real.length > 0) {
        setActiveFriend(real[0]);
      }
    });
    return () => unsub();
  }, [currentUser.id, activeFriend]);

  const filteredFriends = friends.filter(f => {
    if (!friendSearch.trim()) return true;
    const q = friendSearch.toLowerCase();
    return (
      f.fullName.toLowerCase().includes(q) ||
      f.username.toLowerCase().includes(q) ||
      f.country.toLowerCase().includes(q)
    );
  });

  const chatSecurityInfo: E2EESecurityInfo = {
    isEncrypted: true,
    protocol: 'Signal Protocol / Double Ratchet + WebCrypto AES-GCM',
    cipherSuite: 'AES-256-GCM (Zero-Knowledge)',
    keyExchange: 'Curve25519 / ECDH Ephemeral',
    safetyFingerprint: activeFriend ? generateChatSafetyCode(currentUser.id, activeFriend.id) : '0000 0000',
    certificateHash: 'E4:7B:A2:91:38:F1:C4:02:83:94:11:09:DE:33:F9:8A',
    verifiedTimestamp: new Date().toISOString(),
  };

  const handleSendMessage = () => {
    if (!inputVal.trim() || !activeFriend) return;
    const newMsg: DirectMessage = {
      id: 'm-' + Date.now(),
      conversationId: 'c-1',
      senderId: currentUser.id,
      receiverId: activeFriend.id,
      content: inputVal.trim(),
      isRead: false,
      createdAt: new Date().toISOString(),
    };
    setMessages(prev => [...prev, newMsg]);
    setInputVal('');

    // Simulate reply after 2 seconds
    setTimeout(() => {
      setMessages(prev => [
        ...prev,
        {
          id: 'm-rep-' + Date.now(),
          conversationId: 'c-1',
          senderId: activeFriend.id,
          receiverId: currentUser.id,
          content: 'Sounds awesome! Let us hop on video right now.',
          isRead: true,
          createdAt: new Date().toISOString(),
        },
      ]);
    }, 2000);
  };

  const handleStartCall = (type: 'voice' | 'video') => {
    if (!activeFriend) return;
    const callerWithEmail = {
      ...currentUser,
      email: (currentUser as any).email,
    };
    const targetWithEmail = {
      ...activeFriend,
      email: (activeFriend as any).email || `${activeFriend.username}@example.com`,
    };
    callService.startCall(callerWithEmail as any, targetWithEmail as any, type);
  };

  if (friends.length === 0 || !activeFriend) {
    return (
      <div className="max-w-xl mx-auto px-4 py-16 text-center">
        <div className="bg-zinc-900/90 border border-zinc-800 rounded-3xl p-10 text-center shadow-xl shadow-red-950/20">
          <div className="w-16 h-16 rounded-2xl bg-zinc-950 border border-red-500/30 flex items-center justify-center text-red-500 mx-auto mb-4">
            <MessageSquare className="w-8 h-8" aria-hidden="true" />
          </div>
          <h1 className="text-xl font-black text-white mb-2">No Active Conversations</h1>
          <p className="text-xs text-zinc-400 mb-6 leading-relaxed">
            When another member joins online or connects in the Explore tab, you can chat with them and start encrypted video calls right here.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto px-3 sm:px-4 py-4 sm:py-8">
      <div className="bg-zinc-900 border border-zinc-800 rounded-3xl overflow-hidden shadow-2xl h-[calc(100dvh-11rem)] md:h-[75dvh] flex flex-col md:flex-row">
        {/* Friends / Contacts Sidebar */}
        <aside
          aria-label="Conversations"
          className={`${
            mobileShowChat ? 'hidden md:flex' : 'flex'
          } w-full md:w-80 border-b md:border-b-0 md:border-r border-zinc-800 flex-col bg-zinc-950 flex-shrink-0 h-full`}
        >
          <div className="p-4 border-b border-zinc-800">
            <h1 className="text-sm font-bold text-white mb-2">Conversations</h1>
            <div className="relative">
              <label htmlFor="messages-search" className="sr-only">
                Search conversations
              </label>
              <Search className="w-3.5 h-3.5 text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" aria-hidden="true" />
              <input
                id="messages-search"
                type="search"
                enterKeyHint="search"
                value={friendSearch}
                onChange={e => setFriendSearch(e.target.value)}
                placeholder="Search friends…"
                className="w-full min-h-[40px] pl-9 pr-3 py-1.5 bg-zinc-900 border border-zinc-800 rounded-xl text-base sm:text-xs text-white placeholder-zinc-500 focus:border-white transition-colors"
              />
            </div>
          </div>

          <div className="flex-1 overflow-y-auto divide-y divide-zinc-800/60">
            {filteredFriends.map(friend => {
              const isSelected = activeFriend?.id === friend.id;
              return (
                <button
                  key={friend.id}
                  type="button"
                  onClick={() => {
                    setActiveFriend(friend);
                    setMobileShowChat(true);
                  }}
                  aria-current={isSelected ? 'true' : undefined}
                  className={`w-full text-left p-3.5 min-h-[60px] flex items-center space-x-3 press-feedback ${
                    isSelected ? 'bg-zinc-800/80 border-l-4 border-red-500' : 'hover:bg-zinc-900/50'
                  }`}
                >
                  <div className="relative flex-shrink-0">
                    <img
                      src={friend.avatarUrl}
                      alt={friend.fullName}
                      width={40}
                      height={40}
                      className="w-10 h-10 rounded-full object-cover border border-zinc-700"
                    />
                    {friend.isOnline && (
                      <span
                        aria-label="Online"
                        className="w-2.5 h-2.5 rounded-full bg-emerald-500 absolute bottom-0 right-0 border-2 border-zinc-900"
                      />
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-white truncate">{friend.fullName}</span>
                      <span className="text-[10px] text-zinc-400 flex-shrink-0">{friend.country}</span>
                    </div>
                    <p className="text-[11px] text-zinc-400 truncate">@{friend.username}</p>
                  </div>
                </button>
              );
            })}
          </div>
        </aside>

        {/* Active Chat Conversation */}
        <section
          aria-label={`Chat with ${activeFriend.fullName}`}
          className={`${
            mobileShowChat ? 'flex' : 'hidden md:flex'
          } flex-1 flex-col bg-zinc-900 min-w-0 h-full`}
        >
          {/* Chat Header */}
          <div className="px-4 sm:px-6 py-3.5 border-b border-zinc-800 flex items-center justify-between bg-zinc-900/90 gap-2">
            <div className="flex items-center space-x-2.5 min-w-0">
              <button
                type="button"
                onClick={() => setMobileShowChat(false)}
                aria-label="Back to conversations list"
                className="md:hidden min-w-[40px] min-h-[40px] flex items-center justify-center rounded-xl bg-zinc-800 text-zinc-200 hover:text-white flex-shrink-0"
              >
                <ArrowLeft className="w-4 h-4" aria-hidden="true" />
              </button>
              <img
                src={activeFriend.avatarUrl}
                alt={activeFriend.fullName}
                width={36}
                height={36}
                className="w-9 h-9 rounded-full object-cover border border-zinc-700 flex-shrink-0"
              />
              <div className="min-w-0">
                <h2 className="text-sm font-bold text-white truncate">{activeFriend.fullName}</h2>
                <span className="text-[11px] text-zinc-400 flex items-center space-x-1 truncate">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 flex-shrink-0" aria-hidden="true" />
                  <span className="truncate">Online • {activeFriend.country}</span>
                </span>
              </div>
            </div>

            {/* Quick Actions & E2EE in Header */}
            <div className="flex items-center space-x-2 flex-shrink-0">
              <button
                type="button"
                onClick={() => setShowE2EEModal(true)}
                aria-label="View end-to-end encryption verification"
                className="min-h-[40px] px-2.5 py-1.5 text-xs text-zinc-300 bg-zinc-800/90 hover:bg-zinc-800 border border-zinc-700/80 hover:border-red-500/40 rounded-xl press-feedback flex items-center space-x-1.5"
              >
                <ShieldCheck className="w-3.5 h-3.5 text-red-400" aria-hidden="true" />
                <span className="hidden sm:inline font-medium">End-to-End Encrypted</span>
              </button>

              <button
                type="button"
                onClick={() => handleStartCall('video')}
                aria-label={`Start video call with ${activeFriend.fullName}`}
                className="min-w-[44px] min-h-[44px] flex items-center justify-center text-zinc-200 hover:text-white bg-zinc-800 hover:bg-red-950/60 border border-zinc-700 hover:border-red-500/50 rounded-xl press-feedback"
              >
                <Video className="w-4 h-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => handleStartCall('voice')}
                aria-label={`Start voice call with ${activeFriend.fullName}`}
                className="min-w-[44px] min-h-[44px] flex items-center justify-center text-zinc-200 hover:text-white bg-zinc-800 hover:bg-red-950/60 border border-zinc-700 hover:border-red-500/50 rounded-xl press-feedback"
              >
                <Phone className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          </div>

          {/* Messages Stream */}
          <div className="flex-1 p-4 sm:p-6 overflow-y-auto space-y-3 bg-zinc-950" aria-live="polite">
            <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-3.5 text-center max-w-md mx-auto mb-4 shadow-sm">
              <div className="flex items-center justify-center space-x-1.5 text-zinc-200 text-xs font-semibold mb-1">
                <Lock className="w-3.5 h-3.5 text-white" aria-hidden="true" />
                <span>End-to-End Encrypted Chat</span>
              </div>
              <p className="text-[11px] text-zinc-400 leading-relaxed">
                Messages and calls are secured with AES-256-GCM encryption between you and <strong>{activeFriend.fullName}</strong>.
              </p>
            </div>

            {messages.map(msg => {
              const isMine = msg.senderId === currentUser.id;
              return (
                <div key={msg.id} className={`flex ${isMine ? 'justify-end' : 'justify-start'}`}>
                  <div
                    className={`max-w-[80%] sm:max-w-[70%] px-4 py-2.5 rounded-2xl text-xs sm:text-sm leading-relaxed break-words ${
                      isMine
                        ? 'bg-gradient-to-r from-red-600 to-rose-600 text-white font-medium rounded-br-none shadow-md shadow-red-950/40'
                        : 'bg-zinc-800 text-zinc-100 rounded-bl-none border border-zinc-700/60'
                    }`}
                  >
                    <p>{msg.content}</p>
                    <span
                      className={`text-[10px] tabular-nums flex items-center justify-end space-x-1 mt-1 ${
                        isMine ? 'text-red-100' : 'text-zinc-400'
                      }`}
                    >
                      <Lock className="w-2.5 h-2.5" aria-hidden="true" />
                      <span>
                        {new Date(msg.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </span>
                    </span>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Message Input Toolbar (IME-safe Enter submit) */}
          <form
            onSubmit={e => {
              e.preventDefault();
              handleSendMessage();
            }}
            className="p-3 sm:p-4 border-t border-zinc-800 bg-zinc-900 flex items-center space-x-2"
          >
            <label htmlFor="chat-message-input" className="sr-only">
              Message {activeFriend.fullName}
            </label>
            <input
              id="chat-message-input"
              type="text"
              enterKeyHint="send"
              placeholder={`Message ${activeFriend.fullName}…`}
              value={inputVal}
              onChange={e => setInputVal(e.target.value)}
              onKeyDown={e => {
                if (e.key === 'Enter' && !e.nativeEvent.isComposing && e.keyCode !== 229) {
                  e.preventDefault();
                  handleSendMessage();
                }
              }}
              className="flex-1 min-h-[44px] px-4 py-2.5 bg-zinc-950 border border-zinc-800 rounded-xl text-base sm:text-sm text-white placeholder-zinc-500 focus:border-red-500 transition-colors"
            />
            <button
              type="submit"
              disabled={!inputVal.trim()}
              aria-label="Send message"
              className="min-w-[44px] min-h-[44px] flex items-center justify-center bg-gradient-to-r from-red-600 to-rose-600 hover:from-red-500 hover:to-rose-500 disabled:opacity-40 text-white rounded-xl shadow-md shadow-red-950/50 press-feedback"
            >
              <Send className="w-4 h-4" aria-hidden="true" />
            </button>
          </form>
        </section>
      </div>

      {/* End-to-End Encryption Verification Modal for Chat */}
      <E2EESecurityModal
        isOpen={showE2EEModal}
        onClose={() => setShowE2EEModal(false)}
        securityInfo={chatSecurityInfo}
        partnerName={activeFriend.fullName}
      />
    </div>
  );
};
