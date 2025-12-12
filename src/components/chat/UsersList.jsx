import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import { Input } from '@/components/ui/input';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Button } from '@/components/ui/button';
import api, { toAbsoluteUrl, getFriendshipStatus, sendFriendRequest, cancelFriendRequest } from '@/services/api';
import { UserPlus, UserCheck, Clock, Loader2 } from 'lucide-react';
import AvatarDecoration from './AvatarDecoration';

// Minimum time between refresh requests (prevents spamming)
const REFRESH_COOLDOWN = 3000; // 3 seconds

const UsersList = ({ onSelectUser, currentUser, archivedUserIds = [] }) => {
  const { t } = useTranslation();
  const [users, setUsers] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [friendshipStatuses, setFriendshipStatuses] = useState({});
  const [friendActionLoading, setFriendActionLoading] = useState({});
  const lastFetchRef = useRef(0);
  const fetchControllerRef = useRef(null);

  useEffect(() => {
    // Force initial fetch to bypass cooldown
    const loadUsers = async () => {
      try {
        setLoading(true);
        setError('');
        
        const response = await api.get('/users');
        console.log('✅ Users loaded:', response.data?.length || 0);
        
        setUsers(response.data || []);
        fetchFriendshipStatuses(response.data || []);
        

      } catch (error) {
        console.error('❌ Error loading users:', error);
        setError('Failed to load users. Please try again.');
      } finally {
        setLoading(false);
      }
    };
    
    loadUsers();
    
    // Cleanup on unmount
    return () => {
      if (fetchControllerRef.current) {
        fetchControllerRef.current.abort();
      }
    };
  }, []);

  // Fetch friendship status for all users
  const fetchFriendshipStatuses = async (userList) => {
    const statuses = {};
    await Promise.all(
      userList.map(async (user) => {
        try {
          const status = await getFriendshipStatus(user._id);
          statuses[user._id] = status;
        } catch {
          statuses[user._id] = { status: 'none' };
        }
      })
    );
    setFriendshipStatuses(statuses);
  };

  const handleAddFriend = async (e, userId) => {
    e.stopPropagation();
    setFriendActionLoading(prev => ({ ...prev, [userId]: true }));
    try {
      const result = await sendFriendRequest(userId);
      setFriendshipStatuses(prev => ({
        ...prev,
        [userId]: { status: 'request_sent', requestId: result._id }
      }));
    } catch (error) {
      console.error('Error sending friend request:', error);
    } finally {
      setFriendActionLoading(prev => ({ ...prev, [userId]: false }));
    }
  };

  const handleCancelRequest = async (e, userId, requestId) => {
    e.stopPropagation();
    setFriendActionLoading(prev => ({ ...prev, [userId]: true }));
    try {
      await cancelFriendRequest(requestId);
      setFriendshipStatuses(prev => ({
        ...prev,
        [userId]: { status: 'none' }
      }));
    } catch (error) {
      console.error('Error cancelling request:', error);
    } finally {
      setFriendActionLoading(prev => ({ ...prev, [userId]: false }));
    }
  };

  const fetchUsers = useCallback(async (force = false) => {
    // Prevent rapid refresh requests
    const now = Date.now();
    if (!force && now - lastFetchRef.current < REFRESH_COOLDOWN) {
      console.log('⏳ Refresh cooldown active, skipping...');
      return;
    }
    
    // Cancel any pending request
    if (fetchControllerRef.current) {
      fetchControllerRef.current.abort();
    }
    fetchControllerRef.current = new AbortController();
    
    try {
      setLoading(true);
      setError('');
      lastFetchRef.current = now;

      const response = await api.get('/users', {
        signal: fetchControllerRef.current.signal
      });

      setUsers(response.data);
      fetchFriendshipStatuses(response.data);
    } catch (error) {
      // Ignore abort errors (from cancellation)
      if (error.name === 'AbortError' || error.name === 'CanceledError') {
        return;
      }
      console.error('❌ Error fetching users:', error);
      setError('Failed to load users. Please try again.');
    } finally {
      setLoading(false);
    }
  }, []);

  const handleSearch = async () => {
    if (!searchTerm.trim()) {
      fetchUsers(); // إذا البحث فاضي، رجع كل اليوزرز
      return;
    }

    try {
      setLoading(true);
      const response = await api.get(`/users/search?query=${encodeURIComponent(searchTerm)}`);
      setUsers(response.data);
    } catch (error) {
      console.error('❌ Error searching users:', error);
      setError('Search failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  // Filter locally for instant response while typing
  const filteredUsers = users.filter(user => {
    if (!user) return false;
    if (archivedUserIds?.includes?.(user._id)) return false; // hide users with archived conversation

    const username = user.username || '';
    const displayName = user.displayName || '';
    const email = user.email || '';
    const q = searchTerm.toLowerCase();

    return (
      username.toLowerCase().includes(q) ||
      displayName.toLowerCase().includes(q) ||
      email.toLowerCase().includes(q)
    );
  });

  const formatLastSeen = (lastSeen) => {
    if (!lastSeen) return t('chat.offline');

    const now = new Date();
    const lastSeenDate = new Date(lastSeen);
    const diffInMinutes = Math.floor((now - lastSeenDate) / (1000 * 60));

    if (diffInMinutes < 1) return t('chat.justNow');
    if (diffInMinutes < 60) return t('time.minutesAgo', { count: diffInMinutes });
    if (diffInMinutes < 1440) return t('time.hoursAgo', { count: Math.floor(diffInMinutes / 60) });
    return lastSeenDate.toLocaleDateString();
  };

  const getActiveNoteText = (note) => {
    if (!note || !note.text) return '';
    if (!note.expiresAt) return note.text;
    try {
      const expires = new Date(note.expiresAt);
      if (expires <= new Date()) return '';
      return note.text;
    } catch {
      return note.text;
    }
  };

  return (
    <div className="w-full bg-card flex flex-col h-full min-h-0">
      {/* Header */}
      <div className="p-4 border-b border-border/50">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-xl font-bold text-foreground">{t('users.allUsers')}</h2>
          <div className="flex items-center gap-2 rtl:flex-row-reverse">
            <button
              onClick={fetchUsers}
              className="text-xs text-primary hover:text-primary/80 disabled:opacity-50"
              disabled={loading}
            >
              {loading ? t('users.refreshing') : t('users.refresh')}
            </button>
            <span className="text-xs text-muted-foreground">
              {users.length} {t('users.users')}
            </span>
          </div>
        </div>

        {/* Search */}
        <div className="relative">
          <Input
            placeholder={t('users.search')}
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            onKeyPress={(e) => {
              if (e.key === 'Enter') handleSearch();
            }}
            className="bg-background/50 border-border/50 rounded-full ps-10 h-10 focus:bg-background transition-colors"
          />
          <div className="absolute start-3 top-1/2 transform -translate-y-1/2 text-muted-foreground">
            <SearchIcon className="h-4 w-4" />
          </div>
        </div>
      </div>

      {/* Users List */}
      <ScrollArea className="flex-1 min-h-0">
        <div className="p-2">
          {error && (
            <div className="text-center text-destructive text-sm py-2 bg-destructive/10 rounded mb-2">
              {error}
            </div>
          )}

          {loading ? (
            <div className="text-center text-muted-foreground py-4">
              <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-primary mx-auto mb-2"></div>
              {t('users.loadingUsers')}
            </div>
          ) : (
            filteredUsers.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-12 px-4 text-center">
                <div className="w-16 h-16 bg-muted rounded-full flex items-center justify-center mb-4">
                  <UserIcon className="h-6 w-6 text-muted-foreground" />
                </div>
                <h3 className="font-semibold text-foreground mb-2">
                  {searchTerm ? t('users.noUsersFound') : t('users.noUsersAvailable')}
                </h3>
                <p className="text-sm text-muted-foreground max-w-xs">
                  {searchTerm ? t('chat.tryDifferentName') : t('users.usersWillAppear')}
                </p>
              </div>
            ) : (
              <div>
                {filteredUsers.map((user) => (
                  <div
                    key={user._id}
                    className="relative group flex items-center justify-between hover:bg-accent/30 transition-colors pe-3 sm:pe-4 rtl:flex-row-reverse"
                  >
                    <Button
                      variant="ghost"
                      className="flex-1 justify-start p-2 sm:p-3 h-auto rounded-none hover:bg-transparent"
                      onClick={() => onSelectUser(user)}
                    >
                      <div className="flex items-center gap-3 w-full rtl:flex-row-reverse">
                        {/* Avatar Container */}
                        <div className="relative flex-shrink-0 overflow-visible">
                          {/* Avatar Decoration */}
                          <AvatarDecoration decorationId={user.avatarDecoration} size="md" />
                          <div 
                            className={`w-12 h-12 rounded-full bg-gradient-to-br from-primary/20 to-primary/10 flex items-center justify-center overflow-hidden transition-all duration-200 ${getActiveNoteText(user.note) ? 'ring-2 ring-primary/80 ring-offset-2 ring-offset-background group-hover:scale-105' : 'group-hover:scale-105'}`} 
                            style={user.avatarDecoration ? { transform: 'scale(1.12)' } : undefined}
                          >
                            <span className="text-lg font-semibold text-primary">
                              {(user.username?.charAt(0) || 'U').toUpperCase()}
                            </span>
                            {user.profilePic && (
                              <img
                                src={toAbsoluteUrl(user.profilePic)}
                                alt={user.username}
                                className="absolute inset-0 w-full h-full object-cover"
                                loading="lazy"
                                decoding="async"
                                onError={(e) => {
                                  e.target.style.display = 'none';
                                }}
                              />
                            )}
                          </div>

                          {/* Online Status Indicator */}
                          <div className={`absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full border-2 border-background transition-all ${user.isOnline ? 'bg-green-500' : 'bg-muted-foreground/50'}`}></div>
                        </div>

                        {/* Content */}
                        <div className="flex-1 min-w-0 text-left rtl:text-right">
                          <div className="flex items-center justify-between mb-0.5 sm:mb-1 rtl:flex-row-reverse">
                            <p className="font-semibold text-foreground text-sm truncate">
                              {user.displayName || user.username || t('chat.unknownUser')}
                            </p>
                          </div>

                          {getActiveNoteText(user.note) && (
                            <p className="text-xs text-primary/90 truncate mb-0.5">
                              {getActiveNoteText(user.note)}
                            </p>
                          )}
                          <p className="text-xs sm:text-sm text-muted-foreground truncate">
                            {user.email}
                          </p>
                          <p className="text-[10px] sm:text-xs text-muted-foreground">
                            {user.isOnline ? (
                              <span className="text-green-600">● {t('chat.online')}</span>
                            ) : (
                              `${t('chat.lastSeen')}: ${formatLastSeen(user.lastSeen)}`
                            )}
                          </p>
                        </div>
                      </div>
                    </Button>

                    {/* Friend Action Button */}
                    <div className="flex-shrink-0 ms-1 sm:ms-2">
                      {friendActionLoading[user._id] ? (
                        <Loader2 className="h-8 w-8 sm:h-9 sm:w-9 p-2 animate-spin text-muted-foreground" />
                      ) : friendshipStatuses[user._id]?.status === 'friends' ? (
                        <div className="h-8 w-8 sm:h-9 sm:w-9 flex items-center justify-center rounded-full bg-green-500/10 text-green-500">
                          <UserCheck className="h-4 w-4 sm:h-5 sm:w-5" title={t('users.friends')} />
                        </div>
                      ) : friendshipStatuses[user._id]?.status === 'request_sent' ? (
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={(e) => handleCancelRequest(e, user._id, friendshipStatuses[user._id].requestId)}
                          className="h-8 w-8 sm:h-9 sm:w-9 rounded-full bg-muted text-muted-foreground hover:bg-destructive/10 hover:text-destructive transition-colors"
                          title={t('users.cancelRequest')}
                        >
                          <Clock className="h-4 w-4" />
                        </Button>
                      ) : friendshipStatuses[user._id]?.status === 'request_received' ? (
                        <span className="text-[10px] sm:text-xs font-medium text-primary bg-primary/10 px-2 py-1 rounded-full">{t('users.pending')}</span>
                      ) : (
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={(e) => handleAddFriend(e, user._id)}
                          className="h-8 w-8 sm:h-9 sm:w-9 rounded-full bg-primary/10 text-primary hover:bg-primary hover:text-primary-foreground shadow-sm hover:shadow-md transition-all duration-300"
                          title={t('users.addFriend')}
                        >
                          <UserPlus className="h-4 w-4 sm:h-5 sm:w-5" />
                        </Button>
                      )}
                    </div>

                    {/* Bottom border */}
                    <div className="absolute bottom-0 start-14 end-0 h-px bg-border/50"></div>
                  </div>
                ))}
              </div>
            )
          )}
        </div>
      </ScrollArea>
    </div>
  );
};

// Icon Components
const SearchIcon = ({ className }) => (
  <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
  </svg>
);

const UserIcon = ({ className }) => (
  <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
  </svg>
);

export default UsersList;
