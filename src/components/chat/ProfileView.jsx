import React, { Suspense, useRef, useState, useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { motion, AnimatePresence } from 'motion/react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import AvatarDecoration from './AvatarDecoration';
import GradientPicker from '@/components/ui/GradientPicker';
import api, { toAbsoluteUrl } from '@/services/api';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import {
  Menu,
  Trash2,
  Palette,
  Pencil,
  X,
  Check,
  MapPin,
  Edit2,
  Camera,
  Mail,
  Sparkles,
  Music
} from 'lucide-react';

// Lazy load heavy components
const ProfilePictureUpload = React.lazy(() => import('./ProfilePictureUpload'));
const SongPreviewModal = React.lazy(() => import('./SongPreviewModal'));

/**
 * Calculate relative luminance of a hex color
 * Returns value between 0 (black) and 1 (white)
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

/**
 * Determine if text should be light or dark based on background
 * @param {string} startColor - Start color of gradient
 * @param {string} endColor - End color of gradient
 * @returns {boolean} - true if text should be light (white), false if dark
 */
const shouldUseLightText = (startColor, endColor) => {
  const lum1 = getLuminance(startColor);
  const lum2 = getLuminance(endColor);
  const avgLuminance = (lum1 + lum2) / 2;
  // Use light text if average luminance is below 0.5
  return avgLuminance < 0.5;
};

/**
 * Get text color classes based on background brightness
 */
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
      inputBg: isLight ? 'bg-white/10' : 'bg-gray-900/10',
      inputBorder: isLight ? 'border-white/20' : 'border-gray-900/20',
      inputFocusBorder: isLight ? 'focus:border-white/50' : 'focus:border-gray-900/50',
      placeholder: isLight ? 'placeholder:text-white/50' : 'placeholder:text-gray-500',
      icon: isLight ? 'text-white' : 'text-gray-900',
    };
  }, [startColor, endColor]);
};

