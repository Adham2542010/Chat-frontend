import React, { useState, useEffect, useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import { Input } from '@/components/ui/input';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { toAbsoluteUrl, getFriends, getPendingFriendRequests, getSentFriendRequests, acceptFriendRequest, rejectFriendRequest, cancelFriendRequest, removeFriend, sendFriendRequest as sendFriendRequestApi, blockUser } from '@/services/api';
import AvatarDecoration from './AvatarDecoration';
import { useSocket } from '@/context/SocketContext';
import { UserPlus, UserMinus, Check, X, Clock, Users, Bell, Search, ChevronRight, Ban } from 'lucide-react';

const FriendsList = ({ onSelectUser, currentUser, onTierUp, onFriendRemoved }) => {
  const { t } = useTranslation();
  const { socket } = useSocket();
  const [activeView, setActiveView] = useState('friends'); // 'friends', 'requests', 'sent'
  const [friends, setFriends] = useState([]);
  const [pendingRequests, setPendingRequests] = useState([]);
  const [sentRequests, setSentRequests] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState({});

  const fetchData = useCallback(async () => {
    try {
      setLoading(true);
      const [friendsData, pendingData, sentData] = await Promise.all([
        getFriends(),
        getPendingFriendRequests(),
        getSentFriendRequests()
      ]);
      setFriends(friendsData || []);
      setPendingRequests(pendingData || []);
      setSentRequests(sentData || []);


    } catch (error) {
      console.error('Error fetching friends data:', error);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  // Socket listeners for real-time updates
  useEffect(() => {
    if (!socket) return;

    const handleFriendRequestReceived = (request) => {
      setPendingRequests(prev => [request, ...prev.filter(r => r._id !== request._id)]);
    };

    const handleFriendRequestAccepted = (request) => {
      setSentRequests(prev => prev.filter(r => r._id !== request._id));
      if (request.to) {
        setFriends(prev => {
          if (prev.some(f => f._id === request.to._id)) return prev;
          // Just update the friends list - tier celebration is handled globally in Chat.jsx
          return [...prev, request.to];
        });
      }
    };

    socket.on('friend_request_received', handleFriendRequestReceived);
    socket.on('friend_request_accepted', handleFriendRequestAccepted);

    return () => {
      socket.off('friend_request_received', handleFriendRequestReceived);
      socket.off('friend_request_accepted', handleFriendRequestAccepted);
    };
  }, [socket]);

  const handleAccept = async (requestId) => {
    setActionLoading(prev => ({ ...prev, [requestId]: 'accept' }));
    try {
      const result = await acceptFriendRequest(requestId);
      setPendingRequests(prev => prev.filter(r => r._id !== requestId));
      if (result.from) {
        const newCount = friends.length + 1;
        const newTier = Math.min(newCount + 1, 9);
        
        setFriends(prev => [...prev, result.from]);
        
        // Show tier celebration for every new friend (up to tier 9)
        if (newCount <= 8 && onTierUp) {
          onTierUp(newTier, newCount);
        }
      }
    } catch (error) {
      console.error('Error accepting request:', error);
    } finally {
      setActionLoading(prev => ({ ...prev, [requestId]: null }));
    }
  };

  const handleReject = async (requestId) => {
    setActionLoading(prev => ({ ...prev, [requestId]: 'reject' }));
    try {
      const result = await rejectFriendRequest(requestId);
      setPendingRequests(prev => prev.filter(r => r._id !== requestId));
      // Return rejection info for potential block prompt
      return result;
    } catch (error) {
      console.error('Error rejecting request:', error);
    } finally {
      setActionLoading(prev => ({ ...prev, [requestId]: null }));
    }
  };

  const handleBlockUser = async (userId) => {
    setActionLoading(prev => ({ ...prev, [userId]: 'block' }));
    try {
      await blockUser(userId);
      // Remove any pending requests from this user
      setPendingRequests(prev => prev.filter(r => r.from?._id !== userId));
    } catch (error) {
      console.error('Error blocking user:', error);
    } finally {
      setActionLoading(prev => ({ ...prev, [userId]: null }));
    }
  };

  const handleCancel = async (requestId) => {
    setActionLoading(prev => ({ ...prev, [requestId]: 'cancel' }));
    try {
      await cancelFriendRequest(requestId);
      setSentRequests(prev => prev.filter(r => r._id !== requestId));
    } catch (error) {
      console.error('Error cancelling request:', error);
    } finally {
      setActionLoading(prev => ({ ...prev, [requestId]: null }));
    }
  };

  const handleRemoveFriend = async (friendId) => {
    setActionLoading(prev => ({ ...prev, [friendId]: 'remove' }));
    try {
      await removeFriend(friendId);
      const newCount = friends.length - 1;
      setFriends(prev => prev.filter(f => f._id !== friendId));
      
      // Notify parent about friend removal for tier update
      if (onFriendRemoved) {
        onFriendRemoved(newCount);
      }
    } catch (error) {
      console.error('Error removing friend:', error);
    } finally {
      setActionLoading(prev => ({ ...prev, [friendId]: null }));
    }
  };

  const filteredFriends = friends.filter(friend => {
    const q = searchTerm.toLowerCase();
    return (
      friend?.username?.toLowerCase().includes(q) ||
      friend?.displayName?.toLowerCase().includes(q)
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

  return (
    <div className="w-full bg-card flex flex-col h-full min-h-0">
      {/* Header */}
      <div className="p-4 border-b border-border/50">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-xl font-bold text-foreground">{t('friends.title')}</h2>
          <div className="flex items-center gap-2 rtl:flex-row-reverse">
            {pendingRequests.length > 0 && (
              <Badge variant="destructive" className="text-xs">
                {pendingRequests.length}
              </Badge>
            )}
            <button
              onClick={fetchData}
              className="text-xs text-primary hover:text-primary/80 disabled:opacity-50"
              disabled={loading}
            >
              {loading ? t('friends.loading') : t('friends.refresh')}
            </button>
          </div>
        </div>

        {/* Tabs */}
        <div className="flex gap-1 p-1 bg-muted/50 rounded-lg mb-3">
          <button
            onClick={() => setActiveView('friends')}
            className={`flex-1 px-3 py-1.5 text-sm rounded-md transition-colors ${
              activeView === 'friends' 
                ? 'bg-background text-foreground shadow-sm' 
                : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            <Users className="w-4 h-4 inline me-1" />
            {t('friends.friendsTab')} ({friends.length})
          </button>
          <button
            onClick={() => setActiveView('requests')}
            className={`flex-1 px-3 py-1.5 text-sm rounded-md transition-colors relative ${
              activeView === 'requests' 
                ? 'bg-background text-foreground shadow-sm' 
                : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            <Bell className="w-4 h-4 inline me-1" />
            {t('friends.requestsTab')}
            {pendingRequests.length > 0 && (
              <span className="absolute -top-1 -end-1 w-5 h-5 bg-destructive text-destructive-foreground text-xs rounded-full flex items-center justify-center">
                {pendingRequests.length}
              </span>
            )}
          </button>
          <button
            onClick={() => setActiveView('sent')}
            className={`flex-1 px-3 py-1.5 text-sm rounded-md transition-colors ${
              activeView === 'sent' 
                ? 'bg-background text-foreground shadow-sm' 
                : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            <Clock className="w-4 h-4 inline me-1" />
            {t('friends.sentTab')} ({sentRequests.length})
          </button>
        </div>

        {/* Search (only for friends view) */}
        {activeView === 'friends' && (
          <div className="relative">
            <Input
              placeholder={t('friends.searchFriends')}
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="bg-background/50 border-border/50 rounded-full ps-10 h-10"
            />
            <Search className="absolute start-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          </div>
        )}
      </div>

      {/* Content */}
      <ScrollArea className="flex-1 min-h-0">
        <div className="p-2">
          {loading ? (
            <div className="text-center text-muted-foreground py-8">
              <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-primary mx-auto mb-2" />
              {t('friends.loading')}
            </div>
          ) : activeView === 'friends' ? (
            <FriendsView 
              friends={filteredFriends}
              onSelectUser={onSelectUser}
              onRemove={handleRemoveFriend}
              actionLoading={actionLoading}
              formatLastSeen={formatLastSeen}
              searchTerm={searchTerm}
              t={t}
            />
          ) : activeView === 'requests' ? (
            <RequestsView 
              requests={pendingRequests}
              onAccept={handleAccept}
              onReject={handleReject}
              onBlock={handleBlockUser}
              actionLoading={actionLoading}
              t={t}
            />
          ) : (
            <SentRequestsView 
              requests={sentRequests}
              onCancel={handleCancel}
              actionLoading={actionLoading}
              t={t}
            />
          )}
        </div>
      </ScrollArea>
    </div>
  );
};


// Friends View Component
const FriendsView = ({ friends, onSelectUser, onRemove, actionLoading, formatLastSeen, searchTerm, t }) => {
  if (friends.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-12 px-4 text-center">
        <div className="w-16 h-16 bg-muted rounded-full flex items-center justify-center mb-4">
          <Users className="h-6 w-6 text-muted-foreground" />
        </div>
        <h3 className="font-semibold text-foreground mb-2">
          {searchTerm ? t('friends.noFriendsFound') : t('friends.noFriendsYet')}
        </h3>
        <p className="text-sm text-muted-foreground max-w-xs">
          {searchTerm ? t('friends.tryDifferentSearch') : t('friends.addFriendsToStart')}
        </p>
      </div>
    );
  }

  return (
    <div>
      {friends.map((friend) => (
        <div
          key={friend._id}
          className="relative group cursor-pointer transition-all duration-200 hover:bg-accent/30"
        >
          <div className="flex items-center p-3 rtl:flex-row-reverse">
            <button
              onClick={() => onSelectUser(friend)}
              className="flex items-center gap-3 flex-1 min-w-0 rtl:flex-row-reverse"
            >
              <div className="relative flex-shrink-0 overflow-visible">
                {/* Avatar Decoration */}
                <AvatarDecoration decorationId={friend.avatarDecoration} size="md" />
                <div className="w-12 h-12 rounded-full bg-gradient-to-br from-primary/20 to-primary/10 flex items-center justify-center overflow-hidden" style={friend.avatarDecoration ? { transform: 'scale(1.12)' } : undefined}>
                  <span className="text-lg font-semibold text-primary">
                    {(friend.username?.charAt(0) || 'U').toUpperCase()}
                  </span>
                  {friend.profilePic && (
                    <img
                      src={toAbsoluteUrl(friend.profilePic)}
                      alt={friend.username}
                      className="absolute inset-0 w-full h-full object-cover"
                      onError={(e) => { e.target.style.display = 'none'; }}
                    />
                  )}
                </div>
                <div className={`absolute -bottom-0.5 -end-0.5 w-3 h-3 rounded-full border-2 border-background ${friend.isOnline ? 'bg-green-500' : 'bg-muted-foreground/50'}`} />
              </div>
              <div className="flex-1 min-w-0 text-left rtl:text-right">
                <p className="font-semibold text-foreground text-sm truncate">{friend.displayName || friend.username}</p>
                <p className="text-xs text-muted-foreground">
                  {friend.isOnline ? <span className="text-green-600">● {t('chat.online')}</span> : formatLastSeen(friend.lastSeen)}
                </p>
              </div>
            </button>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => onRemove(friend._id)}
              disabled={actionLoading[friend._id] === 'remove'}
              className="opacity-0 group-hover:opacity-100 transition-opacity text-destructive hover:text-destructive hover:bg-destructive/10"
            >
              {actionLoading[friend._id] === 'remove' ? (
                <div className="animate-spin h-4 w-4 border-2 border-current border-t-transparent rounded-full" />
              ) : (
                <UserMinus className="h-4 w-4" />
              )}
            </Button>
          </div>
          <div className="absolute bottom-0 start-14 end-0 h-px bg-border/50" />
        </div>
      ))}
    </div>
  );
};

// Pending Requests View Component
const RequestsView = ({ requests, onAccept, onReject, onBlock, actionLoading, t }) => {
  if (requests.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-12 px-4 text-center">
        <div className="w-16 h-16 bg-muted rounded-full flex items-center justify-center mb-4">
          <Bell className="h-6 w-6 text-muted-foreground" />
        </div>
        <h3 className="font-semibold text-foreground mb-2">{t('friends.noPendingRequests')}</h3>
        <p className="text-sm text-muted-foreground">{t('friends.requestsWillAppear')}</p>
      </div>
    );
  }

  return (
    <div>
      {requests.map((request) => {
        const rejectionCount = request.rejectionCount || 0;
        const showBlockOption = rejectionCount >= 3; // Show after 3 rejections (this will be the 4th)
        
        return (
          <div key={request._id} className="p-3 hover:bg-accent/30 transition-colors">
            <div className="flex items-center gap-3 rtl:flex-row-reverse">
              <div className="relative flex-shrink-0">
                <div className="w-12 h-12 rounded-full bg-gradient-to-br from-primary/20 to-primary/10 flex items-center justify-center overflow-hidden">
                  <span className="text-lg font-semibold text-primary">
                    {(request.from?.username?.charAt(0) || 'U').toUpperCase()}
                  </span>
                  {request.from?.profilePic && (
                    <img
                      src={toAbsoluteUrl(request.from.profilePic)}
                      alt={request.from.username}
                      className="absolute inset-0 w-full h-full object-cover"
                      onError={(e) => { e.target.style.display = 'none'; }}
                    />
                  )}
                </div>
              </div>
              <div className="flex-1 min-w-0 text-left rtl:text-right">
                <p className="font-semibold text-foreground text-sm truncate">{request.from?.displayName || request.from?.username}</p>
                <p className="text-xs text-muted-foreground">
                  {rejectionCount > 0 
                    ? t('friends.requestNumber', { number: rejectionCount + 1 })
                    : t('friends.wantsToBeFriend')}
                </p>
              </div>
              <div className="flex gap-2 rtl:flex-row-reverse">
                <Button
                  size="sm"
                  onClick={() => onAccept(request._id)}
                  disabled={actionLoading[request._id]}
                  className="h-8 px-3"
                  title={t('friends.accept')}
                >
                  {actionLoading[request._id] === 'accept' ? (
                    <div className="animate-spin h-4 w-4 border-2 border-current border-t-transparent rounded-full" />
                  ) : (
                    <Check className="h-4 w-4" />
                  )}
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => onReject(request._id)}
                  disabled={actionLoading[request._id]}
                  className="h-8 px-3"
                  title={t('friends.reject')}
                >
                  {actionLoading[request._id] === 'reject' ? (
                    <div className="animate-spin h-4 w-4 border-2 border-current border-t-transparent rounded-full" />
                  ) : (
                    <X className="h-4 w-4" />
                  )}
                </Button>
                {showBlockOption && (
                  <Button
                    variant="destructive"
                    size="sm"
                    onClick={() => onBlock(request.from?._id)}
                    disabled={actionLoading[request.from?._id] === 'block'}
                    className="h-8 px-3"
                    title={t('friends.block')}
                  >
                    {actionLoading[request.from?._id] === 'block' ? (
                      <div className="animate-spin h-4 w-4 border-2 border-current border-t-transparent rounded-full" />
                    ) : (
                      <Ban className="h-4 w-4" />
                    )}
                  </Button>
                )}
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
};

// Sent Requests View Component
const SentRequestsView = ({ requests, onCancel, actionLoading, t }) => {
  if (requests.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-12 px-4 text-center">
        <div className="w-16 h-16 bg-muted rounded-full flex items-center justify-center mb-4">
          <Clock className="h-6 w-6 text-muted-foreground" />
        </div>
        <h3 className="font-semibold text-foreground mb-2">{t('friends.noSentRequests')}</h3>
        <p className="text-sm text-muted-foreground">{t('friends.sentRequestsWillAppear')}</p>
      </div>
    );
  }

  return (
    <div>
      {requests.map((request) => (
        <div key={request._id} className="p-3 hover:bg-accent/30 transition-colors">
          <div className="flex items-center gap-3 rtl:flex-row-reverse">
            <div className="relative flex-shrink-0">
              <div className="w-12 h-12 rounded-full bg-gradient-to-br from-primary/20 to-primary/10 flex items-center justify-center overflow-hidden">
                <span className="text-lg font-semibold text-primary">
                  {(request.to?.username?.charAt(0) || 'U').toUpperCase()}
                </span>
                {request.to?.profilePic && (
                  <img
                    src={toAbsoluteUrl(request.to.profilePic)}
                    alt={request.to.username}
                    className="absolute inset-0 w-full h-full object-cover"
                    onError={(e) => { e.target.style.display = 'none'; }}
                  />
                )}
              </div>
            </div>
            <div className="flex-1 min-w-0 text-left rtl:text-right">
              <p className="font-semibold text-foreground text-sm truncate">{request.to?.displayName || request.to?.username}</p>
              <p className="text-xs text-muted-foreground">{t('friends.requestPending')}</p>
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={() => onCancel(request._id)}
              disabled={actionLoading[request._id] === 'cancel'}
              className="h-8"
            >
              {actionLoading[request._id] === 'cancel' ? (
                <div className="animate-spin h-4 w-4 border-2 border-current border-t-transparent rounded-full" />
              ) : (
                t('users.cancelRequest')
              )}
            </Button>
          </div>
        </div>
      ))}
    </div>
  );
};

export default FriendsList;
