import React, { useState, useEffect } from 'react';
import { AuthSession, UserProfile } from '@friends/shared';
import { Navbar } from './components/Navbar';
import { LoginView } from './components/auth/LoginView';
import { DiscoverView } from './components/discover/DiscoverView';
import { MyFriendsView } from './components/friends/MyFriendsView';
import { EventsView } from './components/events/EventsView';
import { MessagesView } from './components/messages/MessagesView';
import { VideoCallOverlay } from './components/call/VideoCallOverlay';
import { IncomingCallModal } from './components/call/IncomingCallModal';
import { AdminPortalView } from './components/admin/AdminPortalView';
import { OrganizerPortalView } from './components/organizer/OrganizerPortalView';
import { ReportUserModal } from './components/modals/ReportUserModal';
import { ModalDialog } from './components/common/ModalDialog';
import { authService } from './services/authService';
import { friendService } from './services/friendService';
import { INITIAL_PROFILES } from './services/mockData';
import { callService } from './services/callService';
import { presenceService } from './services/presenceService';
import { Video, Phone, Users, Sparkles, LogOut, CheckCircle2, X } from 'lucide-react';

const TAB_TITLES: Record<string, string> = {
  discover: 'Explore People | FriendsConnect',
  friends: 'My Friends | FriendsConnect',
  calls: 'Live Calling Room | FriendsConnect',
  events: 'Global Events | FriendsConnect',
  messages: 'Messages | FriendsConnect',
  organizer: 'Organizer Studio | FriendsConnect',
  admin: 'Admin Console | FriendsConnect',
};

