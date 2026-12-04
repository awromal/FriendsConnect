import React from 'react';
import { AuthSession, UserProfile } from '@friends/shared';
import {
  Compass,
  Video,
  Calendar,
  MessageSquare,
  Shield,
  LogOut,
  Users,
  Building,
} from 'lucide-react';

interface NavbarProps {
  currentTab: string;
  setCurrentTab: (tab: string) => void;
  session: AuthSession | null;
  currentUser?: UserProfile;
  friendsCount: number;
  onOpenLogin: () => void;
  onLogout: () => void;
  onOpenAdmin: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  currentTab,
  setCurrentTab,
  session,
  currentUser,
  friendsCount,
  onOpenLogin,
  onLogout,
  onOpenAdmin,
}) => {
  const isSuperAdmin = session?.user?.role === 'super_admin';
  const isOrgAdmin = session?.user?.role === 'org_admin' || isSuperAdmin;

  const navBtnClass = (active: boolean) =>
    `flex items-center space-x-2 px-3 h-9 rounded-xl text-xs font-semibold whitespace-nowrap press-feedback flex-shrink-0 ${
      active
        ? 'bg-gradient-to-r from-red-600 to-rose-600 text-white font-bold shadow-md shadow-red-950/60'
        : 'text-zinc-400 hover:text-white hover:bg-zinc-900'
    }`;

  return (
    <>
      {/* Top Main Navigation Header (Apple Translucent Material Chrome) */}
      <header className="sticky top-0 z-40 glass-chrome border-b border-zinc-800/80">
        <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16 gap-3">
            {/* 1. Brand Logo (Semantic button for keyboard & screen readers) */}
            <button
              type="button"
              onClick={() => setCurrentTab('discover')}
              aria-label="FriendsConnect Home"
              className="flex items-center space-x-2.5 min-h-[44px] flex-shrink-0 group select-none press-feedback rounded-xl pr-1 text-left"
            >
              <div
                aria-hidden="true"
                className="w-8 h-8 rounded-xl bg-gradient-to-br from-red-600 via-rose-600 to-red-700 text-white flex items-center justify-center font-black text-xs tracking-tighter shadow-md shadow-red-950/60 border border-red-500/30 group-hover:scale-105 transition-transform flex-shrink-0"
              >
                FC
              </div>
              <div className="flex items-center space-x-2 whitespace-nowrap" translate="no">
                <span className="text-base sm:text-lg font-extrabold text-white tracking-tight">
                  Friends<span className="text-red-500 font-black">Connect</span>
                </span>
                <span className="hidden sm:inline-flex items-center space-x-1 text-[9px] font-bold px-2 py-0.5 rounded-full bg-red-950/60 text-red-400 border border-red-800/40">
                  <span className="w-1.5 h-1.5 rounded-full bg-red-500 animate-pulse" aria-hidden="true" />
                  <span>LIVE</span>
                </span>
              </div>
            </button>

            {/* 2. Desktop Navigation Links (Single-line, perfectly aligned) */}
            <nav aria-label="Primary" className="hidden md:flex items-center space-x-1 lg:space-x-1.5 overflow-x-auto scrollbar-none py-1">
              <button
                type="button"
                onClick={() => setCurrentTab('discover')}
                aria-current={currentTab === 'discover' ? 'page' : undefined}
                className={navBtnClass(currentTab === 'discover')}
              >
                <Compass className="w-4 h-4 flex-shrink-0" aria-hidden="true" />
                <span>Explore</span>
              </button>

              <button
                type="button"
                onClick={() => setCurrentTab('friends')}
                aria-current={currentTab === 'friends' ? 'page' : undefined}
                className={navBtnClass(currentTab === 'friends')}
              >
                <Users className="w-4 h-4 flex-shrink-0" aria-hidden="true" />
                <span>Friends</span>
                {friendsCount > 0 && (
                  <span
                    aria-label={`${friendsCount} friends`}
                    className={`px-1.5 py-0.2 rounded-full text-[10px] font-bold tabular-nums ${
                      currentTab === 'friends'
                        ? 'bg-black/60 text-white border border-white/20'
                        : 'bg-red-950/80 text-red-400 border border-red-800/40'
                    }`}
                  >
                    {friendsCount}
                  </span>
                )}
              </button>

              <button
                type="button"
                onClick={() => setCurrentTab('calls')}
                aria-current={currentTab === 'calls' ? 'page' : undefined}
                className={navBtnClass(currentTab === 'calls')}
              >
                <div className="relative flex-shrink-0" aria-hidden="true">
                  <Video className="w-4 h-4" />
                  <span className="w-1.5 h-1.5 rounded-full bg-red-400 absolute -top-0.5 -right-0.5 animate-pulse" />
                </div>
                <span>Live Calls</span>
              </button>

              <button
                type="button"
                onClick={() => setCurrentTab('events')}
                aria-current={currentTab === 'events' ? 'page' : undefined}
                className={navBtnClass(currentTab === 'events')}
              >
                <Calendar className="w-4 h-4 flex-shrink-0" aria-hidden="true" />
                <span>Events</span>
              </button>

              <button
                type="button"
                onClick={() => setCurrentTab('messages')}
                aria-current={currentTab === 'messages' ? 'page' : undefined}
                className={navBtnClass(currentTab === 'messages')}
              >
                <MessageSquare className="w-4 h-4 flex-shrink-0" aria-hidden="true" />
                <span>Messages</span>
              </button>

              {isOrgAdmin && (
                <button
                  type="button"
                  onClick={() => setCurrentTab('organizer')}
                  aria-current={currentTab === 'organizer' ? 'page' : undefined}
                  className={navBtnClass(currentTab === 'organizer')}
                >
                  <Building className="w-4 h-4 flex-shrink-0" aria-hidden="true" />
                  <span>Organizer</span>
                </button>
              )}

              {isSuperAdmin && (
                <button
                  type="button"
                  onClick={onOpenAdmin}
                  aria-current={currentTab === 'admin' ? 'page' : undefined}
                  className={`flex items-center space-x-2 px-3 h-9 rounded-xl text-xs font-semibold whitespace-nowrap press-feedback flex-shrink-0 ${
                    currentTab === 'admin'
                      ? 'bg-red-600 text-white font-bold shadow-md shadow-red-950/60'
                      : 'text-red-400 hover:text-white hover:bg-zinc-900'
                  }`}
                >
                  <Shield className="w-4 h-4 flex-shrink-0" aria-hidden="true" />
                  <span>Admin</span>
                </button>
              )}
            </nav>

            {/* 3. User Profile & Actions (Right side) */}
            <div className="flex items-center space-x-2 sm:space-x-2.5 flex-shrink-0">
              {session ? (
                <>
                  {/* Mobile quick pills for Org/Admin roles so bottom nav stays <= 5 items */}
                  {isOrgAdmin && (
                    <button
                      type="button"
                      onClick={() => setCurrentTab('organizer')}
                      aria-label="Organizer Studio"
                      aria-current={currentTab === 'organizer' ? 'page' : undefined}
                      className={`md:hidden min-w-[40px] h-9 px-2.5 rounded-xl flex items-center justify-center border text-xs font-bold press-feedback ${
                        currentTab === 'organizer'
                          ? 'bg-red-600 text-white border-red-500'
                          : 'bg-zinc-900 text-zinc-300 border-zinc-800'
                      }`}
                    >
                      <Building className="w-4 h-4" aria-hidden="true" />
                    </button>
                  )}
                  {isSuperAdmin && (
                    <button
                      type="button"
                      onClick={onOpenAdmin}
                      aria-label="Admin Console"
                      aria-current={currentTab === 'admin' ? 'page' : undefined}
                      className={`md:hidden min-w-[40px] h-9 px-2.5 rounded-xl flex items-center justify-center border text-xs font-bold press-feedback ${
                        currentTab === 'admin'
                          ? 'bg-red-600 text-white border-red-500'
                          : 'bg-zinc-900 text-red-400 border-zinc-800'
                      }`}
                    >
                      <Shield className="w-4 h-4" aria-hidden="true" />
                    </button>
                  )}

                  {/* User Profile Badge */}
                  <div className="flex items-center space-x-2 bg-zinc-900/90 border border-zinc-800 px-2.5 h-9 rounded-xl flex-shrink-0">
                    <img
                      src={
                        currentUser?.avatarUrl ||
                        'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=100'
                      }
                      alt={currentUser?.fullName || 'User avatar'}
                      width={24}
                      height={24}
                      className="w-6 h-6 rounded-lg object-cover flex-shrink-0 border border-zinc-700"
                    />
                    <div className="hidden sm:flex flex-col text-left justify-center min-w-0">
                      <span className="text-xs font-bold text-white truncate max-w-[90px] lg:max-w-[120px] leading-tight block">
                        {currentUser?.fullName || 'Active User'}
                      </span>
                      <span className="text-[10px] text-zinc-400 font-medium truncate leading-tight block">
                        {isSuperAdmin
                          ? 'Super Admin'
                          : currentUser?.role === 'org_admin'
                          ? 'Event Host'
                          : currentUser?.country || 'Member'}
                      </span>
                    </div>
                  </div>

                  {/* Sign Out Button */}
                  <button
                    type="button"
                    onClick={onLogout}
                    aria-label="Sign Out"
                    className="flex items-center space-x-1.5 px-3 h-9 min-w-[40px] text-xs font-semibold text-zinc-300 hover:text-red-400 bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 hover:border-red-900/40 rounded-xl press-feedback whitespace-nowrap flex-shrink-0 justify-center"
                  >
                    <LogOut className="w-3.5 h-3.5 flex-shrink-0" aria-hidden="true" />
                    <span className="hidden sm:inline">Sign Out</span>
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  onClick={onOpenLogin}
                  className="px-4 h-9 text-xs font-bold text-white bg-gradient-to-r from-red-600 to-rose-600 hover:from-red-500 hover:to-rose-500 rounded-xl shadow-lg shadow-red-950/60 press-feedback flex items-center justify-center whitespace-nowrap"
                >
                  Sign In
                </button>
              )}
            </div>
          </div>
        </div>
      </header>

      {/* Mobile Bottom Navigation Bar: 5 primary top-level tabs + safe area inset (HIG & Material) */}
      <nav
        aria-label="Mobile"
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 glass-chrome border-t border-zinc-800/90 px-2 pt-1.5 pb-safe flex items-center justify-around shadow-2xl"
      >
        <button
          type="button"
          onClick={() => setCurrentTab('discover')}
          aria-current={currentTab === 'discover' ? 'page' : undefined}
          className={`flex flex-col items-center justify-center min-w-[52px] min-h-[44px] py-1 px-2 rounded-xl text-[10px] font-medium press-feedback ${
            currentTab === 'discover' ? 'text-red-400 font-bold' : 'text-zinc-400 hover:text-zinc-200'
          }`}
        >
          <Compass className="w-4 h-4 mb-0.5" aria-hidden="true" />
          <span>Explore</span>
        </button>

        <button
          type="button"
          onClick={() => setCurrentTab('friends')}
          aria-current={currentTab === 'friends' ? 'page' : undefined}
          className={`relative flex flex-col items-center justify-center min-w-[52px] min-h-[44px] py-1 px-2 rounded-xl text-[10px] font-medium press-feedback ${
            currentTab === 'friends' ? 'text-red-400 font-bold' : 'text-zinc-400 hover:text-zinc-200'
          }`}
        >
          <Users className="w-4 h-4 mb-0.5" aria-hidden="true" />
          <span>Friends</span>
          {friendsCount > 0 && (
            <span className="absolute top-1 right-2 px-1 min-w-[14px] h-3.5 rounded-full bg-red-600 text-white text-[9px] font-bold tabular-nums flex items-center justify-center">
              {friendsCount}
            </span>
          )}
        </button>

        <button
          type="button"
          onClick={() => setCurrentTab('calls')}
          aria-current={currentTab === 'calls' ? 'page' : undefined}
          className={`flex flex-col items-center justify-center min-w-[52px] min-h-[44px] py-1 px-2 rounded-xl text-[10px] font-medium press-feedback ${
            currentTab === 'calls' ? 'text-red-400 font-bold' : 'text-zinc-400 hover:text-zinc-200'
          }`}
        >
          <Video className="w-4 h-4 mb-0.5" aria-hidden="true" />
          <span>Calls</span>
        </button>

        <button
          type="button"
          onClick={() => setCurrentTab('events')}
          aria-current={currentTab === 'events' ? 'page' : undefined}
          className={`flex flex-col items-center justify-center min-w-[52px] min-h-[44px] py-1 px-2 rounded-xl text-[10px] font-medium press-feedback ${
            currentTab === 'events' ? 'text-red-400 font-bold' : 'text-zinc-400 hover:text-zinc-200'
          }`}
        >
          <Calendar className="w-4 h-4 mb-0.5" aria-hidden="true" />
          <span>Events</span>
        </button>

        <button
          type="button"
          onClick={() => setCurrentTab('messages')}
          aria-current={currentTab === 'messages' ? 'page' : undefined}
          className={`flex flex-col items-center justify-center min-w-[52px] min-h-[44px] py-1 px-2 rounded-xl text-[10px] font-medium press-feedback ${
            currentTab === 'messages' ? 'text-red-400 font-bold' : 'text-zinc-400 hover:text-zinc-200'
          }`}
        >
          <MessageSquare className="w-4 h-4 mb-0.5" aria-hidden="true" />
          <span>Messages</span>
        </button>
      </nav>
    </>
  );
};
