import React, { useState, useEffect } from 'react';
import {
  Globe,
  Shuffle,
  Video,
  Phone,
  MessageSquare,
  Sparkles,
  MapPin,
  Languages,
  ShieldAlert,
  UserPlus,
  UserCheck,
  Search,
  Filter,
  CheckCircle,
  Users,
} from 'lucide-react';
import { UserProfile, IcebreakerQuestion } from '@friends/shared';
import { SAMPLE_ICEBREAKERS, MAJOR_REGIONS } from '@friends/shared';
import { callService } from '../../services/callService';
import { friendService } from '../../services/friendService';
import { authService } from '../../services/authService';
import { presenceService } from '../../services/presenceService';
import { supabase } from '../../services/supabaseClient';

interface DiscoverViewProps {
  currentUser: UserProfile;
  onOpenMessage: (friend: UserProfile) => void;
  onOpenReport: (user: UserProfile) => void;
  onFriendAdded?: () => void;
}

const COUNTRY_FLAGS: Record<string, string> = {
  France: '🇫🇷',
  Japan: '🇯🇵',
  Nigeria: '🇳🇬',
  India: '🇮🇳',
  Brazil: '🇧🇷',
  Ireland: '🇮🇪',
  'South Korea': '🇰🇷',
  Germany: '🇩🇪',
  'United States': '🇺🇸',
};