export const App: React.FC = () => {
  // Session is loaded directly from localStorage to guarantee persistence across page reloads
  const [session, setSession] = useState<AuthSession | null>(() => authService.getCurrentSession());
  const [currentTab, setCurrentTab] = useState<string>(() => {
    const hashTab = typeof window !== 'undefined' ? window.location.hash.replace('#', '') : '';
    const s = authService.getCurrentSession();
    if (hashTab && TAB_TITLES[hashTab]) {
      if (hashTab === 'admin' && s?.user?.role !== 'super_admin') return 'discover';
      if (hashTab === 'organizer' && s?.user?.role !== 'org_admin' && s?.user?.role !== 'super_admin') return 'discover';
      return hashTab;
    }
    if (s?.user?.role === 'super_admin') return 'admin';
    if (s?.user?.role === 'org_admin') return 'organizer';
    return 'discover';
  });
  const [reportTarget, setReportTarget] = useState<{ id: string; username: string } | null>(null);
  const [showSignOutConfirm, setShowSignOutConfirm] = useState<boolean>(false);
  const [friendsCount, setFriendsCount] = useState<number>(0);
  const [statusToast, setStatusToast] = useState<string | null>(null);

  // Active user profile based on current logged in session
  const currentUser: UserProfile = React.useMemo(() => {
    if (!session) {
      return {
        id: 'guest',
        username: 'guest',
        fullName: 'Guest',
        avatarUrl: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=200',
        bio: 'Guest visitor',
        country: 'Global',
        languages: ['English'],
        interests: ['Language Exchange'],
        isOnline: false,
        role: 'user',
        status: 'active',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      } as any;
    }

    const registered = authService
      .getRegisteredAccounts()
      .find(a => a.id === session.user.id || a.email.toLowerCase() === session.user.email?.toLowerCase());

    return {
      id: session.user.id,
      username: session.user.email ? session.user.email.split('@')[0] : 'user',
      fullName:
        registered?.fullName ||
        (session.user.role === 'super_admin'
          ? 'Alex Vance (Super Admin)'
          : session.user.role === 'org_admin'
          ? 'Event Organizer'
          : 'Active Member'),
      avatarUrl:
        registered?.avatarUrl ||
        (session.user.role === 'super_admin'
          ? 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=200'
          : 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=200'),
      bio: 'Member of FriendsConnect.',
      country: registered?.country || 'Global',
      languages: ['English'],
      interests: ['World Travel', 'Language Exchange'],
      isOnline: true,
      role: session.user.role,
      status: 'active',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      email: session.user.email,
    } as any;
  }, [session]);

  // Live online peers across devices for direct calling
  const [onlineMembers, setOnlineMembers] = useState<UserProfile[]>(() => {
    return presenceService.getOnlineUsers().filter(
      p => p.id !== currentUser?.id && !['usr-1', 'usr-2', 'usr-3', 'usr-4', 'usr-5', 'usr-6', 'usr-7', 'usr-8', 'usr-admin'].includes(p.id)
    );
  });

  useEffect(() => {
    const unsub = presenceService.subscribe((users) => {
      setOnlineMembers(
        users.filter(
          p => p.id !== currentUser?.id && !['usr-1', 'usr-2', 'usr-3', 'usr-4', 'usr-5', 'usr-6', 'usr-7', 'usr-8', 'usr-admin'].includes(p.id)
        )
      );
    });
    return () => unsub();
  }, [currentUser?.id]);

  const updateFriendsCount = React.useCallback(() => {
    if (currentUser) {
      const list = friendService.getConnectedFriends(currentUser.id);
      setFriendsCount(list.length);
    }
  }, [currentUser]);

  useEffect(() => {
    updateFriendsCount();
  }, [updateFriendsCount, session]);

  // Synchronize authenticated identity with WebRTC call service and Realtime Presence
  useEffect(() => {
    if (currentUser) {
      callService.setCurrentUser(currentUser);
      presenceService.trackUser(currentUser);
    }
  }, [currentUser]);

  // Update page title & URL hash for deep linking + Trunk Test + Back button integrity
  useEffect(() => {
    if (!session) {
      document.title = 'Sign In | FriendsConnect';
      return;
    }
    document.title = TAB_TITLES[currentTab] || 'FriendsConnect — Connect Across the Globe';
    if (window.location.hash !== `#${currentTab}`) {
      window.history.replaceState(null, '', `#${currentTab}`);
    }
  }, [currentTab, session]);

  useEffect(() => {
    const handleHashChange = () => {
      const next = window.location.hash.replace('#', '');
      if (next && TAB_TITLES[next]) {
        setCurrentTab(next);
      }
    };
    window.addEventListener('hashchange', handleHashChange);
    return () => window.removeEventListener('hashchange', handleHashChange);
  }, []);

  // Listen for non-blocking call status notifications (declined / timed out)
  useEffect(() => {
    const unsub = callService.subscribe(state => {
      if (state.callNotice) {
        setStatusToast(state.callNotice);
        callService.clearNotice();
      }
    });
    return unsub;
  }, []);

  useEffect(() => {
    if (!statusToast) return;
    const timer = setTimeout(() => setStatusToast(null), 4000);
    return () => clearTimeout(timer);
  }, [statusToast]);

  // Handle successful login with smart role routing
  const handleLoginSuccess = (newSession: AuthSession) => {
    setSession(newSession);
    if (newSession.user.role === 'super_admin') {
      setCurrentTab('admin');
    } else if (newSession.user.role === 'org_admin') {
      setCurrentTab('organizer');
    } else {
      setCurrentTab('discover');
    }
  };

  // Explicit sign out (Only triggered by user clicking the sign out confirmation)
  const handleConfirmSignOut = () => {
    authService.logout();
    setSession(null);
    setShowSignOutConfirm(false);
    setCurrentTab('discover');
  };

  const handleOpenReport = (user: UserProfile) => {
    setReportTarget({ id: user.id, username: user.username });
  };

  // If user is not logged in, render the login gate
  if (!session) {
    return <LoginView onLoginSuccess={handleLoginSuccess} />;
  }

  return (
    <div className="min-h-dvh bg-black text-zinc-100 flex flex-col font-['Plus_Jakarta_Sans',sans-serif]">
      <a href="#main-content" className="skip-link">
        Skip to main content
      </a>

      {/* Accessible Non-Blocking Status Toast */}
      {statusToast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed top-20 right-4 z-50 max-w-sm bg-zinc-900/95 backdrop-blur-md text-white border border-red-500/50 px-4 py-3 rounded-2xl shadow-2xl shadow-red-950/60 flex items-center gap-2.5 text-xs font-semibold animate-fadeIn"
        >
          <CheckCircle2 className="w-4 h-4 text-red-400 flex-shrink-0" aria-hidden="true" />
          <span className="flex-1">{statusToast}</span>
          <button
            type="button"
            onClick={() => setStatusToast(null)}
            aria-label="Dismiss notification"
            className="p-1 text-zinc-400 hover:text-white rounded-lg"
          >
            <X className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        </div>
      )}

      {/* Navigation Header */}
      <Navbar
        currentTab={currentTab}
        setCurrentTab={setCurrentTab}
        session={session}
        currentUser={currentUser}
        friendsCount={friendsCount}
        onOpenLogin={() => {}}
        onLogout={() => setShowSignOutConfirm(true)}
        onOpenAdmin={() => setCurrentTab('admin')}
      />

      {/* Main Content Body */}
      <main id="main-content" tabIndex={-1} className="flex-1 pb-24 md:pb-16 outline-none">
        {currentTab === 'discover' && (
          <DiscoverView
            currentUser={currentUser}
            onOpenMessage={() => setCurrentTab('messages')}
            onOpenReport={handleOpenReport}
            onFriendAdded={updateFriendsCount}
          />
        )}

        {currentTab === 'friends' && (
          <MyFriendsView
            currentUser={currentUser}
            onOpenMessage={() => setCurrentTab('messages')}
            onExploreRadar={() => setCurrentTab('discover')}
          />
        )}

        {currentTab === 'calls' && (
          <div className="max-w-4xl mx-auto px-4 py-12 text-center">
            <div className="w-16 h-16 rounded-2xl bg-zinc-900 border border-red-900/40 flex items-center justify-center mx-auto mb-4 text-red-500 shadow-xl shadow-red-950/30">
              <Video className="w-8 h-8" />
            </div>
            <h1 className="text-3xl font-black text-white mb-2">Live Video & Voice <span className="text-red-500">Calling Room</span></h1>
            <p className="text-sm text-zinc-400 max-w-lg mx-auto mb-8">
              Connect in crystal-clear peer-to-peer audio and video directly through your browser with end-to-end encryption.
            </p>

            {onlineMembers.length === 0 ? (
              <div className="bg-zinc-900/90 border border-zinc-800 rounded-3xl p-8 sm:p-10 max-w-md mx-auto text-center shadow-xl shadow-red-950/20">
                <div className="w-14 h-14 rounded-2xl bg-zinc-950 border border-red-500/30 text-red-500 flex items-center justify-center mx-auto mb-4 shadow-lg shadow-red-950/30">
                  <Phone className="w-7 h-7" />
                </div>
                <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full bg-emerald-950/60 border border-emerald-500/40 text-emerald-400 text-xs font-bold mb-3">
                  <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                  <span>Your Device is Online & Ready</span>
                </div>
                <h3 className="text-base font-bold text-white mb-1">Waiting for Another Device to Join</h3>
                <p className="text-xs text-zinc-400 leading-relaxed mb-6">
                  Open FriendsConnect on your mobile phone or in an incognito window. As soon as another member logs in or opens the app, they will appear here live to start calling!
                </p>
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard?.writeText(window.location.origin);
                    setStatusToast('App link copied! Open on your phone to test live calling.');
                  }}
                  className="w-full min-h-[44px] py-2.5 px-4 bg-gradient-to-r from-red-600 to-rose-600 hover:from-red-500 hover:to-rose-500 text-white rounded-xl text-xs font-bold press-feedback shadow-md shadow-red-950/60 flex items-center justify-center space-x-2"
                >
                  <Sparkles className="w-4 h-4" aria-hidden="true" />
                  <span>Copy App Link</span>
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 max-w-3xl mx-auto">
                {onlineMembers.map(member => (
                  <div
                    key={member.id}
                    className="p-5 rounded-2xl bg-zinc-900/90 border border-zinc-800 hover:border-red-500/50 hover:shadow-xl hover:shadow-red-950/20 transition-all text-left group shadow-lg flex flex-col justify-between"
                  >
                    <div>
                      <div className="flex items-center space-x-3 mb-3">
                        <div className="relative">
                          <img
                            src={member.avatarUrl}
                            alt={member.fullName}
                            className="w-12 h-12 rounded-xl object-cover border border-zinc-800"
                          />
                          <span className="absolute -bottom-1 -right-1 w-3.5 h-3.5 bg-emerald-500 border-2 border-zinc-900 rounded-full" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <h3 className="text-sm font-bold text-white truncate group-hover:text-red-300 transition-colors">
                            {member.fullName}
                          </h3>
                          <span className="text-[11px] text-zinc-400 font-medium block truncate">
                            @{member.username} • {member.country}
                          </span>
                          <span className="text-[10px] text-emerald-400 font-bold block mt-0.5">
                            ● Online Now
                          </span>
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center space-x-2 pt-3 border-t border-zinc-800">
                      <button
                        type="button"
                        onClick={() => callService.startCall(currentUser, member as any, 'video')}
                        className="flex-1 min-h-[44px] py-2 px-3 rounded-xl bg-gradient-to-r from-red-600 to-rose-600 hover:from-red-500 hover:to-rose-500 text-white text-xs font-bold flex items-center justify-center space-x-1.5 shadow-md shadow-red-950/60 press-feedback"
                      >
                        <Video className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Video Call</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => callService.startCall(currentUser, member as any, 'voice')}
                        aria-label={`Voice call ${member.fullName}`}
                        className="min-w-[44px] min-h-[44px] py-2 px-3 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-white text-xs font-semibold border border-zinc-700 press-feedback flex items-center justify-center"
                      >
                        <Phone className="w-4 h-4" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {currentTab === 'events' && (
          <EventsView
            currentUserId={currentUser.id}
            currentUserName={currentUser.fullName}
            currentUserEmail={session.user.email || 'user@friendsconnect.com'}
          />
        )}

        {currentTab === 'messages' && <MessagesView currentUser={currentUser} />}

        {currentTab === 'admin' && (
          <AdminPortalView
            currentUser={currentUser}
            onUnauthorizedBack={() => setCurrentTab('discover')}
          />
        )}

        {currentTab === 'organizer' && (
          <OrganizerPortalView
            currentUser={currentUser}
            onUnauthorizedBack={() => setCurrentTab('discover')}
          />
        )}
      </main>

      {/* Persistent WebRTC Audio/Video Overlay */}
      <VideoCallOverlay
        onReportUser={(userId, username) => setReportTarget({ id: userId, username })}
      />

      {/* Cross-Tab WebRTC Incoming Call Dialog */}
      <IncomingCallModal />

      {/* Sign Out Confirmation Modal (Native accessible <dialog> with safe Cancel focus) */}
      <ModalDialog
        isOpen={showSignOutConfirm}
        onClose={() => setShowSignOutConfirm(false)}
        labelledBy="signout-dialog-title"
        closedBy="any"
        className="max-w-sm"
      >
        <div className="w-full bg-zinc-900 border border-red-900/40 rounded-2xl p-6 shadow-2xl text-center shadow-red-950/30">
          <div className="w-12 h-12 rounded-xl bg-red-950/50 border border-red-800/50 flex items-center justify-center text-red-400 mx-auto mb-3 shadow-md">
            <LogOut className="w-5 h-5" aria-hidden="true" />
          </div>
          <h1 id="signout-dialog-title" className="text-base font-bold text-white mb-1">
            Confirm Sign Out
          </h1>
          <p className="text-xs text-zinc-400 mb-6">
            Are you sure you want to sign out of <strong className="text-zinc-200">{currentUser.fullName}</strong>?
          </p>
          <div className="flex space-x-3">
            <button
              type="button"
              autoFocus
              onClick={() => setShowSignOutConfirm(false)}
              className="flex-1 min-h-[44px] py-2.5 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-zinc-200 font-semibold text-xs border border-zinc-700 press-feedback"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleConfirmSignOut}
              className="flex-1 min-h-[44px] py-2.5 rounded-xl bg-gradient-to-r from-red-600 to-rose-600 hover:from-red-500 hover:to-rose-500 text-white font-bold text-xs press-feedback shadow-md shadow-red-950/60"
            >
              Sign Out
            </button>
          </div>
        </div>
      </ModalDialog>

      {/* User Reporting Modal */}
      {reportTarget && (
        <ReportUserModal
          isOpen={true}
          targetUserId={reportTarget.id}
          targetUsername={reportTarget.username}
          onClose={() => setReportTarget(null)}
          onSubmitReport={(category, details) => {
            console.log('Report submitted for admin queue:', { target: reportTarget, category, details });
          }}
        />
      )}
    </div>
  );
};
