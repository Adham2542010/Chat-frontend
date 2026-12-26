import React, { useState, useRef, useEffect, Suspense } from 'react';
import { useTranslation } from 'react-i18next';
import { motion } from 'motion/react';
import { Button } from '@/components/ui/button';
import { useToast } from '@/components/ui/toast';
import AvatarDecoration from './AvatarDecoration';
import { toAbsoluteUrl } from '@/services/api';
import {
  ArrowLeft,
  MapPin,
  MessageCircle,
  UserPlus,
  UserCheck,
  Clock,
  Loader2,
  Link2,
  Check,
  Users,
} from 'lucide-react';

const SongPreviewModal = React.lazy(() => import('./SongPreviewModal'));

const TIER_NAMES = {
  1: 'Newcomer',
  2: 'Friendly',
  3: 'Social',
  4: 'Popular',
  5: 'Influencer',
  6: 'Star',
  7: 'Legend',
  8: 'Champion',
  9: 'Ultimate',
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
  const { t, i18n } = useTranslation();
  const { toast } = useToast();
  const isRTL = i18n.language === 'ar';
  const [showSongPreview, setShowSongPreview] = useState(false);
  const [isPlayingSong, setIsPlayingSong] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const audioRef = useRef(null);

  const fetchFreshPreviewUrl = (trackId) =>
    new Promise((resolve) => {
      const callbackName = `deezerTrack_${Date.now()}`;
      const timeout = setTimeout(() => {
        delete window[callbackName];
        resolve(null);
      }, 5000);
      window[callbackName] = (data) => {
        clearTimeout(timeout);
        delete window[callbackName];
        document.getElementById(callbackName)?.remove();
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

  const handlePlaySong = async (e) => {
    e.stopPropagation();
    if (!user?.profileSong?.id || !audioRef.current) return;
    if (isPlayingSong) {
      audioRef.current.pause();
      setIsPlayingSong(false);
    } else {
      const url = await fetchFreshPreviewUrl(user.profileSong.id);
      if (!url) return;
      audioRef.current.src = url;
      audioRef.current.play().catch(() => setIsPlayingSong(false));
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

  if (!user) return null;

  const bannerImage = user.bannerImage || '';
  const bannerColor = user.bannerColor || '#4f46e5';
  const bannerColorEnd = user.bannerColorEnd || '#06b6d4';
  const bannerOpacity = user.bannerOpacity ?? 100;
  const cardColor = user.cardColor || '#4f46e5';
  const cardColorEnd = user.cardColorEnd || '#06b6d4';
  const friendsCount = user.friendsCount ?? user.friends?.length ?? 0;
  const tierLevel = user.role === 'admin' ? 9 : Math.min(friendsCount + 1, 9);
  const tierProgress = tierLevel >= 9 ? 100 : Math.min((friendsCount / tierLevel) * 100, 100);

  const formatLastSeen = (lastSeen) => {
    if (!lastSeen) return t('chat.offline');
    const diffInMinutes = Math.floor((new Date() - new Date(lastSeen)) / 60000);
    if (diffInMinutes < 1) return t('chat.justNow');
    if (diffInMinutes < 60) return t('time.minutesAgo', { count: diffInMinutes });
    if (diffInMinutes < 1440) return t('time.hoursAgo', { count: Math.floor(diffInMinutes / 60) });
    return new Date(lastSeen).toLocaleDateString();
  };

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(`${window.location.origin}/chat/profile/${user._id}`);
      setCopiedLink(true);
      toast('Profile link copied', { variant: 'success' });
      setTimeout(() => setCopiedLink(false), 1600);
    } catch {
      toast('Could not copy link', { variant: 'error' });
    }
  };

  return (
    <div className="flex-1 overflow-y-auto bg-background">
      {/* Header */}
      <header className="sticky top-0 z-30 border-b border-border/75 bg-card/88 backdrop-blur-md px-4 sm:px-6 py-3">
        <div className="max-w-3xl mx-auto flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <Button
              type="button"
              variant="ghost"
              size="icon"
              onClick={onBack}
              className="h-9 w-9 rounded-xl shrink-0"
              aria-label="Back"
            >
              <ArrowLeft className={`h-5 w-5 ${isRTL ? 'rotate-180' : ''}`} />
            </Button>
            <div className="min-w-0">
              <h1 className="text-base font-bold text-foreground truncate">
                {user.displayName || user.username}
              </h1>
              <p className="text-xs text-muted-foreground flex items-center gap-1.5">
                <span className={`h-2 w-2 rounded-full ${user.isOnline ? 'bg-emerald-500' : 'bg-muted-foreground/40'}`} />
                {user.isOnline ? t('chat.online') : formatLastSeen(user.lastSeen)}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <Button
              type="button"
              variant="outline"
              size="icon"
              onClick={handleCopyLink}
              className="h-9 w-9 rounded-xl"
              title="Copy profile link"
            >
              {copiedLink ? <Check className="h-4 w-4 text-emerald-600" /> : <Link2 className="h-4 w-4" />}
            </Button>
            {friendshipStatus?.status === 'friends' && (
              <Button
                size="sm"
                onClick={() => onStartChat(user)}
                className="rounded-xl h-9 text-xs px-3.5"
                style={{
                  background: 'linear-gradient(135deg, var(--bubble-own) 0%, var(--bubble-own-end) 100%)',
                }}
              >
                <MessageCircle className="h-3.5 w-3.5" />
                {t('chat.message')}
              </Button>
            )}
          </div>
        </div>
      </header>

      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-6 space-y-5 pb-12">
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
          className="rounded-3xl border border-border/80 bg-card shadow-card overflow-hidden relative"
        >
          {/* Subtle personalized accent wash */}
          <div
            className="pointer-events-none absolute inset-x-0 top-0 h-full opacity-[0.1]"
            style={{
              background: `linear-gradient(155deg, ${cardColor} 0%, ${cardColorEnd} 55%, transparent 100%)`,
            }}
          />

          {/* Banner */}
          <div className="relative h-40 sm:h-48 w-full overflow-hidden">
            <div
              className="absolute inset-0"
              style={{
                background: bannerImage
                  ? undefined
                  : `linear-gradient(135deg, ${bannerColor} 0%, ${bannerColorEnd} 100%)`,
                opacity: bannerOpacity / 100,
              }}
            >
              {bannerImage && (
                <img
                  src={toAbsoluteUrl(bannerImage)}
                  alt="Profile banner"
                  className="w-full h-full object-cover"
                />
              )}
            </div>
            <div className="absolute top-4 end-4 inline-flex items-center gap-1.5 rounded-full bg-black/35 backdrop-blur-md px-3 py-1 text-[11px] font-medium text-white">
              <span className={`h-2 w-2 rounded-full ${user.isOnline ? 'bg-emerald-400 animate-pulse' : 'bg-white/60'}`} />
              {user.isOnline ? t('chat.online') : t('chat.offline')}
            </div>
          </div>

          <div className="relative px-5 sm:px-7 pb-6">
            {/* Avatar + relationship CTA */}
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 -mt-12 sm:-mt-14 mb-5">
              <div className="relative w-24 h-24 sm:w-28 sm:h-28 shrink-0 flex items-center justify-center overflow-visible">
                {user.avatarDecoration && <AvatarDecoration decorationId={user.avatarDecoration} size="xl" />}
                <div className="relative w-24 h-24 sm:w-28 sm:h-28 rounded-full border-4 border-card bg-surface-subtle overflow-hidden shadow-md flex items-center justify-center avatar-soft">
                  {user.profilePic ? (
                    <img
                      src={toAbsoluteUrl(user.profilePic)}
                      alt={user.username}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <span className="text-3xl font-bold">
                      {(user.username?.[0] || 'U').toUpperCase()}
                    </span>
                  )}
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {friendActionLoading ? (
                  <Button variant="outline" size="sm" disabled className="rounded-xl h-9">
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    {t('common.loading')}
                  </Button>
                ) : friendshipStatus?.status === 'friends' ? (
                  <>
                    <span className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-500/12 text-emerald-700 dark:text-emerald-400 px-3 h-9 text-xs font-semibold">
                      <UserCheck className="h-3.5 w-3.5" />
                      {t('users.friends')}
                    </span>
                    <Button
                      size="sm"
                      onClick={() => onStartChat(user)}
                      className="rounded-xl h-9 text-xs px-4"
                      style={{
                        background: 'linear-gradient(135deg, var(--bubble-own) 0%, var(--bubble-own-end) 100%)',
                      }}
                    >
                      <MessageCircle className="h-3.5 w-3.5" />
                      {t('chat.message')}
                    </Button>
                  </>
                ) : friendshipStatus?.status === 'request_sent' ? (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => onCancelRequest(friendshipStatus.requestId)}
                    className="rounded-xl h-9 text-xs hover:border-destructive/40 hover:text-destructive"
                  >
                    <Clock className="h-3.5 w-3.5" />
                    {t('users.cancelRequest')}
                  </Button>
                ) : friendshipStatus?.status === 'request_received' ? (
                  <span className="inline-flex items-center rounded-xl bg-primary-soft text-primary-soft-foreground px-3 h-9 text-xs font-semibold">
                    {t('friends.wantsToBeFriend')}
                  </span>
                ) : (
                  <Button
                    size="sm"
                    onClick={() => onAddFriend(user._id)}
                    className="rounded-xl h-9 text-xs px-4"
                    style={{
                      background: 'linear-gradient(135deg, var(--bubble-own) 0%, var(--bubble-own-end) 100%)',
                    }}
                  >
                    <UserPlus className="h-3.5 w-3.5" />
                    {t('users.addFriend')}
                  </Button>
                )}
              </div>
            </div>

            <div className="mb-4">
              <div className="flex flex-wrap items-center gap-2.5">
                <h2 className="text-2xl font-bold tracking-tight text-foreground">
                  {user.displayName || user.username}
                </h2>
                <span className="inline-flex items-center rounded-full bg-primary-soft text-primary-soft-foreground px-2.5 py-0.5 text-[11px] font-semibold">
                  Tier {tierLevel} · {TIER_NAMES[tierLevel]}
                </span>
              </div>
              <p className="text-sm text-muted-foreground mt-0.5" dir="ltr">@{user.username}</p>
            </div>

            {user.note?.text && (
              <div className="mb-5 inline-flex items-center gap-2 rounded-2xl bg-primary-soft/75 text-primary-soft-foreground px-3.5 py-2 text-sm italic">
                “{user.note.text}”
              </div>
            )}

            {user.bio && (
              <div className="mb-5 space-y-1.5">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  {t('userProfile.about')}
                </h3>
                <p className="text-sm leading-relaxed text-foreground/90">{user.bio}</p>
              </div>
            )}

            {user.location && (
              <div className="inline-flex items-center gap-2.5 rounded-2xl border border-border/70 bg-surface-subtle/40 px-3.5 py-2.5">
                <MapPin className="h-4 w-4 text-primary shrink-0" />
                <div>
                  <p className="text-[10.5px] text-muted-foreground">{t('profile.location')}</p>
                  <p className="text-sm font-semibold text-foreground">{user.location}</p>
                </div>
              </div>
            )}
          </div>
        </motion.div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="rounded-3xl border border-border/80 bg-card p-5 shadow-soft flex flex-col justify-between gap-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  {t('userProfile.currentTier')}
                </p>
                <p className="text-lg font-bold text-foreground mt-0.5">
                  Level {tierLevel} · {TIER_NAMES[tierLevel]}
                </p>
              </div>
              <img src={`/badges/level-${tierLevel}.svg`} alt={`Level ${tierLevel}`} className="w-12 h-12" />
            </div>
            <div className="space-y-1.5">
              <div className="flex justify-between text-xs text-muted-foreground">
                <span className="inline-flex items-center gap-1.5 font-medium">
                  <Users className="h-3.5 w-3.5" />
                  {friendsCount} {t('profile.friendsCount').toLowerCase()}
                </span>
                <span className="font-semibold text-primary">
                  {tierLevel >= 9 ? 'Max level' : `${Math.round(tierProgress)}%`}
                </span>
              </div>
              <div className="h-2 rounded-full bg-surface-subtle overflow-hidden">
                <div
                  className="h-full rounded-full"
                  style={{
                    width: `${tierProgress}%`,
                    background: 'linear-gradient(90deg, var(--bubble-own) 0%, var(--bubble-own-end) 100%)',
                  }}
                />
              </div>
            </div>
          </div>

          {user.profileSong?.id && (
            <div
              onClick={() => setShowSongPreview(true)}
              className="cursor-pointer rounded-3xl border border-border/80 bg-card hover:border-primary/35 p-5 shadow-soft transition-colors flex flex-col justify-between gap-4"
            >
              <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Profile song
              </p>
              <div className="flex items-center gap-3.5">
                <img
                  src={user.profileSong.cover}
                  alt={user.profileSong.title}
                  className="w-12 h-12 rounded-2xl object-cover shadow-xs shrink-0"
                />
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-bold text-foreground truncate">{user.profileSong.title}</p>
                  <p className="text-xs text-muted-foreground truncate">{user.profileSong.artist}</p>
                </div>
                {isPlayingSong && (
                  <div className="flex items-end gap-[2px] h-4 me-1">
                    {[0, 0.2, 0.4].map((d, i) => (
                      <span
                        key={i}
                        className="w-[3px] h-full rounded-full bg-primary eq-bar"
                        style={{ animationDelay: `${d}s` }}
                      />
                    ))}
                  </div>
                )}
                <button
                  type="button"
                  onClick={handlePlaySong}
                  className="cursor-pointer h-9 w-9 rounded-full bg-primary-soft text-primary-soft-foreground hover:bg-primary hover:text-primary-foreground flex items-center justify-center transition-colors shrink-0"
                  title={isPlayingSong ? 'Pause' : 'Play'}
                >
                  <div className={`play_contain_xs ${isPlayingSong ? 'trigger' : ''}`}>
                    <div className="play_btn_xs">
                      <span />
                      <span />
                      <span />
                    </div>
                  </div>
                </button>
              </div>
              <audio ref={audioRef} className="hidden" />
            </div>
          )}
        </div>
      </div>

      <Suspense fallback={null}>
        <SongPreviewModal
          open={showSongPreview}
          onOpenChange={setShowSongPreview}
          song={user.profileSong}
          onOpen={() => {
            if (audioRef.current && isPlayingSong) {
              audioRef.current.pause();
              setIsPlayingSong(false);
            }
          }}
        />
      </Suspense>
    </div>
  );
};

export default UserProfileView;