export const DiscoverView: React.FC<DiscoverViewProps> = ({
  currentUser,
  onOpenMessage,
  onOpenReport,
  onFriendAdded,
}) => {
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedCountry, setSelectedCountry] = useState<string>('All');
  const [filterOnlineOnly, setFilterOnlineOnly] = useState<boolean>(false);
  const [icebreaker, setIcebreaker] = useState<IcebreakerQuestion>(SAMPLE_ICEBREAKERS[0]);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Available candidate pool (Real registered users and Supabase live profiles only - NO mock users)
  const [allProfiles, setAllProfiles] = useState<UserProfile[]>(() => {
    const map = new Map<string, UserProfile>();

    // Load registered accounts from authService (only real accounts)
    try {
      const registered = authService.getRegisteredAccounts();
      registered.forEach(r => {
        if (['usr-1', 'usr-2', 'usr-3', 'usr-4', 'usr-5', 'usr-6', 'usr-7', 'usr-8', 'usr-admin'].includes(r.id)) {
          return; // Skip dummy accounts
        }
        const username = r.email.split('@')[0].replace(/[^a-zA-Z0-9_]/g, '_');
        map.set(r.id, {
          id: r.id,
          username,
          fullName: r.fullName,
          avatarUrl: r.avatarUrl || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=200',
          bio: 'Community member on FriendsConnect.',
          country: r.country || 'Global',
          languages: ['English'],
          interests: ['Language Exchange', 'World Travel'],
          isOnline: false,
          role: r.role,
          status: 'active',
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
          email: r.email,
        } as any);
      });
    } catch (e) {
      // Ignore
    }

    return Array.from(map.values());
  });

  // 1. Listen to Realtime Presence for live cross-device online users
  useEffect(() => {
    const unsubscribe = presenceService.subscribe((onlineUsers) => {
      setAllProfiles(prev => {
        const map = new Map<string, UserProfile>();
        prev.forEach(p => map.set(p.id, { ...p, isOnline: false }));
        onlineUsers.forEach(u => {
          if (!['usr-1', 'usr-2', 'usr-3', 'usr-4', 'usr-5', 'usr-6', 'usr-7', 'usr-8', 'usr-admin'].includes(u.id)) {
            map.set(u.id, { ...u, isOnline: true });
          }
        });
        return Array.from(map.values());
      });
    });

    return () => unsubscribe();
  }, []);

  // 2. Fetch cross-device profiles from Supabase in real time
  useEffect(() => {
    async function loadSupabaseProfiles() {
      if (!supabase) return;
      try {
        const { data, error } = await supabase.from('profiles').select('*');
        if (data && data.length > 0) {
          setAllProfiles(prev => {
            const map = new Map<string, UserProfile>();
            prev.forEach(p => map.set(p.id, p));
            data.forEach((row: any) => {
              if (['usr-1', 'usr-2', 'usr-3', 'usr-4', 'usr-5', 'usr-6', 'usr-7', 'usr-8', 'usr-admin'].includes(row.id)) {
                return;
              }
              const cleanBio = (row.bio || '').replace(/<!--meta:.*?-->/g, '').trim() || 'Community member on FriendsConnect.';
              const existing = map.get(row.id);
              map.set(row.id, {
                id: row.id,
                username: row.username,
                fullName: row.full_name || row.username,
                avatarUrl: row.avatar_url || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=200',
                bio: cleanBio,
                country: row.country || 'Global',
                city: row.city || '',
                languages: row.languages || ['English'],
                interests: row.interests || ['Language Exchange'],
                role: row.role || 'user',
                status: row.account_status || 'active',
                isOnline: existing ? existing.isOnline : (row.is_online ?? false),
                createdAt: row.created_at || new Date().toISOString(),
                updatedAt: row.updated_at || new Date().toISOString(),
                email: `${row.username}@friendsconnect.com`,
              } as any);
            });
            return Array.from(map.values());
          });
        }
      } catch (err) {
        console.warn('Failed to load Supabase profiles:', err);
      }
    }

    loadSupabaseProfiles();

    // Listen for real-time new user signups across devices
    let channel: any = null;
    if (supabase) {
      try {
        channel = supabase
          .channel('realtime_profiles_sync')
          .on('postgres_changes', { event: '*', schema: 'public', table: 'profiles' }, () => {
            loadSupabaseProfiles();
          })
          .subscribe();
      } catch (err) {
        // Realtime fallback
      }
    }

    return () => {
      if (channel && supabase) {
        supabase.removeChannel(channel);
      }
    };
  }, []);

  // Filter candidate pool (exclude the currently logged-in user and any dummy accounts)
  const candidatePool = allProfiles.filter(p => {
    const isMeById = p.id === currentUser.id;
    const isMeByEmail =
      (p as any).email &&
      (currentUser as any).email &&
      (p as any).email.toLowerCase() === (currentUser as any).email.toLowerCase();
    const isMeByUsername =
      p.username &&
      currentUser.username &&
      p.username.toLowerCase() === currentUser.username.toLowerCase();
    const isDummy = ['usr-1', 'usr-2', 'usr-3', 'usr-4', 'usr-5', 'usr-6', 'usr-7', 'usr-8', 'usr-admin'].includes(p.id);

    return !isMeById && !isMeByEmail && !isMeByUsername && !isDummy && p.status === 'active';
  });

  const countries = ['All', ...Array.from(new Set(candidatePool.map(p => p.country)))];

  const filteredMembers = candidatePool.filter(p => {
    const matchesSearch =
      p.fullName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (p.city && p.city.toLowerCase().includes(searchQuery.toLowerCase())) ||
      p.country.toLowerCase().includes(searchQuery.toLowerCase()) ||
      p.languages.some(l => l.toLowerCase().includes(searchQuery.toLowerCase())) ||
      p.interests.some(i => i.toLowerCase().includes(searchQuery.toLowerCase()));

    const matchesCountry = selectedCountry === 'All' || p.country === selectedCountry;
    const matchesOnline = filterOnlineOnly ? p.isOnline : true;

    return matchesSearch && matchesCountry && matchesOnline;
  });

  const handleToggleFriend = (friend: UserProfile) => {
    const isFriend = friendService.isFriend(friend.id);
    if (isFriend) {
      friendService.removeFriend(friend.id);
      showToast(`Removed @${friend.username} from your friends.`);
    } else {
      friendService.addFriend(friend.id);
      showToast(`Added ${friend.fullName} to your friends!`);
    }
    if (onFriendAdded) onFriendAdded();
  };

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3000);
  };

  const handleStartCall = (target: UserProfile, type: 'voice' | 'video') => {
    const callerWithEmail = {
      ...currentUser,
      email: (currentUser as any).email,
    };
    const targetWithEmail = {
      ...target,
      email: (target as any).email || `${target.username}@example.com`,
    };
    callService.startCall(callerWithEmail as any, targetWithEmail as any, type);
  };

  const handleShuffleTopic = () => {
    const randomIb = SAMPLE_ICEBREAKERS[Math.floor(Math.random() * SAMPLE_ICEBREAKERS.length)];
    setIcebreaker(randomIb);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {/* Accessible Non-Blocking Toast Notification */}
      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-24 md:bottom-6 right-4 sm:right-6 z-50 bg-zinc-900/95 backdrop-blur-md text-white border border-red-500/50 px-5 py-3 rounded-2xl shadow-2xl shadow-red-950/60 flex items-center space-x-2 text-xs font-bold animate-fadeIn"
        >
          <Sparkles className="w-4 h-4 text-red-400 flex-shrink-0" aria-hidden="true" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Clean, Welcoming Page Header */}
      <div className="mb-8 flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-black text-white tracking-tight">
            Explore People & <span className="text-transparent bg-clip-text bg-gradient-to-r from-red-500 via-rose-500 to-white">Connect</span>
          </h1>
          <p className="text-zinc-400 text-xs sm:text-sm mt-1">
            Meet people worldwide, practice languages, and start live HD video or voice calls instantly.
          </p>
        </div>

        {/* Icebreaker Conversation Starter Widget */}
        <div className="bg-zinc-900/90 border border-red-900/30 rounded-2xl p-4 max-w-md w-full shadow-lg shadow-red-950/20 flex items-center justify-between gap-3">
          <div className="flex-1 min-w-0">
            <span className="text-[10px] font-bold uppercase tracking-wider text-red-400 flex items-center gap-1 mb-0.5">
              <Sparkles className="w-3 h-3" aria-hidden="true" />
              <span>Conversation Icebreaker</span>
            </span>
            <p className="text-xs text-white font-medium truncate">“{icebreaker.question}”</p>
          </div>
          <button
            type="button"
            onClick={handleShuffleTopic}
            aria-label="Get another conversation icebreaker"
            className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl bg-zinc-800/80 hover:bg-red-950/50 hover:text-red-400 border border-zinc-700/60 hover:border-red-800/40 text-zinc-300 press-feedback flex-shrink-0"
          >
            <Shuffle className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* Clean Filter & Search Control Bar */}
      <search className="block bg-zinc-900/90 border border-zinc-800 rounded-2xl p-4 mb-8 space-y-3.5 shadow-sm">
        <div className="flex flex-col sm:flex-row items-center gap-3">
          {/* Search Box */}
          <div className="relative w-full sm:flex-1">
            <label htmlFor="discover-search" className="sr-only">
              Search community members
            </label>
            <Search className="w-4 h-4 text-zinc-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" aria-hidden="true" />
            <input
              id="discover-search"
              name="q"
              type="search"
              enterKeyHint="search"
              placeholder="Search by name, country, language, or interest…"
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              className="w-full min-h-[44px] pl-10 pr-4 py-2.5 bg-zinc-950 border border-zinc-800 rounded-xl text-white text-base sm:text-xs placeholder:text-zinc-500 focus:border-red-500 transition-colors"
            />
          </div>

          {/* Online Toggle */}
          <label htmlFor="discover-online-only" className="flex items-center space-x-2 text-xs font-semibold text-zinc-300 cursor-pointer self-start sm:self-auto px-2 min-h-[44px]">
            <input
              id="discover-online-only"
              type="checkbox"
              checked={filterOnlineOnly}
              onChange={e => setFilterOnlineOnly(e.target.checked)}
              className="w-4 h-4 rounded bg-zinc-950 border-zinc-700 text-red-600 accent-red-600"
            />
            <span>Online Members Only</span>
          </label>
        </div>

        {/* Country Filter Chips */}
        <div className="flex items-center space-x-2 overflow-x-auto pb-1 scrollbar-none pt-1" role="group" aria-label="Filter by country">
          <span className="text-xs text-zinc-400 font-medium whitespace-nowrap mr-1">Country:</span>
          {countries.map(country => (
            <button
              key={country}
              type="button"
              aria-pressed={selectedCountry === country}
              onClick={() => setSelectedCountry(country)}
              className={`min-h-[36px] px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap press-feedback ${
                selectedCountry === country
                  ? 'bg-gradient-to-r from-red-600 to-rose-600 text-white font-bold shadow-md shadow-red-950/60'
                  : 'bg-zinc-950 hover:bg-zinc-800 text-zinc-400 hover:text-white border border-zinc-800 hover:border-red-900/40'
              }`}
            >
              <span>{country === 'All' ? 'All Countries' : `${COUNTRY_FLAGS[country] || ''} ${country}`.trim()}</span>
            </button>
          ))}
        </div>
      </search>

      {/* User Profiles Grid */}
      {filteredMembers.length === 0 ? (
        candidatePool.length === 0 ? (
          <div className="bg-zinc-900/90 border border-zinc-800 rounded-3xl p-8 sm:p-12 text-center max-w-lg mx-auto shadow-2xl shadow-red-950/20">
            <div className="w-16 h-16 rounded-2xl bg-zinc-950 border border-red-500/30 flex items-center justify-center text-red-500 mx-auto mb-4 shadow-lg shadow-red-950/40">
              <Users className="w-8 h-8" />
            </div>
            <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full bg-emerald-950/60 border border-emerald-500/40 text-emerald-400 text-xs font-bold mb-3">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
              <span>You are Live & Online as {currentUser.fullName}</span>
            </div>
            <h3 className="text-xl font-black text-white mb-2">No Other Members Online Yet</h3>
            <p className="text-xs text-zinc-400 leading-relaxed mb-6">
              All mock/dummy accounts have been removed. FriendsConnect only displays real users who register!
              To test live HD video & voice calling right now, open this link on your phone or in another browser tab and create a second user.
            </p>
            <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
              <button
                onClick={() => {
                  navigator.clipboard.writeText(window.location.origin);
                  showToast('App link copied to clipboard! Open on your phone to call.');
                }}
                className="w-full sm:w-auto px-5 py-2.5 rounded-xl bg-gradient-to-r from-red-600 to-rose-600 hover:from-red-500 hover:to-rose-500 text-white text-xs font-bold transition-all shadow-md shadow-red-950/50 flex items-center justify-center space-x-2"
              >
                <Sparkles className="w-4 h-4" />
                <span>Copy App Link</span>
              </button>
              <button
                onClick={() => window.location.reload()}
                className="w-full sm:w-auto px-5 py-2.5 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-zinc-200 text-xs font-semibold border border-zinc-700 transition-colors"
              >
                Refresh Members
              </button>
            </div>
          </div>
        ) : (
          <div className="bg-zinc-900 border border-zinc-800 rounded-3xl p-12 text-center max-w-md mx-auto">
            <Globe className="w-12 h-12 text-zinc-600 mx-auto mb-3" />
            <h3 className="text-base font-bold text-white mb-1">No Members Found Matching Filters</h3>
            <p className="text-xs text-zinc-400 mb-4">
              Try adjusting your search query or selecting "All Countries".
            </p>
            <button
              onClick={() => {
                setSearchQuery('');
                setSelectedCountry('All');
                setFilterOnlineOnly(false);
              }}
              className="px-4 py-2 bg-white text-black hover:bg-zinc-200 rounded-xl text-xs font-bold"
            >
              Clear All Filters
            </button>
          </div>
        )
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredMembers.map(member => {
            const isFriend = friendService.isFriend(member.id);

            return (
              <div
                key={member.id}
                className="bg-zinc-900/90 border border-zinc-800 rounded-2xl p-5 shadow-sm hover:border-red-500/40 hover:shadow-xl hover:shadow-red-950/20 transition-all flex flex-col justify-between group"
              >
                <div>
                  {/* Top Profile Header */}
                  <div className="flex items-start space-x-3.5 mb-3.5">
                    <div className="relative flex-shrink-0">
                      <img
                        src={member.avatarUrl}
                        alt={member.fullName}
                        width={56}
                        height={56}
                        loading="lazy"
                        className="w-14 h-14 rounded-2xl object-cover border border-zinc-800 group-hover:border-red-500/50 transition-colors"
                      />
                      {member.isOnline && (
                        <span
                          aria-label="Online now"
                          className="absolute -bottom-1 -right-1 w-3.5 h-3.5 bg-emerald-500 border-2 border-zinc-900 rounded-full"
                        />
                      )}
                    </div>

                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-2">
                        <h3 className="text-base font-bold text-white truncate group-hover:text-red-300 transition-colors">
                          {member.fullName}
                        </h3>
                        <span aria-hidden="true" className="text-base flex-shrink-0">{COUNTRY_FLAGS[member.country] || ''}</span>
                      </div>
                      <span className="text-xs text-zinc-400 font-medium block truncate">
                        @{member.username}
                      </span>
                      <span className="text-[11px] text-zinc-400 flex items-center space-x-1 mt-0.5">
                        <MapPin className="w-3 h-3 text-red-500 flex-shrink-0" aria-hidden="true" />
                        <span className="truncate">{member.city ? `${member.city}, ` : ''}{member.country}</span>
                      </span>
                    </div>
                  </div>

                  {/* Bio */}
                  <p className="text-xs text-zinc-300 leading-relaxed mb-3.5 line-clamp-2">
                    “{member.bio}”
                  </p>

                  {/* Languages */}
                  <div className="flex items-center space-x-1.5 text-xs text-zinc-400 mb-3">
                    <Languages className="w-3.5 h-3.5 text-red-400 flex-shrink-0" aria-hidden="true" />
                    <span className="truncate">
                      Speaks: <strong className="text-zinc-200">{member.languages.join(', ')}</strong>
                    </span>
                  </div>

                  {/* Interest Tags */}
                  <div className="flex flex-wrap gap-1.5 mb-4">
                    {member.interests.slice(0, 3).map((tag, idx) => (
                      <span
                        key={idx}
                        className="px-2 py-0.5 rounded-lg bg-zinc-950 border border-zinc-800 text-[10px] text-zinc-400 font-medium hover:border-red-900/40 hover:text-red-300 transition-colors"
                      >
                        #{tag}
                      </span>
                    ))}
                  </div>
                </div>

                {/* Primary Action Buttons */}
                <div className="pt-3.5 border-t border-zinc-800 flex items-center justify-between gap-2">
                  <div className="flex items-center space-x-1.5 flex-1">
                    {/* Start Real Video Call with Red Theme */}
                    <button
                      type="button"
                      onClick={() => handleStartCall(member, 'video')}
                      className="flex-1 min-h-[44px] py-2 px-3 rounded-xl bg-gradient-to-r from-red-600 to-rose-600 hover:from-red-500 hover:to-rose-500 text-white text-xs font-bold flex items-center justify-center space-x-1.5 press-feedback shadow-md shadow-red-950/60"
                    >
                      <Video className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Video</span>
                    </button>

                    {/* Start Voice Call */}
                    <button
                      type="button"
                      onClick={() => handleStartCall(member, 'voice')}
                      aria-label={`Voice call ${member.fullName}`}
                      className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl bg-zinc-800/80 hover:bg-zinc-800 hover:border-red-500/50 text-white text-xs font-semibold border border-zinc-700/80 press-feedback"
                    >
                      <Phone className="w-4 h-4 text-zinc-300" aria-hidden="true" />
                    </button>

                    {/* Message */}
                    <button
                      type="button"
                      onClick={() => onOpenMessage(member)}
                      aria-label={`Message ${member.fullName}`}
                      className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl bg-zinc-800/80 hover:bg-zinc-800 hover:border-red-500/50 text-zinc-300 hover:text-white text-xs font-semibold border border-zinc-700/80 press-feedback"
                    >
                      <MessageSquare className="w-4 h-4 text-zinc-300" aria-hidden="true" />
                    </button>
                  </div>

                  {/* Add / Friend Status */}
                  <button
                    type="button"
                    onClick={() => handleToggleFriend(member)}
                    aria-pressed={isFriend}
                    aria-label={isFriend ? `Remove ${member.fullName} from friends` : `Add ${member.fullName} to friends`}
                    className={`min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl text-xs font-semibold border press-feedback ${
                      isFriend
                        ? 'bg-red-950/60 border-red-500/50 text-red-300'
                        : 'bg-zinc-950 hover:bg-zinc-800 border-zinc-800 hover:border-red-900/50 text-zinc-300'
                    }`}
                  >
                    {isFriend ? <UserCheck className="w-4 h-4 text-red-400" aria-hidden="true" /> : <UserPlus className="w-4 h-4" aria-hidden="true" />}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