const ProfileView = ({
  user,
  isProfileEditing,
  setIsProfileEditing,
  profileLoading,
  profileData,
  profileEditData,
  setProfileEditData,
  handleProfileSave,
  handleProfileCancel,
  friendsCount,
  avatarDecoration,
  showProfilePicUpload,
  setShowProfilePicUpload,
  setShowDecorationPicker,
  setShowSongPicker,
  profileSong,
  setIsMobileSidebarOpen,
}) => {
  const { t } = useTranslation();
  const bannerFileInputRef = useRef(null);
  const [showBannerEditDialog, setShowBannerEditDialog] = useState(false);
  const [bannerUploading, setBannerUploading] = useState(false);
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
    if (!profileSong?.id || !audioRef.current) return;
    
    if (isPlayingSong) {
      audioRef.current.pause();
      setIsPlayingSong(false);
    } else {
      const freshPreviewUrl = await fetchFreshPreviewUrl(profileSong.id);
      if (!freshPreviewUrl) return;
      
      audioRef.current.src = freshPreviewUrl;
      audioRef.current.play().catch(() => setIsPlayingSong(false));
      setIsPlayingSong(true);
    }
  };

  React.useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    const handleEnded = () => setIsPlayingSong(false);
    audio.addEventListener('ended', handleEnded);
    return () => audio.removeEventListener('ended', handleEnded);
  }, []);

  const handleSongBoxClick = () => {
    if (isProfileEditing) {
      setShowSongPicker(true);
    } else if (profileSong?.id) {
      setShowSongPreview(true);
    }
  };

  const handleSongPreviewOpen = () => {
    // Stop profile song when modal opens
    if (audioRef.current && isPlayingSong) {
      audioRef.current.pause();
      setIsPlayingSong(false);
    }
  };

  const formatProfileDate = (date) => {
    if (!date) return '';
    return new Date(date).toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
  };

  // Get current card colors for text color calculation
  const cardStartColor = isProfileEditing ? profileEditData.cardColor : profileData.cardColor;
  const cardEndColor = isProfileEditing ? (profileEditData.cardColorEnd || '#06b6d4') : (profileData.cardColorEnd || '#06b6d4');
  const colors = useTextColors(cardStartColor, cardEndColor);

  // Calculate card background with opacity
  const cardBackground = useMemo(() => {
    const startColor = isProfileEditing ? profileEditData.cardColor : profileData.cardColor;
    const endColor = isProfileEditing ? (profileEditData.cardColorEnd || '#06b6d4') : (profileData.cardColorEnd || '#06b6d4');
    const opacity = isProfileEditing ? (profileEditData.cardOpacity ?? 80) : (profileData.cardOpacity ?? 80);
    const alpha = Math.round((opacity / 100) * 255).toString(16).padStart(2, '0');
    return `linear-gradient(to bottom right, ${startColor}${alpha}, ${endColor}${alpha})`;
  }, [isProfileEditing, profileEditData, profileData]);

  const handleBannerUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      alert('File size must be less than 5MB');
      return;
    }
    setBannerUploading(true);
    try {
      const formData = new FormData();
      formData.append('banner', file);
      const res = await api.post('/upload/banner', formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      if (res.data?.bannerImage) {
        setProfileEditData(prev => ({ ...prev, bannerImage: res.data.bannerImage }));
      }
    } catch (err) {
      console.error('Banner upload failed:', err);
      alert('Failed to upload banner image');
    } finally {
      setBannerUploading(false);
      if (bannerFileInputRef.current) {
        bannerFileInputRef.current.value = '';
      }
    }
  };

  const currentBannerImage = isProfileEditing ? profileEditData.bannerImage : profileData.bannerImage;
  const currentBannerColor = isProfileEditing ? profileEditData.bannerColor : profileData.bannerColor;
  const currentBannerColorEnd = isProfileEditing ? (profileEditData.bannerColorEnd || '#06b6d4') : (profileData.bannerColorEnd || '#06b6d4');
  const currentBannerOpacity = isProfileEditing ? (profileEditData.bannerOpacity ?? 100) : (profileData.bannerOpacity ?? 100);

  return (
    <div className="flex-1 overflow-y-auto bg-gradient-to-br from-background via-background to-primary/5">
      {/* Profile Header */}
      <motion.header
        initial={{ y: -20, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        className="sticky top-0 z-40 px-4 py-4 bg-background/80 backdrop-blur-xl border-b border-border/50"
      >
        <div className="max-w-4xl mx-auto flex items-center gap-4">
          <button
            onClick={() => setIsMobileSidebarOpen(true)}
            className="lg:hidden p-2 rounded-md hover:bg-accent"
          >
            <Menu className="h-5 w-5" />
          </button>

          <div className="flex-1">
            <h1 className="font-bold text-lg bg-gradient-to-r from-primary to-primary/60 bg-clip-text text-transparent">
              {user?.displayName || user?.username}
            </h1>
            <p className="text-xs text-muted-foreground">{t('profile.yourProfile')}</p>
          </div>

          <AnimatePresence mode="wait">
            {isProfileEditing ? (
              <motion.div
                key="editing"
                initial={{ scale: 0.8, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 0.8, opacity: 0 }}
                className="flex gap-2"
              >
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={handleProfileCancel}
                  disabled={profileLoading}
                  className="rounded-full hover:bg-destructive/10 hover:text-destructive"
                >
                  <X className="h-4 w-4 me-1" /> {t('common.cancel')}
                </Button>
                <Button
                  size="sm"
                  onClick={handleProfileSave}
                  disabled={profileLoading}
                  className="rounded-full bg-gradient-to-r from-primary to-primary/80 hover:from-primary/90 hover:to-primary/70 shadow-lg shadow-primary/25"
                >
                  {profileLoading ? (
                    <div className="animate-spin h-4 w-4 border-2 border-current border-t-transparent rounded-full me-1" />
                  ) : (
                    <Check className="h-4 w-4 me-1" />
                  )}
                  {t('common.save')}
                </Button>
              </motion.div>
            ) : (
              <motion.div
                key="view"
                initial={{ scale: 0.8, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 0.8, opacity: 0 }}
              >
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setIsProfileEditing(true)}
                  className="rounded-full border-primary/20 hover:bg-primary/10 hover:text-primary hover:border-primary/40 transition-all"
                >
                  <Edit2 className="h-4 w-4 me-1" /> {t('profile.editProfile')}
                </Button>
              </motion.div>
            )}
          </AnimatePresence>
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
                backgroundColor: currentBannerImage ? 'transparent' : undefined,
                background: currentBannerImage
                  ? undefined
                  : `linear-gradient(to right, ${currentBannerColor}, ${currentBannerColorEnd})`,
                opacity: currentBannerOpacity / 100
              }}
            >
              {/* Banner Image - preserves original aspect ratio and covers the area */}
              {currentBannerImage && (
                <img
                  src={toAbsoluteUrl(currentBannerImage)}
                  alt="Profile banner"
                  className="absolute inset-0 w-full h-full object-cover"
                  style={{ objectFit: 'cover' }}
                />
              )}
              {!currentBannerImage && (
                <div className="absolute inset-0 opacity-10">
                  <div className="absolute top-1/4 -left-10 w-32 h-32 bg-white rounded-full blur-xl"></div>
                  <div className="absolute bottom-1/4 -right-10 w-40 h-40 bg-white rounded-full blur-xl"></div>
                </div>
              )}

              {isProfileEditing && (
                <div
                  className="absolute inset-0 bg-black/50 flex items-center justify-center cursor-pointer transition-all hover:bg-black/60"
                  onClick={() => setShowBannerEditDialog(true)}
                >
                  <Button
                    variant="outline"
                    className="bg-white/20 backdrop-blur-lg border-white/30 text-white hover:bg-white/30 hover:text-white"
                  >
                    <Pencil className="h-4 w-4 me-2" />
                    {t('profile.editBanner')}
                  </Button>
                </div>
              )}

              {!isProfileEditing && (
                <div className="absolute top-6 right-6">
                  <motion.div
                    whileHover={{ scale: 1.05 }}
                    className="bg-white/20 backdrop-blur-lg px-4 py-2 rounded-full flex items-center gap-2 text-white text-sm font-semibold shadow-lg border border-white/20"
                  >
                    <div className="w-2 h-2 bg-green-400 rounded-full animate-pulse"></div>
                    {t('admin.activeNow')}
                  </motion.div>
                </div>
              )}
            </div>

            {/* Banner Edit Dialog */}
            <AlertDialog open={showBannerEditDialog} onOpenChange={setShowBannerEditDialog}>
              <AlertDialogContent className="max-w-md">
                <AlertDialogHeader>
                  <AlertDialogTitle>{t('profile.editBanner')}</AlertDialogTitle>
                  <AlertDialogDescription>
                    {t('profile.bannerDescription')}
                  </AlertDialogDescription>
                </AlertDialogHeader>

                <div className="space-y-4 py-4">
                  <div className="grid grid-cols-2 gap-4">
                    {/* Image Upload Square */}
                    <div
                      className={`aspect-square rounded-xl border-2 ${profileEditData.bannerImage ? 'border-primary' : 'border-dashed border-border'} hover:border-primary/50 flex flex-col items-center justify-center cursor-pointer transition-all hover:bg-accent/50 relative overflow-hidden`}
                      onClick={() => !bannerUploading && bannerFileInputRef.current?.click()}
                    >
                      {bannerUploading ? (
                        <div className="flex flex-col items-center justify-center">
                          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mb-2" />
                          <span className="text-xs text-muted-foreground">Uploading...</span>
                        </div>
                      ) : profileEditData.bannerImage ? (
                        <>
                          <img
                            src={toAbsoluteUrl(profileEditData.bannerImage)}
                            alt="Banner preview"
                            className="absolute inset-0 w-full h-full object-cover"
                          />
                          <div className="absolute inset-0 bg-black/40 flex items-center justify-center opacity-0 hover:opacity-100 transition-opacity">
                            <Camera className="h-6 w-6 text-white" />
                          </div>
                          <div className="absolute top-2 end-2">
                            <Check className="h-5 w-5 text-white drop-shadow-lg" />
                          </div>
                        </>
                      ) : (
                        <>
                          <Camera className="h-8 w-8 text-muted-foreground mb-2" />
                          <span className="text-xs text-muted-foreground text-center px-2">{t('profile.uploadImage')}</span>
                        </>
                      )}
                      <input
                        ref={bannerFileInputRef}
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={handleBannerUpload}
                      />
                    </div>

                    {/* Color Picker Square */}
                    <div
                      className={`aspect-square rounded-xl border-2 ${!profileEditData.bannerImage ? 'border-primary' : 'border-border'} flex flex-col items-center justify-center cursor-pointer transition-all hover:border-primary/50 relative overflow-hidden`}
                      style={{
                        background: `linear-gradient(to bottom right, ${profileEditData.bannerColor}, ${profileEditData.bannerColorEnd || '#06b6d4'})`
                      }}
                      onClick={() => setProfileEditData(prev => ({ ...prev, bannerImage: '' }))}
                    >
                      <div className="absolute inset-0 bg-black/20 flex flex-col items-center justify-center">
                        <Palette className="h-8 w-8 text-white mb-2" />
                        <span className="text-xs text-white text-center px-2">{t('profile.useGradient')}</span>
                      </div>
                      {!profileEditData.bannerImage && (
                        <div className="absolute top-2 end-2">
                          <Check className="h-5 w-5 text-white drop-shadow-lg" />
                        </div>
                      )}
                    </div>
                  </div>

                  {!profileEditData.bannerImage && (
                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <label className="text-xs text-muted-foreground">{t('profile.startColor')}</label>
                        <div className="flex gap-2">
                          <div
                            className="w-8 h-8 rounded-md border border-border shrink-0"
                            style={{ backgroundColor: profileEditData.bannerColor }}
                          />
                          <input
                            type="color"
                            value={profileEditData.bannerColor}
                            onChange={(e) => setProfileEditData(prev => ({ ...prev, bannerColor: e.target.value }))}
                            className="h-8 w-full p-1 cursor-pointer rounded border border-border"
                          />
                        </div>
                      </div>
                      <div className="space-y-2">
                        <label className="text-xs text-muted-foreground">{t('profile.endColor')}</label>
                        <div className="flex gap-2">
                          <div
                            className="w-8 h-8 rounded-md border border-border shrink-0"
                            style={{ backgroundColor: profileEditData.bannerColorEnd || '#06b6d4' }}
                          />
                          <input
                            type="color"
                            value={profileEditData.bannerColorEnd || '#06b6d4'}
                            onChange={(e) => setProfileEditData(prev => ({ ...prev, bannerColorEnd: e.target.value }))}
                            className="h-8 w-full p-1 cursor-pointer rounded border border-border"
                          />
                        </div>
                      </div>
                    </div>
                  )}

                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <label className="text-sm text-muted-foreground">{t('profile.bannerOpacity')}</label>
                      <span className="text-sm text-muted-foreground">{profileEditData.bannerOpacity ?? 100}%</span>
                    </div>
                    <input
                      type="range"
                      min="30"
                      max="100"
                      value={profileEditData.bannerOpacity ?? 100}
                      onChange={(e) => setProfileEditData(prev => ({ ...prev, bannerOpacity: parseInt(e.target.value, 10) }))}
                      className="w-full h-2 bg-muted rounded-lg appearance-none cursor-pointer accent-primary"
                    />
                  </div>

                  {profileEditData.bannerImage && (
                    <Button
                      variant="outline"
                      size="sm"
                      className="w-full"
                      onClick={() => setProfileEditData(prev => ({ ...prev, bannerImage: '' }))}
                    >
                      <Trash2 className="h-4 w-4 me-2" />
                      {t('profile.removeImage')}
                    </Button>
                  )}
                </div>

                <AlertDialogFooter>
                  <AlertDialogCancel>{t('common.cancel')}</AlertDialogCancel>
                  <AlertDialogAction onClick={() => setShowBannerEditDialog(false)}>
                    {t('common.done')}
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>

            {/* Profile Card - overlapping banner (less overlap on mobile to show more banner) */}
            <div className="relative -mt-12 sm:-mt-16 md:-mt-20 px-2 sm:px-4">
              <div
                className={`backdrop-blur-xl border ${colors.border} dark:border-white/10 rounded-3xl p-6 shadow-2xl transition-all duration-300 relative overflow-hidden`}
                style={{
                  background: cardBackground,
                  boxShadow: '0 8px 32px 0 rgba(31, 38, 135, 0.37)'
                }}
              >
                {/* Animated GIF Overlay - Admin only */}
                {user?.role === 'admin' && (
                  <img
                    src="/World of Our Fantasy.gif"
                    alt=""
                    className="absolute inset-0 w-full h-full object-cover pointer-events-none rounded-3xl"
                    style={{ opacity: 0.15, mixBlendMode: 'overlay' }}
                  />
                )}
                {/* Header Section */}
                <div className="flex flex-col lg:flex-row gap-6 items-start">
                  {/* Avatar Section with Buttons (Mobile: side by side) */}
                  <div className="flex items-start gap-4 w-full lg:w-auto">
                    <div className="relative w-28 h-28 lg:w-32 lg:h-32 shrink-0 overflow-visible">
                      <AvatarDecoration decorationId={avatarDecoration} size="2xl" />
                      <div
                        className="absolute inset-0 rounded-full overflow-hidden bg-slate-200 dark:bg-slate-700 shadow-lg"
                        style={avatarDecoration ? { transform: 'scale(1.16)' } : undefined}
                      >
                        {user?.profilePic ? (
                          <img
                            src={toAbsoluteUrl(user.profilePic)}
                            alt={user.username}
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-blue-500 to-purple-600">
                            <span className="text-3xl font-bold text-white">
                              {(user?.username?.[0] || 'U').toUpperCase()}
                            </span>
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Avatar Action Buttons - Next to avatar on mobile */}
                    <div className="flex ml-2 flex-col gap-2 lg:hidden mt-3">
                      {isProfileEditing && (
                        <GradientPicker
                          startColor={profileEditData.cardColor}
                          endColor={profileEditData.cardColorEnd}
                          opacity={profileEditData.cardOpacity ?? 80}
                          onChange={(start, end, opacity) => setProfileEditData({
                            ...profileEditData,
                            cardColor: start,
                            cardColorEnd: end,
                            cardOpacity: opacity
                          })}
                          className={`h-8 text-[11px] ${colors.bg} ${colors.inputBorder} ${colors.primary} ${colors.bgHover}`}
                        />
                      )}
                      <Button
                        variant="outline"
                        size="sm"
                        className={`h-8 w-30 px-4 rounded-lg text-[11px] font-medium ${colors.bg} ${colors.inputBorder} ${colors.primary} ${colors.bgHover}`}
                        onClick={() => setShowDecorationPicker(true)}
                      >
                        <Sparkles className="h-3.5 w-3.5 me-1.5" />
                        {t('profile.decoration')}
                      </Button>
                      <Suspense fallback={null}>
                        <ProfilePictureUpload
                          open={showProfilePicUpload}
                          onOpenChange={setShowProfilePicUpload}
                          customTrigger={
                            <Button
                              variant="outline"
                              size="sm"
                              className={`h-8 w-30 px-4 rounded-lg text-[11px] font-medium ${colors.bg} ${colors.inputBorder} ${colors.primary} ${colors.bgHover}`}
                            >
                              <Camera className="h-3.5 w-3.5 me-1.5" />
                              {t('profile.avatar')}
                            </Button>
                          }
                        />
                      </Suspense>
                    </div>
                  </div>

                  {/* Profile Info */}
                  <div className="flex-1 text-center lg:text-start">
                    {isProfileEditing ? (
                      <div className="mb-4">
                        <Input
                          placeholder={t('profile.displayName')}
                          value={profileEditData.displayName}
                          onChange={(e) => setProfileEditData({ ...profileEditData, displayName: e.target.value })}
                          maxLength={50}
                          className={`text-2xl font-bold text-center lg:text-start ${colors.inputBorder} ${colors.inputFocusBorder} rounded-xl ${colors.inputBg} ${colors.primary} ${colors.placeholder}`}
                        />
                      </div>
                    ) : (
                      <div className="mb-4">
                        <h1 className={`text-3xl font-bold ${colors.primary}`}>
                          {profileData.displayName || user?.username}
                        </h1>
                        <p className={`${colors.secondary} flex items-center justify-center lg:justify-start rtl:lg:justify-end gap-1.5 mt-1`} dir="ltr">
                          <span className={colors.muted}>@</span>
                          {user?.username}
                        </p>
                      </div>
                    )}

                    {/* Stats Grid */}
                    <div className="flex justify-center lg:justify-start gap-4 mb-6">
                      <div className={`${colors.bg} backdrop-blur-sm border ${colors.border} rounded-2xl px-4 py-3 text-center min-w-24 hover:scale-105 hover:-translate-y-0.5 transition-transform`}>
                        <div className={`text-xl font-bold ${colors.primary}`}>{friendsCount}</div>
                        <div className={`text-xs ${colors.muted}`}>{t('profile.friendsCount')}</div>
                      </div>

                      <div className={`${colors.bg} backdrop-blur-sm border ${colors.border} rounded-2xl px-4 py-3 text-center min-w-24 hover:scale-105 hover:-translate-y-0.5 transition-transform`}>
                        <div className="flex items-center justify-center">
                          <img 
                            src={`/badges/level-${user?.role === 'admin' ? 9 : Math.min(friendsCount + 1, 9)}.svg`} 
                            alt={`Level ${user?.role === 'admin' ? 9 : Math.min(friendsCount + 1, 9)}`}
                            className="w-8 h-8"
                          />
                        </div>
                        <div className={`text-xs ${colors.muted}`}>{t('userProfile.currentTier')}</div>
                      </div>
                    </div>
                  </div>

                  {/* Avatar Action Buttons - Far Right (Desktop only) */}
                  <div className="hidden lg:flex flex-col gap-2 shrink-0 mt-8">
                    {isProfileEditing && (
                      <div className="mb-2">
                        <GradientPicker
                          startColor={profileEditData.cardColor}
                          endColor={profileEditData.cardColorEnd}
                          opacity={profileEditData.cardOpacity ?? 80}
                          onChange={(start, end, opacity) => setProfileEditData({
                            ...profileEditData,
                            cardColor: start,
                            cardColorEnd: end,
                            cardOpacity: opacity
                          })}
                          className={`${colors.bg} ${colors.inputBorder} ${colors.primary} ${colors.bgHover}`}
                        />
                      </div>
                    )}
                    <Button
                      variant="outline"
                      size="sm"
                      className={`h-9 px-3 rounded-xl text-xs font-medium ${colors.bg} ${colors.bgHover} ${colors.inputBorder} ${colors.primary}`}
                      onClick={() => setShowDecorationPicker(true)}
                    >
                      <Sparkles className="h-4 w-4 me-2" />
                      {t('profile.changeDecoration')}
                    </Button>
                    <Suspense fallback={null}>
                      <ProfilePictureUpload
                        open={showProfilePicUpload}
                        onOpenChange={setShowProfilePicUpload}
                        customTrigger={
                          <Button
                            variant="outline"
                            size="sm"
                            className={`h-9 px-3 w-45 rounded-xl text-xs font-medium ${colors.bg} ${colors.bgHover} ${colors.inputBorder} ${colors.primary}`}
                          >
                            <Camera className="h-4 w-4 me-2" />
                            {t('profile.changeAvatar')}
                          </Button>
                        }
                      />
                    </Suspense>
                  </div>
                </div>

                {/* Bio Section */}
                <div className="mt-8">
                  <div className="flex items-center gap-3 mb-4">
                    <div className={`h-px flex-1 bg-gradient-to-r from-transparent ${colors.divider} to-transparent`}></div>
                    <span className={`text-sm font-semibold ${colors.secondary} uppercase tracking-wide`}>
                      {t('profile.aboutMe')}
                    </span>
                    <div className={`h-px flex-1 bg-gradient-to-r from-transparent ${colors.divider} to-transparent`}></div>
                  </div>

                  {isProfileEditing ? (
                    <div>
                      <textarea
                        placeholder={t('profile.bioPlaceholder')}
                        value={profileEditData.bio}
                        onChange={(e) => setProfileEditData({ ...profileEditData, bio: e.target.value })}
                        maxLength={200}
                        rows={3}
                        className={`w-full px-4 py-3 rounded-xl border ${colors.inputBorder} ${colors.inputBg} ${colors.primary} ${colors.placeholder} resize-none focus:outline-none focus:ring-2 focus:ring-white/20 ${colors.inputFocusBorder} transition-all`}
                      />
                      <p className={`text-xs ${colors.muted} mt-2 text-end`}>
                        {profileEditData.bio.length}/200
                      </p>
                    </div>
                  ) : (
                    profileData.bio ? (
                      <p className={`${colors.secondary} leading-relaxed ${colors.bg} rounded-xl p-4 border ${colors.borderLight}`}>
                        {profileData.bio}
                      </p>
                    ) : (
                      <p className={`${colors.faded} text-center py-6 italic`}>
                        {t('profile.noBioYet')}
                      </p>
                    )
                  )}
                </div>

                {/* Info Grid */}
                <div className="mt-8 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {/* Location */}
                  {(isProfileEditing || profileData.location) && (
                    <div className={`${colors.bg} backdrop-blur-sm rounded-2xl p-4 border ${colors.borderLight} hover:scale-[1.02] hover:-translate-y-0.5 transition-transform`}>
                      <div className="flex items-center gap-3">
                        <div className={`w-12 h-12 rounded-xl ${colors.bg} flex items-center justify-center flex-shrink-0`}>
                          <MapPin className={`h-6 w-6 ${colors.icon}`} />
                        </div>
                        {isProfileEditing ? (
                          <Input
                            placeholder={t('profile.yourLocation')}
                            value={profileEditData.location}
                            onChange={(e) => setProfileEditData({ ...profileEditData, location: e.target.value })}
                            className={`${colors.inputBorder} ${colors.inputFocusBorder} rounded-lg ${colors.inputBg} ${colors.primary} ${colors.placeholder}`}
                          />
                        ) : (
                          <div>
                            <div className={`text-xs ${colors.muted} mb-1`}>{t('profile.location')}</div>
                            <div className={`font-medium ${colors.primary}`}>{profileData.location}</div>
                          </div>
                        )}
                      </div>
                    </div>
                  )}

                  {/* Profile Song */}
                  {(isProfileEditing || profileSong?.id) && (
                    <div 
                      className={`${colors.bg} backdrop-blur-sm rounded-2xl p-4 border ${colors.borderLight} hover:scale-[1.02] hover:-translate-y-0.5 transition-transform cursor-pointer`}
                      onClick={handleSongBoxClick}
                    >
                      <div className="flex items-center gap-3">
                        {profileSong?.id ? (
                          <>
                            <img
                              src={profileSong.cover}
                              alt={profileSong.title}
                              className="w-12 h-12 rounded-xl object-cover flex-shrink-0"
                            />
                            <div className="flex-1 min-w-0">
                              <div className={`font-medium ${colors.primary} truncate`}>{profileSong.title}</div>
                              <div className={`text-xs ${colors.muted} truncate`}>{profileSong.artist}</div>
                            </div>
                            {isProfileEditing ? (
                              <span className={`text-xs px-2 py-1 rounded-full ${colors.bg} ${colors.muted} border ${colors.borderLight}`}>
                                Change
                              </span>
                            ) : (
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
                            )}
                          </>
                        ) : (
                          <>
                            <div className={`w-12 h-12 rounded-xl ${colors.bg} flex items-center justify-center flex-shrink-0`}>
                              <Music className={`h-6 w-6 ${colors.icon}`} />
                            </div>
                            <div className="flex-1 min-w-0">
                              <div className={`font-medium ${colors.primary}`}>Select a Song</div>
                            </div>
                          </>
                        )}
                      </div>
                      <audio ref={audioRef} className="hidden" />
                    </div>
                  )}

                  {/* Song Preview Modal */}
                  <Suspense fallback={null}>
                    <SongPreviewModal
                      open={showSongPreview}
                      onOpenChange={setShowSongPreview}
                      song={profileSong}
                      onOpen={handleSongPreviewOpen}
                    />
                  </Suspense>

                  {/* Email */}
                  <div className={`${colors.bg} backdrop-blur-sm rounded-2xl p-4 border ${colors.borderLight} hover:scale-[1.02] hover:-translate-y-0.5 transition-transform`}>
                    <div className="flex items-center gap-3">
                      <div className={`w-12 h-12 rounded-xl ${colors.bg} flex items-center justify-center flex-shrink-0`}>
                        <Mail className={`h-6 w-6 ${colors.icon}`} />
                      </div>
                      <div>
                        <div className={`text-xs ${colors.muted} mb-1`}>{t('auth.email')}</div>
                        <div className={`font-medium ${colors.primary}`}>{user?.email}</div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ProfileView;
