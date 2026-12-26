import { useEffect, useRef, useState } from 'react';
import api, { updateUserProfile, updateUserNote, getFriends, preloadDecoration } from '@/services/api';

const INITIAL_PROFILE_DATA = {
  bio: '',
  displayName: '',
  location: '',
  bannerColor: '#3b82f6',
  bannerColorEnd: '#06b6d4',
  bannerImage: '',
  bannerOpacity: 100,
  cardColor: '#3b82f6',
  cardColorEnd: '#06b6d4',
  cardOpacity: 80,
};

/**
 * Own profile state: profile form data, friends count, decorations, song,
 * and the effects that hydrate them from the server.
 */
export const useProfileState = ({ user, updateProfile, activeTab }) => {
  const [isProfileEditing, setIsProfileEditing] = useState(false);
  const [profileLoading, setProfileLoading] = useState(false);
  const [friendsCount, setFriendsCount] = useState(0);
  const [profileSong, setProfileSong] = useState(null);
  const [unlockedDecorations, setUnlockedDecorations] = useState([]);
  const unlockedDecorationsRef = useRef([]);
  const [avatarDecoration, setAvatarDecoration] = useState(null);
  const [profileData, setProfileData] = useState(INITIAL_PROFILE_DATA);
  const [profileEditData, setProfileEditData] = useState({ ...INITIAL_PROFILE_DATA });
  const [noteText, setNoteText] = useState('');
  const [noteSaving, setNoteSaving] = useState(false);

  useEffect(() => {
    const loadUserNote = async () => {
      try {
        if (!user?._id) return;
        const res = await api.get(`/users/${user._id}`);
        const note = res.data?.note;
        if (note && typeof note.text === 'string') {
          const expiresAt = note.expiresAt ? new Date(note.expiresAt) : null;
          if (!expiresAt || expiresAt > new Date()) {
            setNoteText(note.text);
          } else {
            setNoteText('');
          }
          updateProfile({ note });
        }
      } catch { /* ignore */ }
    };
    loadUserNote();
  }, [user?._id]);

  // Load friends count for profile
  useEffect(() => {
    if (activeTab === 'profile') {
      getFriends().then(friends => {
        setFriendsCount(friends?.length || 0);
      }).catch(() => { });
    }
  }, [activeTab]);

  // Fetch latest user data on mount to get unlockedDecorations
  useEffect(() => {
    const fetchLatestUserData = async () => {
      try {
        const response = await api.get('/users/me');
        const userData = response.data;
        if (userData) {
          // Update unlocked decorations from server
          if (userData.unlockedDecorations) {
            setUnlockedDecorations(userData.unlockedDecorations);
          }
          // Update friends count from server
          if (userData.friendsCount !== undefined) {
            setFriendsCount(userData.friendsCount);
          }
          // Update avatar decoration from server
          if (userData.avatarDecoration !== undefined) {
            setAvatarDecoration(userData.avatarDecoration);
            preloadDecoration(userData.avatarDecoration);
          }
          // Update profile song from server
          if (userData.profileSong !== undefined) {
            setProfileSong(userData.profileSong);
          }
          // Update profile data from server
          const profileUpdate = {
            bio: userData.bio || '',
            displayName: userData.displayName || '',
            location: userData.location || '',
            bannerColor: userData.bannerColor || '#3b82f6',
            bannerColorEnd: userData.bannerColorEnd || '#06b6d4',
            bannerImage: userData.bannerImage || '',
            bannerOpacity: userData.bannerOpacity ?? 100,
            cardColor: userData.cardColor || '#3b82f6',
            cardColorEnd: userData.cardColorEnd || '#06b6d4',
            cardOpacity: userData.cardOpacity ?? 80
          };
          setProfileData(profileUpdate);
          setProfileEditData(profileUpdate);

          // Update auth context with all latest data
          updateProfile({
            ...profileUpdate,
            unlockedDecorations: userData.unlockedDecorations || [],
            friendsCount: userData.friendsCount || 0,
            avatarDecoration: userData.avatarDecoration,
            profilePic: userData.profilePic,
            profileSong: userData.profileSong || null
          });
        }
      } catch (error) {
        console.error('Error fetching latest user data:', error);
      }
    };

    if (user) {
      fetchLatestUserData();
    }
  }, []); // Only on mount

  // Load profile data when user changes
  useEffect(() => {
    if (user) {
      const data = {
        bio: user.bio || '',
        displayName: user.displayName || '',
        location: user.location || '',
        website: user.website || '',
        bannerColor: user.bannerColor || '#3b82f6',
        bannerColorEnd: user.bannerColorEnd || '#06b6d4',
        bannerImage: user.bannerImage || '',
        bannerOpacity: user.bannerOpacity ?? 100,
        cardColor: user.cardColor || '#3b82f6',
        cardColorEnd: user.cardColorEnd || '#06b6d4',
        cardOpacity: user.cardOpacity ?? 80
      };
      setProfileData(data);
      setProfileEditData(data);
      // Load avatar decoration from user data
      if (user.avatarDecoration) {
        setAvatarDecoration(user.avatarDecoration);
        preloadDecoration(user.avatarDecoration);
      }
      // Load unlocked decorations from user data
      if (user.unlockedDecorations) {
        setUnlockedDecorations(user.unlockedDecorations);
      }
      // Load friends count from user data
      if (user.friendsCount !== undefined) {
        setFriendsCount(user.friendsCount);
      }
      // Load profile song from user data
      if (user.profileSong) {
        setProfileSong(user.profileSong);
      }
    }
  }, [user]);

  // Keep ref in sync with state for socket handlers
  useEffect(() => {
    unlockedDecorationsRef.current = unlockedDecorations;
  }, [unlockedDecorations]);

  // Profile handlers
  const handleProfileSave = async () => {
    setProfileLoading(true);
    try {
      const updated = await updateUserProfile(profileEditData);
      setProfileData({ ...profileData, ...updated });
      updateProfile(updated);
      setIsProfileEditing(false);
    } catch (error) {
      console.error('Error updating profile:', error);
    } finally {
      setProfileLoading(false);
    }
  };

  const handleProfileCancel = () => {
    setProfileEditData({ ...profileData });
    setIsProfileEditing(false);
  };

  const handleSaveNote = async (text) => {
    setNoteSaving(true);
    try {
      const cleaned = (text || '').trim().slice(0, 60);
      const res = await updateUserNote(cleaned);
      setNoteText(cleaned);
      const nextNote = res?.note || (cleaned ? { text: cleaned, createdAt: new Date().toISOString() } : null);
      updateProfile({ note: nextNote });
      return true;
    } catch (error) {
      console.error('Error updating note:', error);
      return false;
    } finally {
      setNoteSaving(false);
    }
  };

  return {
    isProfileEditing,
    setIsProfileEditing,
    profileLoading,
    friendsCount,
    setFriendsCount,
    profileSong,
    setProfileSong,
    unlockedDecorations,
    avatarDecoration,
    setAvatarDecoration,
    profileData,
    profileEditData,
    setProfileEditData,
    noteText,
    setNoteText,
    noteSaving,
    handleSaveNote,
    handleProfileSave,
    handleProfileCancel,
  };
};
