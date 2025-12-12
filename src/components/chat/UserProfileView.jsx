import React, { useMemo, useState, useRef, useEffect, Suspense } from 'react';
import { useTranslation } from 'react-i18next';
import { motion } from 'motion/react';
import { Button } from '@/components/ui/button';
import AvatarDecoration from './AvatarDecoration';
import { toAbsoluteUrl } from '@/services/api';
import {
  ArrowLeft,
  MapPin,
  MessageCircle,
  UserPlus,
  UserCheck,
  Clock,
  Loader2
} from 'lucide-react';

const SongPreviewModal = React.lazy(() => import('./SongPreviewModal'));

/**
 * Calculate relative luminance of a hex color
 */
const getLuminance = (hex) => {
  const rgb = hexToRgb(hex);
  if (!rgb) return 0.5;
  const [r, g, b] = [rgb.r, rgb.g, rgb.b].map(v => {
    v /= 255;
    return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};

const hexToRgb = (hex) => {
  const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
  return result ? {
    r: parseInt(result[1], 16),
    g: parseInt(result[2], 16),
    b: parseInt(result[3], 16)
  } : null;
};

const shouldUseLightText = (startColor, endColor) => {
  const lum1 = getLuminance(startColor);
  const lum2 = getLuminance(endColor);
  const avgLuminance = (lum1 + lum2) / 2;
  return avgLuminance < 0.5;
};

const useTextColors = (startColor, endColor) => {
  return useMemo(() => {
    const isLight = shouldUseLightText(startColor, endColor);
    return {
      primary: isLight ? 'text-white' : 'text-gray-900',
      secondary: isLight ? 'text-white/80' : 'text-gray-700',
      muted: isLight ? 'text-white/60' : 'text-gray-500',
      faded: isLight ? 'text-white/50' : 'text-gray-400',
      divider: isLight ? 'via-white/20' : 'via-gray-900/20',
      border: isLight ? 'border-white/20' : 'border-gray-900/20',
      borderLight: isLight ? 'border-white/10' : 'border-gray-900/10',
      bg: isLight ? 'bg-white/10' : 'bg-gray-900/10',
      bgHover: isLight ? 'hover:bg-white/20' : 'hover:bg-gray-900/20',
      icon: isLight ? 'text-white' : 'text-gray-900',
    };
  }, [startColor, endColor]);
};

const UserProfileView = ({
  user,
  onBack,
  onStartChat,
  friendshipStatus,
  onAddFriend,
  onCancelRequest,
  friendActionLoading,
}) => {
  const { t } = useTranslation();
  const [showSongPreview, setShowSongPreview] = useState(false);
  const [isPlayingSong, setIsPlayingSong] = useState(false);
  const audioRef = useRef(null);

  const fetchFreshPreviewUrl = (trackId) => {
    return new Promise((resolve) => {
      const callbackName = `deezerTrack_${Date.now()}`;
      const timeout = setTimeout(() => {
        delete window[callbackName];
        resolve(null);
      }, 5000);

      window[callbackName] = (data) => {
        clearTimeout(timeout);
        delete window[callbackName];
        const script = document.getElementById(callbackName);
        if (script) script.remove();
        resolve(data?.preview || null);
      };

      const script = document.createElement('script');
      script.id = callbackName;
      script.src = `https://api.deezer.com/track/${trackId}?output=jsonp&callback=${callbackName}`;
      script.onerror = () => {
        clearTimeout(timeout);
        delete window[callbackName];
        resolve(null);
      };
      document.body.appendChild(script);
    });
  };

  const handlePlaySong = async (e) => {
    e.stopPropagation();
    if (!user?.profileSong?.id || !audioRef.current) return;
    
    if (isPlayingSong) {
      audioRef.current.pause();
      setIsPlayingSong(false);
    } else {
      // Fetch fresh preview URL from Deezer API
      const freshPreviewUrl = await fetchFreshPreviewUrl(user.profileSong.id);
      if (!freshPreviewUrl) {
        console.error('🎵 Could not fetch preview URL');
        return;
      }
      
      audioRef.current.src = freshPreviewUrl;
      audioRef.current.play().catch(err => {
        console.error('🎵 Audio play error:', err);
        setIsPlayingSong(false);
      });
      setIsPlayingSong(true);
    }
  };

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    const handleEnded = () => setIsPlayingSong(false);
    audio.addEventListener('ended', handleEnded);
    return () => audio.removeEventListener('ended', handleEnded);
  }, []);

  const handleSongPreviewOpen = () => {
    // Stop profile song when modal opens
    if (audioRef.current && isPlayingSong) {
      audioRef.current.pause();
      setIsPlayingSong(false);
    }
  };
  
  if (!user) return null;

  const cardStartColor = user.cardColor || '#3b82f6';
  const cardEndColor = user.cardColorEnd || '#06b6d4';
  const colors = useTextColors(cardStartColor, cardEndColor);

  const cardBackground = useMemo(() => {
    const opacity = user.cardOpacity ?? 80;
    const alpha = Math.round((opacity / 100) * 255).toString(16).padStart(2, '0');
    return `linear-gradient(to bottom right, ${cardStartColor}${alpha}, ${cardEndColor}${alpha})`;
  }, [cardStartColor, cardEndColor, user.cardOpacity]);

  const bannerImage = user.bannerImage || '';
  const bannerColor = user.bannerColor || '#3b82f6';
  const bannerColorEnd = user.bannerColorEnd || '#06b6d4';
  const bannerOpacity = user.bannerOpacity ?? 100;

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
    <div className="flex-1 overflow-y-auto bg-gradient-to-br from-background via-background to-primary/5">
      {/* Header */}
      <motion.header
        initial={{ y: -20, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        className="sticky top-0 z-40 px-4 py-4 bg-background/80 backdrop-blur-xl border-b border-border/50"
      >
        <div className="max-w-4xl mx-auto flex items-center gap-4">
          <Button
            variant="ghost"
            size="icon"
            onClick={onBack}
            className="rounded-full"
          >
            <ArrowLeft className="h-5 w-5" />
          </Button>

          <div className="flex-1">
            <h1 className="font-bold text-lg bg-gradient-to-r from-primary to-primary/60 bg-clip-text text-transparent">
              {user.displayName || user.username}
            </h1>
            <p className="text-xs text-muted-foreground flex items-center gap-1">
              <span className={`w-2 h-2 rounded-full ${user.isOnline ? 'bg-green-500' : 'bg-gray-400'}`}></span>
              {user.isOnline ? t('chat.online') : formatLastSeen(user.lastSeen)}
            </p>
          </div>

          {/* Action Buttons - Show Message only if friends */}
          {friendshipStatus?.status === 'friends' && (
            <div className="flex gap-2">
              <Button
                variant="default"
                size="sm"
                onClick={() => onStartChat(user)}
                className="rounded-full"
              >
                <MessageCircle className="h-4 w-4 me-1" />
                {t('chat.message')}
              </Button>
            </div>
          )}
        </div>
      </motion.header>

      {/* Profile Content */}
      <div className="min-h-screen bg-gradient-to-br from-slate-50 to-blue-50/30 dark:from-slate-950 dark:to-blue-950/20">
        <div className="max-w-6xl mx-auto px-4 py-8">
          {/* Hero Banner */}
          <div className="relative mb-32 sm:mb-28 md:mb-24">
            <div
              className="h-48 sm:h-52 md:h-56 lg:h-64 rounded-3xl relative overflow-hidden shadow-2xl"
              style={{
                backgroundColor: bannerImage ? 'transparent' : undefined,
                background: bannerImage ? undefined : `linear-gradient(to right, ${bannerColor}, ${bannerColorEnd})`,
                opacity: bannerOpacity / 100
              }}
            >
              {bannerImage && (
                <img
                  src={toAbsoluteUrl(bannerImage)}
                  alt="Profile banner"
                  className="absolute inset-0 w-full h-full object-cover"
                />
              )}
              {!bannerImage && (
                <div className="absolute inset-0 opacity-10">
                  <div className="absolute top-1/4 -left-10 w-32 h-32 bg-white rounded-full blur-xl"></div>
                  <div className="absolute bottom-1/4 -right-10 w-40 h-40 bg-white rounded-full blur-xl"></div>
                </div>
              )}

              {/* Status Badge */}
              <div className="absolute top-6 right-6">
                <motion.div
                  whileHover={{ scale: 1.05 }}
                  className={`backdrop-blur-lg px-4 py-2 rounded-full flex items-center gap-2 text-sm font-semibold shadow-lg border border-white/20 ${
                    user.isOnline ? 'bg-green-500/20 text-white' : 'bg-white/20 text-white'
                  }`}
                >
                  <div className={`w-2 h-2 rounded-full ${user.isOnline ? 'bg-green-400 animate-pulse' : 'bg-gray-400'}`}></div>
                  {user.isOnline ? t('chat.online') : t('chat.offline')}
                </motion.div>
              </div>
            </div>

            {/* Profile Card - less overlap on mobile to show more banner */}
            <div className="relative -mt-12 sm:-mt-16 md:-mt-20 px-2 sm:px-4">
              <div
                className={`backdrop-blur-xl border ${colors.border} dark:border-white/10 rounded-3xl p-6 shadow-2xl transition-all duration-300 relative overflow-hidden`}
                style={{
                  background: cardBackground,
                  boxShadow: '0 8px 32px 0 rgba(31, 38, 135, 0.37)'
                }}
              >
                {/* Animated GIF Overlay - Admin only */}
                {user.role === 'admin' && (
                  <img
                    src="/World of Our Fantasy.gif"
                    alt=""
                    className="absolute inset-0 w-full h-full object-cover pointer-events-none rounded-3xl"
                    style={{ opacity: 0.15, mixBlendMode: 'overlay' }}
                  />
                )}

                {/* Header Section */}
                <div className="relative flex flex-col lg:flex-row gap-6 items-start">
                  {/* Avatar Section */}
                  <div className="flex items-start gap-4 w-full lg:w-auto">
                    <div className="relative w-28 h-28 lg:w-32 lg:h-32 shrink-0 overflow-visible">
                      <AvatarDecoration decorationId={user.avatarDecoration} size="2xl" />
                      <div
                        className="absolute inset-0 rounded-full overflow-hidden bg-slate-200 dark:bg-slate-700 shadow-lg"
                        style={user.avatarDecoration ? { transform: 'scale(1.16)' } : undefined}
                      >
                        {user.profilePic ? (
                          <img
                            src={toAbsoluteUrl(user.profilePic)}
                            alt={user.username}
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-blue-500 to-purple-600">
                            <span className="text-3xl font-bold text-white">
                              {(user.username?.[0] || 'U').toUpperCase()}
                            </span>
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Friend Action Button - Mobile */}
                    <div className="flex ml-8 sm:ml-6 flex-col gap-2 lg:hidden mt-3">
                      {friendActionLoading ? (
                        <Button variant="outline" size="sm" disabled className={`h-8 ${colors.bg} ${colors.border}`}>
                          <Loader2 className="h-4 w-4 animate-spin" />
                        </Button>
                      ) : friendshipStatus?.status === 'friends' ? (
                        <>
                          <div className={`h-8 px-3 flex items-center gap-2 rounded-lg ${colors.bg} ${colors.border} ${colors.primary}`}>
                            <UserCheck className="h-4 w-4 text-green-500" />
                            <span className="text-xs">{t('users.friends')}</span>
                          </div>
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => onStartChat(user)}
                            className={`h-8 ${colors.bg} ${colors.border} ${colors.primary} ${colors.bgHover}`}
                          >
                            <MessageCircle className="h-4 w-4 me-1" />
                            {t('chat.message')}
                          </Button>
                        </>
                      ) : friendshipStatus?.status === 'request_sent' ? (
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => onCancelRequest(friendshipStatus.requestId)}
                          className={`h-8 ${colors.bg} ${colors.border} ${colors.primary}`}
                        >
                          <Clock className="h-4 w-4 me-1" />
                          {t('users.pending')}
                        </Button>
                      ) : (
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => onAddFriend(user._id)}
                          className={`h-8 ${colors.bg} ${colors.border} ${colors.primary}`}
                        >
                          <UserPlus className="h-4 w-4 me-1" />
                          {t('users.addFriend')}
                        </Button>
                      )}
                    </div>
                  </div>

                  {/* Profile Info */}
                  <div className="flex-1 text-center lg:text-start relative">
                    <div className="mb-4">
                      <h1 className={`text-3xl font-bold ${colors.primary}`}>
                        {user.displayName || user.username}
                      </h1>
                      <p className={`${colors.secondary} flex items-center justify-center lg:justify-start rtl:lg:justify-end gap-1.5 mt-1`} dir="ltr">
                        <span className={colors.muted}>@</span>
                        {user.username}
                      </p>
                    </div>

                    {/* User Note */}
                    {user.note?.text && (
                      <div className={`mb-4 ${colors.bg} rounded-xl px-4 py-2 border ${colors.borderLight} inline-block`}>
                        <p className={`text-sm ${colors.secondary} italic`}>"{user.note.text}"</p>
                      </div>
                    )}

                    {/* Stats Grid */}
                    <div className="flex justify-center lg:justify-start gap-4 mb-6">
                      <div className={`${colors.bg} backdrop-blur-sm border ${colors.border} rounded-2xl px-4 py-3 text-center min-w-24 hover:scale-105 hover:-translate-y-0.5 transition-transform`}>
                        <div className={`text-xl font-bold ${colors.primary}`}>{user.friendsCount ?? user.friends?.length ?? 0}</div>
                        <div className={`text-xs ${colors.muted}`}>{t('profile.friendsCount')}</div>
                      </div>

                      <div className={`${colors.bg} backdrop-blur-sm border ${colors.border} rounded-2xl px-4 py-3 text-center min-w-24 hover:scale-105 hover:-translate-y-0.5 transition-transform`}>
                        <div className="flex items-center justify-center">
                          <img 
                            src={`/badges/level-${user.role === 'admin' ? 9 : Math.min((user.friendsCount ?? user.friends?.length ?? 0) + 1, 9)}.svg`} 
                            alt={`Level ${user.role === 'admin' ? 9 : Math.min((user.friendsCount ?? user.friends?.length ?? 0) + 1, 9)}`}
                            className="w-8 h-8"
                          />
                        </div>
                        <div className={`text-xs ${colors.muted}`}>{t('userProfile.currentTier')}</div>
                      </div>
                    </div>
                  </div>

                  {/* Friend Action Button - Desktop */}
                  <div className="hidden lg:flex flex-col gap-2 shrink-0 mt-8 relative">
                    {friendActionLoading ? (
                      <Button variant="outline" size="sm" disabled className={`h-9 px-4 rounded-xl ${colors.bg} ${colors.border}`}>
                        <Loader2 className="h-4 w-4 animate-spin me-2" />
                        {t('common.loading')}
                      </Button>
                    ) : friendshipStatus?.status === 'friends' ? (
                      <>
                        <div className={`h-9 px-4 flex items-center gap-2 rounded-xl ${colors.bg} ${colors.border} ${colors.primary}`}>
                          <UserCheck className="h-4 w-4 text-green-500" />
                          <span className="text-sm font-medium">{t('users.friends')}</span>
                        </div>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => onStartChat(user)}
                          className={`h-9 px-4 rounded-xl ${colors.bg} ${colors.bgHover} ${colors.border} ${colors.primary}`}
                        >
                          <MessageCircle className="h-4 w-4 me-2" />
                          {t('chat.message')}
                        </Button>
                      </>
                    ) : friendshipStatus?.status === 'request_sent' ? (
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => onCancelRequest(friendshipStatus.requestId)}
                        className={`h-9 px-4 rounded-xl ${colors.bg} ${colors.bgHover} ${colors.border} ${colors.primary}`}
                      >
                        <Clock className="h-4 w-4 me-2" />
                        {t('users.cancelRequest')}
                      </Button>
                    ) : friendshipStatus?.status === 'request_received' ? (
                      <div className={`h-9 px-4 flex items-center gap-2 rounded-xl bg-primary/20 border-primary/30 text-primary`}>
                        <span className="text-sm font-medium">{t('friends.wantsToBeFriend')}</span>
                      </div>
                    ) : (
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => onAddFriend(user._id)}
                        className={`h-9 px-4 rounded-xl ${colors.bg} ${colors.bgHover} ${colors.border} ${colors.primary}`}
                      >
                        <UserPlus className="h-4 w-4 me-2" />
                        {t('users.addFriend')}
                      </Button>
                    )}
                  </div>
                </div>

                {/* Bio Section */}
                {user.bio && (
                  <div className="mt-8 relative">
                    <div className="flex items-center gap-3 mb-4">
                      <div className={`h-px flex-1 bg-gradient-to-r from-transparent ${colors.divider} to-transparent`}></div>
                      <span className={`text-sm font-semibold ${colors.secondary} uppercase tracking-wide`}>
                        {t('userProfile.about')}
                      </span>
                      <div className={`h-px flex-1 bg-gradient-to-r from-transparent ${colors.divider} to-transparent`}></div>
                    </div>
                    <p className={`${colors.secondary} leading-relaxed ${colors.bg} rounded-xl p-4 border ${colors.borderLight}`}>
                      {user.bio}
                    </p>
                  </div>
                )}

                {/* Info Grid */}
                {(user.location || user.profileSong?.id) && (
                  <div className="mt-8 grid grid-cols-1 md:grid-cols-2 gap-4">
                    {/* Profile Song */}
                    {user.profileSong?.id && (
                      <div 
                        className={`${colors.bg} backdrop-blur-sm rounded-2xl p-4 border ${colors.borderLight} hover:scale-[1.02] hover:-translate-y-0.5 transition-transform cursor-pointer`}
                        onClick={() => setShowSongPreview(true)}
                      >
                        <div className="flex items-center gap-3">
                          <img
                            src={user.profileSong.cover}
                            alt={user.profileSong.title}
                            className="w-12 h-12 rounded-xl object-cover flex-shrink-0"
                          />
                          <div className="flex-1 min-w-0">
                            <div className={`font-medium ${colors.primary} truncate`}>{user.profileSong.title}</div>
                            <div className={`text-xs ${colors.muted} truncate`}>{user.profileSong.artist}</div>
                          </div>
                          <div
                            onClick={handlePlaySong}
                            className={`play_contain_xs ${isPlayingSong ? 'trigger' : ''} ${colors.icon} cursor-pointer`}
                            title={isPlayingSong ? 'Pause' : 'Play'}
                          >
                            <div className="play_btn_xs">
                              <span></span>
                              <span></span>
                              <span></span>
                            </div>
                          </div>
                        </div>
                        <audio ref={audioRef} className="hidden" />
                      </div>
                    )}

                    {/* Location */}
                    {user.location && (
                      <div className={`${colors.bg} backdrop-blur-sm rounded-2xl p-4 border ${colors.borderLight} hover:scale-[1.02] hover:-translate-y-0.5 transition-transform`}>
                        <div className="flex items-center gap-3">
                          <div className={`w-12 h-12 rounded-xl ${colors.bg} flex items-center justify-center flex-shrink-0`}>
                            <MapPin className={`h-6 w-6 ${colors.icon}`} />
                          </div>
                          <div>
                            <div className={`text-xs ${colors.muted} mb-1`}>{t('profile.location')}</div>
                            <div className={`font-medium ${colors.primary}`}>{user.location}</div>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                )}


              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Song Preview Modal */}
      <Suspense fallback={null}>
        <SongPreviewModal
          open={showSongPreview}
          onOpenChange={setShowSongPreview}
          song={user.profileSong}
          onOpen={handleSongPreviewOpen}
        />
      </Suspense>
    </div>
  );
};

export default UserProfileView;
