import React, { useState, useEffect, Suspense, lazy, useRef, useCallback, useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { motion, AnimatePresence } from 'motion/react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { useAuth } from '@/hooks/useAuth';
import { useSocket } from '@/context/SocketContext';
import { useNavigate, useLocation, useParams } from 'react-router-dom';
// Lazy load list components for smooth switching
const ConversationsList = lazy(() => import('@/components/chat/ConversationsList'));
import UsersList from '@/components/chat/UsersList';
import FriendsList from '@/components/chat/FriendsList';
import TierUpCelebration from '@/components/chat/TierUpCelebration';
import TierDownModal from '@/components/chat/TierDownModal';
import { updateUserProfile, getFriends, updateAvatarDecoration, getDecorationUrl, unlockDecorationsForTier, lockDecorationsForTier, updateProfileSong } from '@/services/api';
import AvatarDecoration from '@/components/chat/AvatarDecoration';
import ProfileView from '@/components/chat/ProfileView';
import UserProfileView from '@/components/chat/UserProfileView';
// Lazy load heavy components
const ProfilePictureUpload = lazy(() => import('@/components/chat/ProfilePictureUpload'));
const DecorationPicker = lazy(() => import('@/components/chat/DecorationPicker'));
const SongPicker = lazy(() => import('@/components/chat/SongPicker'));

// Optimized chat components
import ChatMessage from '@/components/chat/ChatMessage';
import { useDebounce, useThrottle, useBatchedUpdates } from '@/hooks/useOptimizedChat';
import api, { toAbsoluteUrl, updateMessage, archiveConversation as archiveConv, unarchiveConversation as unarchiveConv, blockUser as blockUserApi, unblockUser as unblockUserApi, getBlockedUsers as getBlockedUsersApi, getBlockRelationship as getBlockRelationshipApi, getGroups, getConversations, getArchivedDirectMessages, getArchivedGroupChats, removeGroupMember as removeGroupMemberApi, addGroupAdmin as addGroupAdminApi, removeGroupAdmin as removeGroupAdminApi, updateUserNote as updateUserNoteApi, invalidateConversationsCache } from '@/services/api';
import FileUpload from '@/components/chat/FileUpload';
import MessageAttachment from '@/components/chat/MessageAttachment';
import ThemeColorSelector from '../components/ui/ThemeColorSelector';
import { ThemeToggle } from '@/components/ui/theme-toggle';
import SettingsPanel from '@/components/ui/SettingsPanel';
import GradientPicker from '@/components/ui/GradientPicker';
import { formatLastSeen } from '@/lib/formatLastSeen';
import { getTextDirection, isRTL } from '@/lib/detectRTL';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog';
import {
  MessageSquare,
  Users,
  Menu,
  Send,
  ChevronDown,
  Trash2,
  Palette,
  Settings,
  User,
  MessageCircle,
  Archive,
  Hand,
  Circle,
  Pencil,
  Mic,
  Square,
  X,
  Play,
  Pause,
  Info,
  Copy as CopyIcon,
  Check,
  CheckCheck,
  MoreVertical,
  UserMinus,
  Crown,
  Shield,
  Reply,
  Loader2,
  AlertCircle,
  RotateCw,
  UserPlus,
  ArrowLeft,
  MapPin,
  Link as LinkIcon,
  Calendar,
  Edit2,
  Camera,
  Mail,
  Sparkles
} from 'lucide-react';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';

// All available decoration IDs for random selection
const ALL_DECORATION_IDS = [
  'im_a_clown', 'mokoko', 'sakura_gyoiko', 'warp_helmet', 'victory_crown', 'freezer_bunny_lovebug',
  'wingman_boba', 'los_santos', 'hailey', 'bunny', 'torgal_puppy', 'street_fighter_6_battle_field',
  'wolf_morph', 'wallach_spaceport', 'batarang', 'rift_butterfly', 'bush_camper', 'shield_potion',
  'snakes_hug', 'lotus_flower', 'red_lantern', 'fan_flourish', 'lunar_lanterns', 'firecrackers',
  'steampunk_cat_ears', 'mech_flora', 'bowler_hat', 'brass_beats', 'timekeepers_clock', 'flux_alchemy',
  'magic_portal_purple', 'magic_portal_blue', 'fairy_sprites_pink', 'fairy_sprites_blue', 'fairy_sprites',
  'aurora', 'polar_bear_hat', 'string_lights', 'snowglobe', 'fresh_pine', 'lofi_girl_outfit',
  'cat_ear_headset', 'bubble_tea', 'bunny_zzzs', 'sproutling', 'bloomling', 'neon_nibbles',
  'the_anomaly', 'the_mark', 'the_monster_you_created', 'flame_chompers', 'fishbones', 'the_hexcore',
  'kitsune', 'unicorn', 'phoenix', 'dancing_fairies', 'crystal_elk', 'mermaid_serenade',
  'dice_violet', 'dice_azure', 'owlbear_cub', 'baby_displacer_beast', 'spooky_cat_ears', 'candlelight',
  'ryu', 'chun_li', 'ken', 'akuma', 'cammy', 'guile', 'juri', 'm_bison',
  'fox_hat', 'fall_leaves', 'sakura', 'frog_angry', 'fried_egg', 'morning_coffee', 'toast',
  'kabuto', 'oni_mask', 'straw_hat', 'sakura_ink', 'valorant_champions_2024', 'yoru_dimensional_drift',
  'spongebob', 'patrick_star', 'gary_the_snail', 'midnight_sorceress', 'malefic_crown', 'deaths_edge',
  'chillet', 'pal_sphere', 'cattiva', 'lamball', 'joystick', 'pipedream', 'hot_shot',
  'pirate_captain', 'scallywag', 'crossbones', 'stardust', 'black_hole', 'constellations', 'ufo',
  'chromawave', 'cozy_cat', 'rainy_mood', 'honeyblossom', 'butterflies', 'cat_ears', 'ki_energy',
  'fire', 'water', 'air', 'earth', 'lightning', 'balance', 'glitch', 'cybernetic', 'implant',
  'beamchop', 'chuck', 'winkle', 'graveyard_cat', 'ghosts', 'jack_o_lantern', 'pumpkin_spice',
  'donut', 'pancakes', 'disxcore_headset', 'pink_headset', 'green_headset', 'mushroom_1', 'forest'
];

// Seeded random function for consistent decoration selection per user+tier
const seededRandom = (seed) => {
  const x = Math.sin(seed) * 10000;
  return x - Math.floor(x);
};

// Get 3 random decorations for a specific tier based on user ID
const getDecorationsForTier = (userId, tier, alreadyUnlocked = []) => {
  const seed = userId.split('').reduce((acc, char) => acc + char.charCodeAt(0), 0) + tier * 1000;
  const available = ALL_DECORATION_IDS.filter(id => !alreadyUnlocked.includes(id));
  const selected = [];
  
  for (let i = 0; i < 3 && available.length > 0; i++) {
    const index = Math.floor(seededRandom(seed + i) * available.length);
    selected.push(available[index]);
    available.splice(index, 1);
  }
  
  return selected;
};

const Chat = () => {
  const { t, i18n } = useTranslation();
  const isRTL = i18n.language === 'ar';
  const { user, logout, updateProfile } = useAuth();
  const { socket, isConnected, connectionState } = useSocket();
  const navigate = useNavigate();
  const location = useLocation();
  const { conversationId, userId } = useParams();
  
  // Derive initial state from URL
  const getInitialTab = () => {
    const path = location.pathname;
    if (path.includes('/chat/users')) return 'users';
    if (path.includes('/chat/friends')) return 'friends';
    if (path.includes('/chat/profile')) return 'profile';
    if (path.includes('/chat/settings')) return 'settings';
    return 'conversations';
  };
  
  const getInitialArchived = () => {
    return location.pathname.includes('/chat/archived');
  };
  
  const [activeTab, setActiveTab] = useState(getInitialTab);
  const [showArchived, setShowArchived] = useState(getInitialArchived);
  const [selectedUser, setSelectedUser] = useState(null);
  const [selectedGroup, setSelectedGroup] = useState(null);
  const [viewingUserProfile, setViewingUserProfile] = useState(null);
  const [viewingUserFriendStatus, setViewingUserFriendStatus] = useState(null);
  const [viewingUserFriendLoading, setViewingUserFriendLoading] = useState(false);
  const [conversation, setConversation] = useState(null);
  const [conversations, setConversations] = useState([]);
  const [messages, setMessages] = useState([]);
  const [newMessage, setNewMessage] = useState('');
  const [loading, setLoading] = useState(false);
  const [typingUsers, setTypingUsers] = useState([]);
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [messageToDelete, setMessageToDelete] = useState(null);
  const [currentTheme, setCurrentTheme] = useState('blue');
  const [editingMessageId, setEditingMessageId] = useState(null);
  const [editingContent, setEditingContent] = useState('');
  const [focusedMessageId, setFocusedMessageId] = useState(null);
  const [detailsOpen, setDetailsOpen] = useState(false);
  const [activeSettingsTab, setActiveSettingsTab] = useState('account');
  const [accountView, setAccountView] = useState('main');
  const [groupMembers, setGroupMembers] = useState([]);
  const [groupMembersLoading, setGroupMembersLoading] = useState(false);
  const [groupMembersError, setGroupMembersError] = useState('');
  const [groupDetails, setGroupDetails] = useState(null);
  // Reset password state
  const [rpCurrent, setRpCurrent] = useState('');
  const [rpNew, setRpNew] = useState('');
  const [rpConfirm, setRpConfirm] = useState('');
  const [rpErrors, setRpErrors] = useState({ current: '', new: '', confirm: '' });
  const [rpSubmitting, setRpSubmitting] = useState(false);
  const [rpNotice, setRpNotice] = useState({ type: '', message: '' });
  const [isMuted, setIsMuted] = useState(false);
  const [blockedUsers, setBlockedUsers] = useState([]);
  const [blockedRelationship, setBlockedRelationship] = useState({ iBlocked: false, blockedMe: false });


  // Profile state
  const [isProfileEditing, setIsProfileEditing] = useState(false);
  const [profileLoading, setProfileLoading] = useState(false);
  const [friendsCount, setFriendsCount] = useState(0);
  const [showProfilePicUpload, setShowProfilePicUpload] = useState(false);
  const [showDecorationPicker, setShowDecorationPicker] = useState(false);
  const [showSongPicker, setShowSongPicker] = useState(false);
  const [profileSong, setProfileSong] = useState(null);
  const [tierCelebration, setTierCelebration] = useState({ isOpen: false, newTier: 1, friendsCount: 0, wonDecorations: [] });
  const [tierDownModal, setTierDownModal] = useState({ isOpen: false, lostTier: 1, lostDecorations: [] });
  const [unlockedDecorations, setUnlockedDecorations] = useState([]);
  const unlockedDecorationsRef = useRef([]);

  const [avatarDecoration, setAvatarDecoration] = useState(null);
  const [profileData, setProfileData] = useState({
    bio: '',
    displayName: '',
    location: '',
    bannerColor: '#3b82f6',
    bannerColorEnd: '#06b6d4',
    bannerImage: '',
    bannerOpacity: 100,
    cardColor: '#3b82f6',
    cardColorEnd: '#06b6d4',
    cardOpacity: 80
  });
  const [profileEditData, setProfileEditData] = useState({ ...profileData });


  // Enhanced voice recording state
  const [isRecording, setIsRecording] = useState(false);
  const [recordElapsed, setRecordElapsed] = useState('00:00');
  const [recordProgress, setRecordProgress] = useState(0); // Progress percentage
  const recorderRef = React.useRef(null);
  const chunksRef = React.useRef([]);
  const recordStartRef = React.useRef(0);
  const recordTimerRef = React.useRef(null);
  const canceledRef = React.useRef(false);
  const MAX_RECORD_TIME = 300000; // 5 minutes max

  // Enhanced recording preview playback
  const [previewUrl, setPreviewUrl] = useState(null);
  const previewAudioRef = React.useRef(null);
  const previewIntervalRef = React.useRef(null);
  const [previewIsPlaying, setPreviewIsPlaying] = useState(false);
  const [previewCurrentTime, setPreviewCurrentTime] = useState(0);
  const [previewDuration, setPreviewDuration] = useState(0);
  const [previewProgress, setPreviewProgress] = useState(0);
  const previewBlobRef = React.useRef(null);
  const messagesEndRef = React.useRef(null);
  const messagesContainerRef = React.useRef(null);
  const messagesTopRef = React.useRef(null);
  const abortControllerRef = React.useRef(null);
  const [isAtBottom, setIsAtBottom] = useState(true);
  const [hasNewMessageIndicator, setHasNewMessageIndicator] = useState(false);
  const [pendingOwnScroll, setPendingOwnScroll] = useState(false);
  const [loadingOlderMessages, setLoadingOlderMessages] = useState(false);
  const [hasMoreMessages, setHasMoreMessages] = useState(false);
  const [isInitialLoad, setIsInitialLoad] = useState(true);
  const [deleteChatDialogOpen, setDeleteChatDialogOpen] = useState(false);
  const [hasArchived, setHasArchived] = useState(false);
  const [archivedUserIds, setArchivedUserIds] = useState([]);
  const [lastSeenMessageIds, setLastSeenMessageIds] = useState([]);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [sidebarLoading, setSidebarLoading] = useState(false);

  // Active nav states (compute after settingsOpen exists)
  const isChatsActive = activeTab === 'conversations';
  const isUsersActive = activeTab === 'users';
  const isFriendsActive = activeTab === 'friends';
  const isProfileActive = activeTab === 'profile';
  const isSettingsActive = settingsOpen;
  const isAdminActive = !!(location?.pathname && location.pathname.startsWith('/admin'));
  const [copiedMessageId, setCopiedMessageId] = useState(null);
  const [replyingTo, setReplyingTo] = useState(null); // Message being replied to
  const [inputDirection, setInputDirection] = useState('ltr'); // Text direction for input
  const [noteText, setNoteText] = useState('');
  const [noteSaving, setNoteSaving] = useState(false);
  const [noteError, setNoteError] = useState('');
  // Drag to reply state
  const [draggingMessage, setDraggingMessage] = useState(null);
  const [dragOffset, setDragOffset] = useState(0);
  const dragStartRef = React.useRef({ x: 0, y: 0, messageId: null, isOwn: false });
  // Image preview state - disable message dragging when preview is open
  const [isImagePreviewOpen, setIsImagePreviewOpen] = useState(false);
  const [makingAdminIds, setMakingAdminIds] = useState(new Set());
  const [removingMemberIds, setRemovingMemberIds] = useState(new Set());
  const [removingAdminIds, setRemovingAdminIds] = useState(new Set());
  const dragThreshold = 60; // Minimum drag distance to trigger reply
  // Typing timers
  const typingStartTimerRef = React.useRef(null);
  const textareaRef = React.useRef(null);
  const typingIdleTimerRef = React.useRef(null);
  // Track temporary messages for reconciliation
  const temporaryMessagesRef = React.useRef(new Map()); // Map<tempId, {content, timestamp, replyTo}>
  // Track pending messages when offline
  const pendingMessagesRef = React.useRef([]); // Array of {content, replyTo, conversationId}
  // Track sent message IDs to prevent duplicates
  const sentMessageIdsRef = React.useRef(new Set()); // Set of message IDs we've sent

  // Action queue for optimistic operations
  const actionQueueRef = React.useRef([]); // Array of pending actions
  const pendingActionsRef = React.useRef(new Map()); // Map<requestId, action>
  const messageVersionsRef = React.useRef(new Map()); // Map<messageId, version>
  const optimisticStatesRef = React.useRef(new Map()); // Map<messageId, originalState>
  
  // Ref to track current conversation for socket handlers (prevents stale closure issues)
  const conversationRef = React.useRef(null);

  // Generate temporary message ID
  const generateTempId = () => {
    if (typeof crypto !== 'undefined' && crypto.randomUUID) {
      return `temp-${crypto.randomUUID()}`;
    }
    // Fallback for older browsers
    return `temp-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
  };

  // Generate request ID for tracking optimistic operations
  const generateRequestId = () => {
    return `req-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
  };

  const handleCopyMessage = async (text, id) => {
    if (!text) return;
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(text);
      } else {
        const ta = document.createElement('textarea');
        ta.value = text;
        ta.setAttribute('readonly', '');
        ta.style.position = 'fixed';
        ta.style.left = '-9999px';
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        document.body.removeChild(ta);
      }
      setCopiedMessageId(id);
      setTimeout(() => setCopiedMessageId(null), 1500);
    } catch (e) {
      console.error('Copy failed', e);
      // keep silent or show minimal feedback
    }
  };

  // Drag to reply handlers - Simple and reliable for mobile
  const handleDragStart = React.useCallback((e, message, isOwn) => {
    // Don't start drag if image preview is open
    if (isImagePreviewOpen) return;
    
    // Don't start drag if clicking on interactive elements or image stack
    const target = e.target;
    if (target.closest('button, a, [role="button"], textarea, input, [data-audio-progress], .audio-progress-bar, [data-image-stack], .stack-container, .card-rotate, .card')) {
      return;
    }

    // Get coordinates from touch or pointer event
    let clientX, clientY;
    if (e.touches && e.touches.length > 0) {
      clientX = e.touches[0].clientX;
      clientY = e.touches[0].clientY;
    } else {
      clientX = e.clientX;
      clientY = e.clientY;
    }

    if (clientX == null || clientY == null) return;

    dragStartRef.current = {
      x: clientX,
      y: clientY,
      messageId: message._id || message.id,
      isOwn,
      startTime: Date.now(),
      active: true,
    };

    setDraggingMessage(message._id || message.id);
    setDragOffset(0);
  }, [isImagePreviewOpen]);

  // Global drag move and end handlers
  useEffect(() => {
    const handleMove = (e) => {
      if (!dragStartRef.current.active || !dragStartRef.current.messageId) return;

      // Get coordinates
      let clientX, clientY;
      if (e.touches && e.touches.length > 0) {
        clientX = e.touches[0].clientX;
        clientY = e.touches[0].clientY;
      } else {
        clientX = e.clientX;
        clientY = e.clientY;
      }

      if (clientX == null) return;

      const { x: startX, y: startY, isOwn } = dragStartRef.current;
      const deltaX = clientX - startX;
      const deltaY = clientY != null ? Math.abs(clientY - startY) : 0;
      const absDeltaX = Math.abs(deltaX);

      // If scrolling more vertically, cancel drag
      if (deltaY > absDeltaX * 1.5 && deltaY > 15) {
        setDragOffset(0);
        setDraggingMessage(null);
        dragStartRef.current.active = false;
        return;
      }

      // Check valid drag direction (own messages drag left in LTR, right in RTL)
      const validDirection = isRTL
        ? (isOwn ? deltaX > 0 : deltaX < 0)
        : (isOwn ? deltaX < 0 : deltaX > 0);

      if (validDirection && absDeltaX > 3) {
        // Prevent scrolling when dragging horizontally
        e.preventDefault();
        const offset = Math.min(absDeltaX, 100);
        setDragOffset(offset);
      } else if (absDeltaX <= 3) {
        setDragOffset(0);
      }
    };

    const handleEnd = (e) => {
      if (!dragStartRef.current.active || !dragStartRef.current.messageId) return;

      const { messageId, isOwn, x: startX, startTime } = dragStartRef.current;

      // Get end coordinates
      let clientX;
      if (e.changedTouches && e.changedTouches.length > 0) {
        clientX = e.changedTouches[0].clientX;
      } else {
        clientX = e.clientX;
      }

      const duration = Date.now() - startTime;
      let shouldReply = false;

      if (clientX != null) {
        const deltaX = clientX - startX;
        const absDeltaX = Math.abs(deltaX);
        
        const validDirection = isRTL
          ? (isOwn ? deltaX > 0 : deltaX < 0)
          : (isOwn ? deltaX < 0 : deltaX > 0);

        if (validDirection) {
          // Trigger reply if: threshold reached OR fast swipe
          const velocity = absDeltaX / Math.max(duration, 1);
          if (absDeltaX >= dragThreshold || (velocity > 0.4 && absDeltaX > 25)) {
            shouldReply = true;
          }
        }
      }

      if (shouldReply) {
        const msg = messages.find(m => (m._id || m.id) === messageId);
        if (msg) {
          try { navigator.vibrate?.(10); } catch(err) {}
          setReplyingTo(msg);
          setTimeout(() => {
            document.querySelector('textarea')?.focus();
          }, 100);
        }
      }

      // Reset all state
      setDragOffset(0);
      setDraggingMessage(null);
      dragStartRef.current = { x: 0, y: 0, messageId: null, isOwn: false, startTime: 0, active: false };
    };

    // Add listeners to window for better capture
    window.addEventListener('touchmove', handleMove, { passive: false });
    window.addEventListener('touchend', handleEnd);
    window.addEventListener('touchcancel', handleEnd);
    window.addEventListener('mousemove', handleMove);
    window.addEventListener('mouseup', handleEnd);

    return () => {
      window.removeEventListener('touchmove', handleMove);
      window.removeEventListener('touchend', handleEnd);
      window.removeEventListener('touchcancel', handleEnd);
      window.removeEventListener('mousemove', handleMove);
      window.removeEventListener('mouseup', handleEnd);
    };
  }, [messages, isRTL, dragThreshold]);


  // ===== URL SYNC: Restore state from URL on mount/browser navigation =====
  // This effect runs only on initial mount and when browser back/forward is used
  const initialLoadRef = useRef(true);
  
  useEffect(() => {
    // Skip if not initial load (state changes will handle URL via navigate() calls)
    if (!initialLoadRef.current) return;
    initialLoadRef.current = false;
    
    const path = location.pathname;
    
    // Handle settings route
    if (path === '/chat/settings') {
      setSettingsOpen(true);
      return;
    }
    
    // Handle archived route
    if (path === '/chat/archived') {
      setShowArchived(true);
      setActiveTab('conversations');
      return;
    }
    
    // Handle conversation route - will be loaded when conversations are fetched
    if (conversationId && path.includes('/chat/conversation/')) {
      setActiveTab('conversations');
      setShowArchived(false);
      return;
    }
    
    // Handle user profile route
    if (userId && path.includes('/chat/profile/')) {
      const loadUserProfile = async () => {
        try {
          const res = await api.get(`/users/${userId}`);
          if (res?.data) {
            setViewingUserProfile(res.data);
            setViewingUserFriendLoading(true);
            // Also fetch friendship status
            try {
              const { getFriendshipStatus } = await import('@/services/api');
              const statusRes = await getFriendshipStatus(userId);
              setViewingUserFriendStatus(statusRes);
            } catch (_) {}
            setViewingUserFriendLoading(false);
          }
        } catch (error) {
          console.error('Failed to load user profile:', error);
          navigate('/chat/conversations', { replace: true });
        }
      };
      loadUserProfile();
      return;
    }
    
    // Handle tab routes
    if (path === '/chat/users') {
      setActiveTab('users');
    } else if (path === '/chat/friends') {
      setActiveTab('friends');
    } else if (path === '/chat/profile') {
      setActiveTab('profile');
    }
    // Default: conversations tab (already set as initial state)
  }, []); // Only run on mount

  // Load conversation from URL param when conversations are available
  useEffect(() => {
    if (conversationId && conversations.length > 0 && !conversation) {
      const conv = conversations.find(c => c._id === conversationId);
      if (conv) {
        // Don't call handleSelectConversation to avoid navigate loop
        // Just set the state directly
        setConversation(conv);
        const isGroup = conv.isGroup === true || !!conv.groupName;
        if (isGroup) {
          setSelectedGroup({
            _id: conv._id,
            name: conv.groupName,
            photo: conv.groupPhoto,
            participants: conv.participants || []
          });
          setSelectedUser(null);
        } else {
          setSelectedUser(conv.otherUser);
          setSelectedGroup(null);
        }
        // Load messages
        setLoading(true);
        api.get(`/messages/${conv._id}?limit=50`)
          .then(res => {
            setMessages(res.data.messages || []);
            setHasMoreMessages(res.data.hasMore || false);
          })
          .catch(console.error)
          .finally(() => setLoading(false));
        // Join socket room
        if (socket) {
          socket.emit('join_conversation', conv._id);
        }
      }
    }
  }, [conversationId, conversations]);

  // Fetch conversations (sidebar lists) when switching between active/archived or switching to conversations tab
  useEffect(() => {
    if (activeTab === 'conversations') {
      fetchConversations();
    }
  }, [showArchived, activeTab]);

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
      } catch {
      }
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
          }
          // Update profile song from server
          if (userData.profileSong !== undefined) {
            console.log('🎵 Loading profile song from server:', userData.profileSong);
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

  // Keep ref in sync with state for socket handlers
  useEffect(() => {
    unlockedDecorationsRef.current = unlockedDecorations;
  }, [unlockedDecorations]);

  // localStorage for color theme selector
  useEffect(() => {
    const savedTheme = localStorage.getItem('theme-color');
    if (savedTheme) {
      setCurrentTheme(savedTheme);
      applyThemeToDOM(savedTheme);
    }
  }, []);

  // Removed debug console.log for production performance

  // Function to apply theme to DOM
  const applyThemeToDOM = (themeId) => {
    const themes = {
      blue: {
        light: {
          '--primary': 'oklch(0.488 0.243 264.376)',
          '--primary-foreground': 'oklch(0.97 0.014 254.604)',
          '--ring': 'oklch(0.708 0 0)',
          '--chart-1': 'oklch(0.809 0.105 251.813)',
          '--chart-2': 'oklch(0.623 0.214 259.815)',
          '--chart-3': 'oklch(0.546 0.245 262.881)',
          '--chart-4': 'oklch(0.488 0.243 264.376)',
          '--chart-5': 'oklch(0.424 0.199 265.638)',
          '--sidebar-primary': 'oklch(0.546 0.245 262.881)',
          '--sidebar-ring': 'oklch(0.708 0 0)'
        },
        dark: {
          '--primary': 'oklch(0.488 0.243 264.376)',
          '--primary-foreground': 'oklch(0.97 0.014 254.604)',
          '--ring': 'oklch(0.556 0 0)',
          '--chart-1': 'oklch(0.809 0.105 251.813)',
          '--chart-2': 'oklch(0.623 0.214 259.815)',
          '--chart-3': 'oklch(0.546 0.245 262.881)',
          '--chart-4': 'oklch(0.488 0.243 264.376)',
          '--chart-5': 'oklch(0.424 0.199 265.638)',
          '--sidebar-primary': 'oklch(0.623 0.214 259.815)',
          '--sidebar-ring': 'oklch(0.439 0 0)'
        }
      },
      purple: {
        light: {
          '--primary': 'oklch(0.541 0.281 293.009)',
          '--primary-foreground': 'oklch(0.969 0.016 293.756)',
          '--ring': 'oklch(0.702 0.183 293.541)',
          '--chart-1': 'oklch(0.811 0.111 293.571)',
          '--chart-2': 'oklch(0.606 0.25 292.717)',
          '--chart-3': 'oklch(0.541 0.281 293.009)',
          '--chart-4': 'oklch(0.491 0.27 292.581)',
          '--chart-5': 'oklch(0.432 0.232 292.759)',
          '--sidebar-primary': 'oklch(0.541 0.281 293.009)',
          '--sidebar-ring': 'oklch(0.702 0.183 293.541)'
        },
        dark: {
          '--primary': 'oklch(0.606 0.25 292.717)',
          '--primary-foreground': 'oklch(0.969 0.016 293.756)',
          '--ring': 'oklch(0.38 0.189 293.745)',
          '--chart-1': 'oklch(0.811 0.111 293.571)',
          '--chart-2': 'oklch(0.606 0.25 292.717)',
          '--chart-3': 'oklch(0.541 0.281 293.009)',
          '--chart-4': 'oklch(0.491 0.27 292.581)',
          '--chart-5': 'oklch(0.432 0.232 292.759)',
          '--sidebar-primary': 'oklch(0.606 0.25 292.717)',
          '--sidebar-ring': 'oklch(0.38 0.189 293.745)'
        }
      },
      rose: {
        light: {
          '--primary': 'oklch(0.586 0.253 17.585)',
          '--primary-foreground': 'oklch(0.969 0.015 12.422)',
          '--ring': 'oklch(0.712 0.194 13.428)',
          '--chart-1': 'oklch(0.81 0.117 11.638)',
          '--chart-2': 'oklch(0.645 0.246 16.439)',
          '--chart-3': 'oklch(0.586 0.253 17.585)',
          '--chart-4': 'oklch(0.514 0.222 16.935)',
          '--chart-5': 'oklch(0.455 0.188 13.697)',
          '--sidebar-primary': 'oklch(0.586 0.253 17.585)',
          '--sidebar-ring': 'oklch(0.712 0.194 13.428)'
        },
        dark: {
          '--primary': 'oklch(0.645 0.246 16.439)',
          '--primary-foreground': 'oklch(0.969 0.015 12.422)',
          '--ring': 'oklch(0.41 0.159 10.272)',
          '--chart-1': 'oklch(0.81 0.117 11.638)',
          '--chart-2': 'oklch(0.645 0.246 16.439)',
          '--chart-3': 'oklch(0.586 0.253 17.585)',
          '--chart-4': 'oklch(0.514 0.222 16.935)',
          '--chart-5': 'oklch(0.455 0.188 13.697)',
          '--sidebar-primary': 'oklch(0.645 0.246 16.439)',
          '--sidebar-ring': 'oklch(0.41 0.159 10.272)'
        }
      },
      orange: {
        light: {
          '--primary': 'oklch(0.646 0.222 41.116)',
          '--primary-foreground': 'oklch(0.98 0.016 73.684)',
          '--ring': 'oklch(0.75 0.183 55.934)',
          '--chart-1': 'oklch(0.837 0.128 66.29)',
          '--chart-2': 'oklch(0.705 0.213 47.604)',
          '--chart-3': 'oklch(0.646 0.222 41.116)',
          '--chart-4': 'oklch(0.553 0.195 38.402)',
          '--chart-5': 'oklch(0.47 0.157 37.304)',
          '--sidebar-primary': 'oklch(0.646 0.222 41.116)',
          '--sidebar-ring': 'oklch(0.75 0.183 55.934)'
        },
        dark: {
          '--primary': 'oklch(0.705 0.213 47.604)',
          '--primary-foreground': 'oklch(0.98 0.016 73.684)',
          '--ring': 'oklch(0.408 0.123 38.172)',
          '--chart-1': 'oklch(0.837 0.128 66.29)',
          '--chart-2': 'oklch(0.705 0.213 47.604)',
          '--chart-3': 'oklch(0.646 0.222 41.116)',
          '--chart-4': 'oklch(0.553 0.195 38.402)',
          '--chart-5': 'oklch(0.47 0.157 37.304)',
          '--sidebar-primary': 'oklch(0.705 0.213 47.604)',
          '--sidebar-ring': 'oklch(0.408 0.123 38.172)'
        }
      },
      green: {
        light: {
          '--primary': 'oklch(0.648 0.2 131.684)',
          '--primary-foreground': 'oklch(0.986 0.031 120.757)',
          '--ring': 'oklch(0.841 0.238 128.85)',
          '--chart-1': 'oklch(0.871 0.15 154.449)',
          '--chart-2': 'oklch(0.723 0.219 149.579)',
          '--chart-3': 'oklch(0.627 0.194 149.214)',
          '--chart-4': 'oklch(0.527 0.154 150.069)',
          '--chart-5': 'oklch(0.448 0.119 151.328)',
          '--sidebar-primary': 'oklch(0.648 0.2 131.684)',
          '--sidebar-ring': 'oklch(0.841 0.238 128.85)'
        },
        dark: {
          '--primary': 'oklch(0.648 0.2 131.684)',
          '--primary-foreground': 'oklch(0.986 0.031 120.757)',
          '--ring': 'oklch(0.405 0.101 131.063)',
          '--chart-1': 'oklch(0.871 0.15 154.449)',
          '--chart-2': 'oklch(0.723 0.219 149.579)',
          '--chart-3': 'oklch(0.627 0.194 149.214)',
          '--chart-4': 'oklch(0.527 0.154 150.069)',
          '--chart-5': 'oklch(0.448 0.119 151.328)',
          '--sidebar-primary': 'oklch(0.768 0.233 130.85)',
          '--sidebar-ring': 'oklch(0.405 0.101 131.063)'
        }
      },
      pink: {
        light: {
          '--primary': 'oklch(0.592 0.238 2.047)',
          '--primary-foreground': 'oklch(0.98 0.008 2.047)',
          '--ring': 'oklch(0.632 0.228 2.047)',
          '--chart-1': 'oklch(0.792 0.138 2.047)',
          '--chart-2': 'oklch(0.692 0.188 2.047)',
          '--chart-3': 'oklch(0.632 0.228 2.047)',
          '--chart-4': 'oklch(0.592 0.238 2.047)',
          '--chart-5': 'oklch(0.532 0.198 2.047)',
          '--sidebar-primary': 'oklch(0.592 0.238 2.047)',
          '--sidebar-ring': 'oklch(0.632 0.228 2.047)'
        },
        dark: {
          '--primary': 'oklch(0.692 0.188 2.047)',
          '--primary-foreground': 'oklch(0.98 0.008 2.047)',
          '--ring': 'oklch(0.412 0.158 2.047)',
          '--chart-1': 'oklch(0.792 0.138 2.047)',
          '--chart-2': 'oklch(0.692 0.188 2.047)',
          '--chart-3': 'oklch(0.632 0.228 2.047)',
          '--chart-4': 'oklch(0.592 0.238 2.047)',
          '--chart-5': 'oklch(0.532 0.198 2.047)',
          '--sidebar-primary': 'oklch(0.692 0.188 2.047)',
          '--sidebar-ring': 'oklch(0.412 0.158 2.047)'
        }
      }
    };

    const theme = themes[themeId] || themes.blue;
    const root = document.documentElement;
    const isDark = root.classList.contains('dark');
    const themeVars = theme[isDark ? 'dark' : 'light'];

    Object.entries(themeVars).forEach(([key, value]) => {
      root.style.setProperty(key, value);
    });
  };

  // Update the ThemeColorSelector usage to use the applyThemeToDOM function
  const handleThemeChange = (themeId) => {
    setCurrentTheme(themeId);
    applyThemeToDOM(themeId);
    localStorage.setItem('theme-color', themeId);
  };

  // Load blocked users on mount
  useEffect(() => {
    (async () => {
      try {
        const data = await getBlockedUsersApi();
        setBlockedUsers(data.blockedUsers || []);
      } catch (e) {
        // ignore
      }
    })();
  }, []);

  // Track scroll position to determine if at bottom; hide indicator when at bottom
  // Optimized scroll handler with RAF throttling
  useEffect(() => {
    const el = messagesContainerRef.current;
    if (!el) return;

    let rafId = null;
    let lastScrollTop = 0;

    const onScroll = () => {
      // Skip if RAF is already scheduled
      if (rafId) return;

      rafId = requestAnimationFrame(() => {
        const scrollTop = el.scrollTop;

        // Only process if scroll changed significantly (> 5px)
        if (Math.abs(scrollTop - lastScrollTop) > 5) {
          lastScrollTop = scrollTop;
          const threshold = 300;
          const atBottom = el.scrollHeight - scrollTop - el.clientHeight <= threshold;
          setIsAtBottom(atBottom);
          if (isEndInView()) setHasNewMessageIndicator(false);
        }

        rafId = null;
      });
    };

    el.addEventListener('scroll', onScroll, { passive: true });
    onScroll();

    return () => {
      el.removeEventListener('scroll', onScroll);
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, [messagesContainerRef.current]);

  // Scroll to bottom when switching conversation
  useEffect(() => {
    const id = setTimeout(() => {
      // Don't scroll to bottom if we're loading older messages
      if (isLoadingOlderRef.current) return;
      if (messagesEndRef.current) {
        messagesEndRef.current.scrollIntoView({ behavior: 'auto', block: 'end' });
      }
    }, 0);
    return () => clearTimeout(id);
  }, [conversation?._id]);

  // Reset textarea height when conversation changes
  useEffect(() => {
    if (textareaRef.current) {
      const textarea = textareaRef.current;
      const minHeight = window.innerWidth >= 640 ? 48 : 40; // min-h-10 sm:min-h-12
      textarea.style.height = `${minHeight}px`;
      textarea.style.overflowY = 'hidden';
    }
  }, [conversation?._id]);

  // Helper function to get message status
  const getMessageStatus = React.useCallback((message, currentUserId, otherUserId) => {
    if (!message || !currentUserId) return '';
    // Check for explicit status (sending, pending, error) or temporary message
    if (message.status === 'sending' || message.status === 'pending') {
      return message.status;
    }
    if (message.isTemporary && !message.status) {
      return 'sending';
    }
    if (message.status === 'error') {
      return 'error';
    }

    // Determine status from delivery array
    const delivery = Array.isArray(message.delivery) ? message.delivery : [];
    const entry = delivery.find(d => d.user?.toString() === otherUserId?.toString());

    if (entry?.seenAt) return 'seen';
    if (entry?.deliveredAt) return 'delivered';
    if (message.status === 'sent') return 'sent';

    // Default to sent if no delivery info
    return 'sent';
  }, []);

  const handleSaveNote = async () => {
    const text = (noteText || '').trim().slice(0, 60);
    setNoteSaving(true);
    setNoteError('');
    try {
      const data = await updateUserNoteApi(text);
      const note = data?.note || null;
      if (note && typeof note.text === 'string') {
        const expiresAt = note.expiresAt ? new Date(note.expiresAt) : null;
        if (!expiresAt || expiresAt > new Date()) {
          setNoteText(note.text);
        } else {
          setNoteText('');
        }
      } else {
        setNoteText('');
      }
      updateProfile({ note });
    } catch {
      setNoteError('Failed to update note');
    } finally {
      setNoteSaving(false);
    }
  };

  // Keep conversation ref in sync with state (for socket handlers to avoid stale closures)
  useEffect(() => {
    conversationRef.current = conversation;
  }, [conversation]);

  // Socket event listeners
  useEffect(() => {
    if (socket) {
      const handleMessageAcknowledged = ({ messageId, conversationId, message: serverMessage }) => {
        // Use ref to get current conversation (avoids stale closure)
        const currentConv = conversationRef.current;
        const activeConvId = currentConv?._id || currentConv?.id;
        if (!activeConvId || conversationId?.toString() !== activeConvId.toString()) return;

        // Update temporary message status from 'sending' to 'sent'
        setMessages(prev => prev.map(msg => {
          const msgId = msg._id || msg.id;
          // Check if this is a temporary message that should be updated
          if (msg.isTemporary && (msg.status === 'sending' || msg.status === 'error')) {
            // Try to match by content and timestamp
            const tempData = temporaryMessagesRef.current.get(msgId);
            if (tempData && serverMessage) {
              const serverContent = serverMessage.content || '';
              const serverReplyTo = serverMessage.replyTo?._id || serverMessage.replyTo?.id || serverMessage.replyTo;
              if (tempData.content === serverContent &&
                ((!tempData.replyTo && !serverReplyTo) ||
                  (tempData.replyTo?.toString() === serverReplyTo?.toString()))) {
                // Mark temp data as acknowledged to prevent duplicate sends on reconnect
                temporaryMessagesRef.current.set(msgId, { ...tempData, acked: true, serverMessageId: messageId });
                // Update status to 'sent' but keep temporary flag until new_message arrives
                return { ...msg, status: 'sent', error: undefined };
              }
            }
          }
          // Also check if server message ID matches (in case reconciliation already happened)
          if (msgId === messageId && (msg.status === 'sending' || msg.status === 'error')) {
            return { ...msg, status: 'sent', error: undefined };
          }
          return msg;
        }));
      };

      // Batched status updates for better performance
      const pendingStatusUpdates = [];
      let statusUpdateTimer = null;

      const flushStatusUpdates = () => {
        if (pendingStatusUpdates.length === 0) return;

        const updates = [...pendingStatusUpdates];
        pendingStatusUpdates.length = 0;

        setMessages(prev => {
          const messageMap = new Map(prev.map(m => [m._id || m.id, m]));

          updates.forEach(({ messageId, userId, deliveredAt, seenAt, status }) => {
            const msg = messageMap.get(messageId);
            if (!msg) return;

            const existingDelivery = Array.isArray(msg.delivery) ? [...msg.delivery] : [];
            const idx = existingDelivery.findIndex(d => d.user?.toString() === userId?.toString());

            const updatedEntry = {
              ...(idx >= 0 ? existingDelivery[idx] : { user: userId }),
              deliveredAt: deliveredAt || existingDelivery[idx]?.deliveredAt,
              seenAt: seenAt || existingDelivery[idx]?.seenAt,
            };

            if (idx >= 0) {
              existingDelivery[idx] = updatedEntry;
            } else {
              existingDelivery.push(updatedEntry);
            }

            let newStatus = msg.status;
            if (seenAt) newStatus = 'seen';
            else if (deliveredAt) newStatus = 'delivered';
            else if (status) newStatus = status;
            else if (!msg.isTemporary && !newStatus) newStatus = 'sent';

            messageMap.set(messageId, { ...msg, delivery: existingDelivery, status: newStatus });
          });

          return Array.from(messageMap.values());
        });
      };

      const handleMessageStatusUpdate = ({ conversationId, messageId, userId, deliveredAt, seenAt, status }) => {
        // Use ref to get current conversation (avoids stale closure)
        const currentConv = conversationRef.current;
        const activeConvId = currentConv?._id || currentConv?.id;
        if (!activeConvId || conversationId?.toString() !== activeConvId.toString()) return;

        // Queue the update
        pendingStatusUpdates.push({ messageId, userId, deliveredAt, seenAt, status });

        // Debounce flush to batch multiple updates
        if (statusUpdateTimer) clearTimeout(statusUpdateTimer);
        statusUpdateTimer = setTimeout(flushStatusUpdates, 50);
      };

      socket.on('message:acknowledged', handleMessageAcknowledged);
      socket.on('message_acknowledged', (data) => {
        // Fallback event name without colon
        if (data) {
          handleMessageAcknowledged({
            messageId: data.messageId || data.id,
            conversationId: data.conversationId || data.conversation,
            message: data.message || data,
          });
        }
      });
      socket.on('message_sent', (data) => {
        // Some servers emit 'message_sent' to the sender
        if (data) {
          handleMessageAcknowledged({
            messageId: data.messageId || data._id || data.id,
            conversationId: data.conversationId || data.conversation,
            message: data.message || data,
          });
        }
      });
      socket.on('send_message_ack', (data) => {
        // Custom ack channel
        if (data) {
          handleMessageAcknowledged({
            messageId: data.messageId || data._id || data.id,
            conversationId: data.conversationId || data.conversation,
            message: data.message || data,
          });
        }
      });
      socket.on('message_status_update', handleMessageStatusUpdate);

      socket.on('new_message', (message) => {
        const msgConvId = typeof message.conversation === 'string'
          ? message.conversation
          : (message.conversation?._id || message.conversation?.toString?.());
        // Use ref to get current conversation (avoids stale closure)
        const currentConv = conversationRef.current;
        const activeConvId = currentConv?._id || currentConv?.id;
        const currentUserId = user?.id || user?._id;

        if (msgConvId && activeConvId && msgConvId === activeConvId) {
          if (isCurrentUserBlockingSelected()) return;

          // Debug: Log replyTo data
          if (message.replyTo && process.env.NODE_ENV === 'development') {
            console.log('Received message with replyTo:', message.replyTo, 'Full message:', message);
          }

          const senderId = typeof message.sender === 'string' ? message.sender : (message.sender?._id || message.sender?.id);
          const isOwn = currentUserId && senderId && senderId === currentUserId;

          // Message reconciliation: Check if this matches a temporary message
          if (isOwn) {
            setMessages(prev => {
              const messageId = message._id || message.id;
              if (!messageId) return prev;

              // Check if message already exists (permanent ID)
              const exists = prev.some(m => {
                const mId = m._id || m.id;
                return mId && !m.isTemporary && mId.toString() === messageId.toString();
              });
              if (exists) return prev;

              // Try to find matching temporary message
              const messageContent = message.content || '';
              const messageReplyTo = message.replyTo?._id || message.replyTo?.id || message.replyTo;

              let foundTempIndex = -1;
              for (let i = prev.length - 1; i >= 0; i--) {
                const msg = prev[i];
                if (msg.isTemporary) {
                  const tempData = temporaryMessagesRef.current.get(msg._id);
                  if (tempData) {
                    // Match by content and replyTo (within 10 second window)
                    const timeDiff = Math.abs(Date.now() - tempData.timestamp);
                    if (tempData.content === messageContent &&
                      ((!tempData.replyTo && !messageReplyTo) ||
                        (tempData.replyTo?.toString() === messageReplyTo?.toString())) &&
                      timeDiff < 10000) {
                      foundTempIndex = i;
                      break;
                    }
                  }
                }
              }

              if (foundTempIndex >= 0) {
                // Replace temporary message with server message
                const newMessages = [...prev];
                const tempMsg = newMessages[foundTempIndex];
                newMessages[foundTempIndex] = {
                  ...message,
                  animate: tempMsg.animate || true,
                  // Preserve status if it was updated (e.g., to 'sent')
                  status: tempMsg.status === 'sent' ? 'sent' : undefined
                };
                // Clean up temporary message tracking
                temporaryMessagesRef.current.delete(tempMsg._id);
                return newMessages;
              }

              // No matching temporary message, add as new
              return [...prev, { ...message, animate: true }];
            });
          } else {
            // For incoming messages, prevent duplicates
            setMessages(prev => {
              const messageId = message._id || message.id;
              if (!messageId) return prev;

              // Check if message already exists
              const exists = prev.some(m => {
                const mId = m._id || m.id;
                return mId && mId.toString() === messageId.toString();
              });

              if (exists) return prev;
              return [...prev, { ...message, animate: true }];
            });
          }

          const isSystem = message.type === 'system';

          // If this is an incoming message to the active conversation, immediately ack as delivered + seen
          // Skip system messages - they don't need delivery/seen tracking
          if (!isOwn && !isSystem && socket && currentConv?._id && message._id) {
            socket.emit('message_delivered', {
              conversationId: currentConv._id,
              messageId: message._id,
            });

            // Mark as seen in realtime when the conversation is open
            socket.emit('message_seen', {
              conversationId: currentConv._id,
              messageIds: [message._id],
            });
          }

          // Remove animation class after a short delay
          setTimeout(() => {
            setMessages(prev => prev.map(msg =>
              (msg._id === message._id || msg.id === message._id) ? { ...msg, animate: false } : msg
            ));
          }, 300);

          if (isOwn || pendingOwnScroll) {
            // Force scroll to bottom for own outgoing messages when they render
            scrollToBottom('auto');
            setHasNewMessageIndicator(false);
            setPendingOwnScroll(false);
          } else {
            // For incoming messages, show indicator if far from bottom; otherwise auto-scroll
            if (!isAtBottom) setHasNewMessageIndicator(true);
            if (isAtBottom) scrollToBottom('smooth');
          }
        }
        updateConversationsList(msgConvId || message.conversation, message);
      });

      socket.on('conversation_updated', (conversationUpdate) => {
        handleConversationUpdate(conversationUpdate);
      });

      socket.on('user_typing', (data) => {
        // Use ref to get current conversation (avoids stale closure)
        const currentConv = conversationRef.current;
        const activeId = currentConv?._id?.toString?.();
        const incomingId = data?.conversationId?.toString?.();
        const currentUserId = user?.id || user?._id;

        // Update typing status for conversations list regardless of active chat
        if (data.isTyping) {
          setTypingUsers(prev => [...prev.filter(u => u.userId !== data.userId), data]);
        } else {
          setTypingUsers(prev => prev.filter(u => u.userId !== data.userId));
        }

        if (!activeId || !incomingId || incomingId !== activeId) return;
        if (data?.userId && currentUserId && data.userId.toString() === currentUserId.toString()) return; // ignore self

        // The rest of the logic for the active chat is correct
      });

      // EDIT EVENT LISTENERS
      socket.on('edit_message_confirm', (data) => {
        // Confirmation from server for our own edit action
        const { messageId, requestId, message } = data;
        const action = pendingActionsRef.current.get(requestId);

        if (action && action.type === 'edit' && action.messageId === messageId) {
          // Success - update with server response
          setMessages(prev => prev.map(m =>
            m._id === messageId ? {
              ...m,
              ...message,
              isOptimistic: false,
              isSaving: false
            } : m
          ));

          // Update version tracking
          if (message.version) {
            messageVersionsRef.current.set(messageId, message.version);
          }

          // Clean up
          pendingActionsRef.current.delete(requestId);
          optimisticStatesRef.current.delete(messageId);

          // Update conversations list if needed
          setConversations(prev => prev.map(c => {
            if (c._id === conversation?._id && c.lastMessage && c.lastMessage._id === messageId) {
              return {
                ...c,
                lastMessage: { ...c.lastMessage, ...message },
                updatedAt: new Date(message.editedAt || message.updatedAt)
              };
            }
            return c;
          }));
        }
      });

      socket.on('message_edited', (updated) => {
        // Broadcast from server - message edited by someone else
        // Use ref to get current conversation (avoids stale closure)
        const currentConv = conversationRef.current;
        if (updated.conversation === currentConv?._id) {
          const wasOurAction = Array.from(pendingActionsRef.current.values())
            .some(action => action.type === 'edit' && action.messageId === updated._id);

          if (!wasOurAction) {
            // Update message from server
            setMessages(prev => prev.map(m =>
              m._id === updated._id ? { ...m, ...updated, isOptimistic: false } : m
            ));

            // Update version tracking
            if (updated.version) {
              messageVersionsRef.current.set(updated._id, updated.version);
            }

            // Update conversations list if needed
            setConversations(prev => prev.map(c => {
              if (c._id === updated.conversation && c.lastMessage && c.lastMessage._id === updated._id) {
                return {
                  ...c,
                  lastMessage: { ...c.lastMessage, ...updated },
                  updatedAt: new Date(updated.editedAt || updated.updatedAt)
                };
              }
              return c;
            }));
          }
        }
      });

      socket.on('edit_message_error', (errorData) => {
        const { messageId, requestId, error } = errorData;
        const action = pendingActionsRef.current.get(requestId);

        if (action && action.type === 'edit') {
          // Rollback optimistic edit
          const originalState = optimisticStatesRef.current.get(messageId);
          if (originalState) {
            setMessages(prev => prev.map(m =>
              m._id === messageId ? { ...originalState, isOptimistic: false } : m
            ));
          }
          optimisticStatesRef.current.delete(messageId);
          pendingActionsRef.current.delete(requestId);
        }

        if (process.env.NODE_ENV === 'development') {
          console.error('❌ Edit message error:', errorData);
        }
      });

      socket.on('edit_message_conflict', (data) => {
        const { messageId, requestId, currentVersion, currentContent, error } = data;
        const action = pendingActionsRef.current.get(requestId);

        if (action && action.type === 'edit') {
          // Conflict detected - rollback and show current version
          const originalState = optimisticStatesRef.current.get(messageId);
          if (originalState) {
            setMessages(prev => prev.map(m =>
              m._id === messageId ? {
                ...originalState,
                content: currentContent,
                version: currentVersion,
                isOptimistic: false,
                conflictError: error
              } : m
            ));
          }

          // Update version
          messageVersionsRef.current.set(messageId, currentVersion);

          // Clean up
          optimisticStatesRef.current.delete(messageId);
          pendingActionsRef.current.delete(requestId);

          // Exit edit mode
          setEditingMessageId(null);
          setEditingContent('');

          // Show conflict notification (could be enhanced with a toast)
          if (process.env.NODE_ENV === 'development') {
            console.warn('Edit conflict:', error);
          }
        }
      });

      // DELETE EVENT LISTENERS
      socket.on('delete_message_confirm', (data) => {
        // Confirmation from server for our own delete action
        const { messageId, requestId, newLastMessage } = data;
        const action = pendingActionsRef.current.get(requestId);

        if (action && action.type === 'delete' && action.messageId === messageId) {
          // Success - clean up
          pendingActionsRef.current.delete(requestId);
          optimisticStatesRef.current.delete(messageId);

          // Update conversation with new last message if provided
          if (newLastMessage) {
            setConversations(prev => prev.map(conv => {
              if (conv._id === conversation?._id) {
                return {
                  ...conv,
                  lastMessage: newLastMessage,
                  updatedAt: new Date()
                };
              }
              return conv;
            }));
          }
        }
      });

      socket.on('message_deleted', (data) => {
        // Broadcast from server - message deleted by someone else
        // Use ref to get current conversation (avoids stale closure)
        const currentConv = conversationRef.current;
        if (data.conversationId === currentConv?._id) {
          // Only handle if we didn't already optimistically delete it
          const wasOurAction = Array.from(pendingActionsRef.current.values())
            .some(action => action.type === 'delete' && action.messageId === data.messageId);

          if (!wasOurAction) {
            handleMessageDelete(data.messageId, data.newLastMessage);
          }
        }
      });

      socket.on('delete_message_error', (errorData) => {
        const { messageId, requestId, error } = errorData;
        const action = pendingActionsRef.current.get(requestId);

        if (action && action.type === 'delete') {
          // Rollback optimistic delete
          const originalState = optimisticStatesRef.current.get(messageId);
          rollbackMessageDelete(messageId, originalState);
          optimisticStatesRef.current.delete(messageId);
          pendingActionsRef.current.delete(requestId);
        }

        if (process.env.NODE_ENV === 'development') {
          console.error('❌ Delete message error:', errorData);
        }
        setDeleteDialogOpen(true);
        setMessageToDelete({
          id: messageId || null,
          error: error || 'Failed to delete message'
        });
      });

      socket.on('message_error', (err) => {
        if (err?.code === 403 || /can't message/i.test(err?.error || '')) {
          if (process.env.NODE_ENV === 'development') {
            console.warn("You can't message this user");
          }
        }

        // Handle message send errors - update temporary messages to error state
        if (err?.messageId || err?.tempId) {
          const errorId = err.messageId || err.tempId;
          setMessages(prev => prev.map(msg => {
            const msgId = msg._id || msg.id;
            if (msg.isTemporary && msgId === errorId) {
              return {
                ...msg,
                status: 'error',
                error: err.error || 'Failed to send message'
              };
            }
            return msg;
          }));
        } else {
          // If no specific message ID, mark most recent temporary message as error
          setMessages(prev => {
            const newMessages = [...prev];
            for (let i = newMessages.length - 1; i >= 0; i--) {
              if (newMessages[i].isTemporary && newMessages[i].status === 'sending') {
                newMessages[i] = {
                  ...newMessages[i],
                  status: 'error',
                  error: err.error || 'Failed to send message'
                };
                break;
              }
            }
            return newMessages;
          });
        }
      });

      // Group membership/admin realtime updates
      socket.on('group_members_added', ({ group }) => {
        try {
          // Use ref to get current conversation (avoids stale closure)
          const currentConv = conversationRef.current;
          const activeId = currentConv?._id || currentConv?.id;
          if (group?._id && activeId && group._id.toString() === activeId.toString()) {
            setGroupDetails(group);
            setGroupMembers(group.participants || []);
            setSelectedGroup(prev => prev ? { ...prev, participants: group.participants || [] } : prev);
          }
        } catch (_) { }
      });

      socket.on('group_member_removed', ({ group }) => {
        try {
          // Use ref to get current conversation (avoids stale closure)
          const currentConv = conversationRef.current;
          const activeId = currentConv?._id || currentConv?.id;
          if (group?._id && activeId && group._id.toString() === activeId.toString()) {
            setGroupDetails(group);
            setGroupMembers(group.participants || []);
            setSelectedGroup(prev => prev ? { ...prev, participants: group.participants || [] } : prev);
          }
        } catch (_) { }
      });

      socket.on('group_admin_transferred', ({ group }) => {
        try {
          // Use ref to get current conversation (avoids stale closure)
          const currentConv = conversationRef.current;
          const activeId = currentConv?._id || currentConv?.id;
          if (group?._id && activeId && group._id.toString() === activeId.toString()) {
            setGroupDetails(group);
            setGroupMembers(group.participants || []);
            setSelectedGroup(prev => prev ? { ...prev, participants: group.participants || [] } : prev);
          }
        } catch (_) { }
      });

      socket.on('group_admin_added', ({ group }) => {
        try {
          // Use ref to get current conversation (avoids stale closure)
          const currentConv = conversationRef.current;
          const activeId = currentConv?._id || currentConv?.id;
          if (group?._id && activeId && group._id.toString() === activeId.toString()) {
            setGroupDetails(group);
            setGroupMembers(group.participants || []);
            setSelectedGroup(prev => prev ? { ...prev, participants: group.participants || [] } : prev);
          }
        } catch (_) { }
      });

      socket.on('group_admin_removed', ({ group }) => {
        try {
          // Use ref to get current conversation (avoids stale closure)
          const currentConv = conversationRef.current;
          const activeId = currentConv?._id || currentConv?.id;
          if (group?._id && activeId && group._id.toString() === activeId.toString()) {
            setGroupDetails(group);
            setGroupMembers(group.participants || []);
            setSelectedGroup(prev => prev ? { ...prev, participants: group.participants || [] } : prev);
          }
        } catch (_) { }
      });

      // Real-time tier celebration when friend request is accepted
      socket.on('friend_request_accepted', async (request) => {
        if (request?.to) {
          // Update friends count and show tier celebration
          const userId = user?.id || user?._id;
          
          setFriendsCount(prev => {
            const newCount = prev + 1;
            const newTier = Math.min(newCount + 1, 9);
            
            // Show tier celebration for every new friend (up to tier 9)
            if (newCount <= 8 && userId) {
              // Get already unlocked decoration IDs from ref (current value)
              const currentUnlocked = unlockedDecorationsRef.current || [];
              const alreadyUnlocked = currentUnlocked.flat();
              // Generate 3 random decorations for this tier
              const wonDecorations = getDecorationsForTier(userId, newTier, alreadyUnlocked);
              
              // Immediately update ref to prevent race conditions
              const newUnlockedDecorations = [...currentUnlocked];
              while (newUnlockedDecorations.length < newTier) {
                newUnlockedDecorations.push([]);
              }
              newUnlockedDecorations[newTier - 1] = wonDecorations;
              unlockedDecorationsRef.current = newUnlockedDecorations;
              setUnlockedDecorations(newUnlockedDecorations);
              
              // Save to backend (fire and forget, ref is already updated)
              unlockDecorationsForTier(newTier, wonDecorations).catch(console.error);
              
              setTierCelebration({ isOpen: true, newTier, friendsCount: newCount, wonDecorations });
            }
            
            return newCount;
          });
        }
      });

      return () => {
        socket.off('message:acknowledged', handleMessageAcknowledged);
        socket.off('message_acknowledged');
        socket.off('message_sent');
        socket.off('send_message_ack');
        socket.off('message_status_update', handleMessageStatusUpdate);
        socket.off('new_message');
        socket.off('conversation_updated');
        socket.off('user_typing');
        socket.off('edit_message_confirm');
        socket.off('message_edited');
        socket.off('edit_message_error');
        socket.off('edit_message_conflict');
        socket.off('delete_message_confirm');
        socket.off('message_deleted');
        socket.off('delete_message_error');
        socket.off('message_error');
        socket.off('group_members_added');
        socket.off('group_member_removed');
        socket.off('group_admin_transferred');
        socket.off('group_admin_added');
        socket.off('group_admin_removed');
        socket.off('friend_request_accepted');
      };
    }
  }, [socket, conversation, isAtBottom, user]);

  // Rejoin conversation room when socket connects/reconnects
  React.useEffect(() => {
    if (!socket || !conversation?._id) return;
    
    // Join immediately if connected
    if (isConnected) {
      socket.emit('join_conversation', conversation._id);
    }
    
    // Also listen for connect event to rejoin after reconnection
    const handleConnect = () => {
      socket.emit('join_conversation', conversation._id);
    };
    
    socket.on('connect', handleConnect);
    
    return () => {
      socket.off('connect', handleConnect);
    };
  }, [socket, isConnected, conversation?._id]);

  // Process action queue when connection is restored
  React.useEffect(() => {
    if (socket && isConnected && actionQueueRef.current.length > 0) {
      // Process queued actions
      const queue = [...actionQueueRef.current];
      actionQueueRef.current = [];

      queue.forEach(action => {
        if (action.type === 'delete') {
          socket.emit('delete_message', {
            messageId: action.messageId,
            conversationId: action.conversationId,
            requestId: action.requestId || generateRequestId()
          });
        } else if (action.type === 'edit') {
          socket.emit('edit_message', {
            messageId: action.messageId,
            conversationId: action.conversationId,
            content: action.content,
            version: action.version,
            requestId: action.requestId || generateRequestId()
          });
        }
      });
    }
  }, [socket, isConnected]);

  // Process pending messages when connection is restored
  React.useEffect(() => {
    if (!socket || !isConnected) return;

    // Process queued pending messages
    if (pendingMessagesRef.current.length > 0) {
      const pending = [...pendingMessagesRef.current];
      pendingMessagesRef.current = [];

      pending.forEach(msg => {
        socket.emit('send_message', {
          conversationId: msg.conversationId,
          content: msg.content,
          replyTo: msg.replyTo
        });
      });

      // Update pending messages status to 'sending'
      setMessages(prev => prev.map(m => 
        m.status === 'pending' ? { ...m, status: 'sending' } : m
      ));
    }

    // Retry messages stuck in 'sending' or 'error' status after reconnection
    setMessages(prev => {
      const stuckMessages = prev.filter(m => 
        m.isTemporary && (m.status === 'sending' || m.status === 'error')
      );
      
      if (stuckMessages.length === 0) return prev;

      // Resend stuck messages
      stuckMessages.forEach(msg => {
        const tempData = temporaryMessagesRef.current.get(msg._id || msg.id);
        if (tempData && !tempData.acked) {
          // Resend the message
          socket.emit('send_message', {
            conversationId: msg.conversation || conversation?._id,
            content: msg.content,
            replyTo: tempData.replyTo || msg.replyTo?._id || msg.replyTo?.id || msg.replyTo
          }, (ack) => {
            if (ack && !ack.error) {
              // Update temp data with server message id
              const serverId = ack.message?._id || ack.messageId;
              if (serverId) {
                temporaryMessagesRef.current.set(msg._id || msg.id, {
                  ...tempData,
                  serverMessageId: serverId,
                  acked: true
                });
              }
              // Mark as sent
              setMessages(p => p.map(m => 
                (m._id || m.id) === (msg._id || msg.id) && m.isTemporary
                  ? { ...m, status: 'sent' }
                  : m
              ));
            }
          });
        }
      });

      // Update status to 'sending' for retry
      return prev.map(m => 
        m.isTemporary && (m.status === 'sending' || m.status === 'error')
          ? { ...m, status: 'sending' }
          : m
      );
    });
  }, [socket, isConnected, conversation?._id]);

  // Rollback function for failed operations
  const rollbackMessageDelete = React.useCallback((messageId, originalState) => {
    if (originalState) {
      setMessages(prev => {
        // Check if message already exists (from server sync)
        const exists = prev.some(msg => msg._id === messageId);
        if (!exists) {
          return [...prev, originalState].sort((a, b) =>
            new Date(a.createdAt) - new Date(b.createdAt)
          );
        }
        return prev;
      });
    }
  }, []);

  const handleMessageDelete = React.useCallback((messageId, newLastMessageFromServer = null) => {
    // Optimistically remove from UI
    setMessages(prev => prev.filter(msg => msg._id !== messageId));

    // Update conversations list - find the new last message for this conversation
    setConversations(prev => {
      return prev.map(conv => {
        if (conv._id === conversation?._id) {
          // Use provided newLastMessage or find from remaining messages
          const newLastMessage = newLastMessageFromServer || (() => {
            const remainingMessages = messages.filter(msg =>
              msg.conversation === conv._id && msg._id !== messageId
            );
            return remainingMessages.length > 0
              ? remainingMessages.reduce((latest, current) => {
                return new Date(current.createdAt) > new Date(latest.createdAt) ? current : latest;
              })
              : null;
          })();

          return {
            ...conv,
            lastMessage: newLastMessage,
            updatedAt: newLastMessage ? new Date(newLastMessage.createdAt) : new Date()
          };
        }
        return conv;
      });
    });
  }, [conversation?._id, messages]);

  // Optimistic delete with instant UI update
  const deleteMessage = React.useCallback(async (messageId) => {
    if (!messageId || !conversation?._id) return;

    // Find the message to store original state for rollback
    const messageToDelete = messages.find(msg => msg._id === messageId);
    if (!messageToDelete) return;

    // Store original state for potential rollback
    optimisticStatesRef.current.set(messageId, { ...messageToDelete });

    // INSTANT UI UPDATE - Remove message immediately
    handleMessageDelete(messageId);

    const requestId = generateRequestId();
    const action = {
      type: 'delete',
      messageId,
      requestId,
      conversationId: conversation._id,
      timestamp: Date.now()
    };

    // Track pending action
    pendingActionsRef.current.set(requestId, action);

    try {
      // Send delete request via socket (preferred for real-time)
      if (socket && isConnected) {
        socket.emit('delete_message', {
          messageId,
          conversationId: conversation._id,
          requestId
        });
      } else {
        // Fallback to REST API if socket not available
        try {
          await api.delete(`/messages/${messageId}`);
          // Success - remove from pending
          pendingActionsRef.current.delete(requestId);
          optimisticStatesRef.current.delete(messageId);
        } catch (apiError) {
          // Queue for retry if offline
          actionQueueRef.current.push(action);
          throw apiError;
        }
      }
    } catch (error) {
      if (process.env.NODE_ENV === 'development') {
        console.error('❌ Error deleting message:', error);
      }
      // Rollback on error
      rollbackMessageDelete(messageId, optimisticStatesRef.current.get(messageId));
      optimisticStatesRef.current.delete(messageId);
      pendingActionsRef.current.delete(requestId);

      // Show error dialog
      setDeleteDialogOpen(true);
      setMessageToDelete({
        id: messageId,
        error: 'Failed to delete message: ' + (error.response?.data?.message || error.message)
      });
    }
  }, [conversation?._id, socket, isConnected, messages, handleMessageDelete, rollbackMessageDelete]);

  // Optimistic edit with instant UI update
  const saveEditMessage = React.useCallback(async (messageId, newContent) => {
    if (!messageId || !conversation?._id || !newContent || !newContent.trim()) return;

    // Find the message to store original state for rollback
    const messageToEdit = messages.find(msg => msg._id === messageId);
    if (!messageToEdit) return;

    // Store original state for potential rollback
    optimisticStatesRef.current.set(messageId, { ...messageToEdit });

    // Get current version for conflict detection
    const currentVersion = messageVersionsRef.current.get(messageId) || messageToEdit.version || 1;

    // INSTANT UI UPDATE - Update message content immediately
    setMessages(prev => prev.map(m => {
      if (m._id === messageId) {
        return {
          ...m,
          content: newContent.trim(),
          edited: true,
          editedAt: new Date(),
          isOptimistic: true,
          isSaving: true
        };
      }
      return m;
    }));

    // Update conversations list if this is the last message
    setConversations(prev => prev.map(c => {
      if (c._id === conversation?._id && c.lastMessage && c.lastMessage._id === messageId) {
        return {
          ...c,
          lastMessage: {
            ...c.lastMessage,
            content: newContent.trim(),
            edited: true,
            editedAt: new Date()
          },
          updatedAt: new Date()
        };
      }
      return c;
    }));

    const requestId = generateRequestId();
    const action = {
      type: 'edit',
      messageId,
      requestId,
      conversationId: conversation._id,
      content: newContent.trim(),
      version: currentVersion,
      timestamp: Date.now()
    };

    // Track pending action
    pendingActionsRef.current.set(requestId, action);

    try {
      // Send edit request via socket (preferred for real-time)
      if (socket && isConnected) {
        socket.emit('edit_message', {
          messageId,
          conversationId: conversation._id,
          content: newContent.trim(),
          version: currentVersion,
          requestId
        });
      } else {
        // Fallback to REST API if socket not available
        try {
          const updated = await updateMessage(messageId, newContent.trim());
          // Success - update with server response
          setMessages(prev => prev.map(m =>
            m._id === messageId ? { ...m, ...updated, isOptimistic: false, isSaving: false } : m
          ));

          if (updated.version) {
            messageVersionsRef.current.set(messageId, updated.version);
          }

          // Clean up
          pendingActionsRef.current.delete(requestId);
          optimisticStatesRef.current.delete(messageId);
        } catch (apiError) {
          // Queue for retry if offline
          actionQueueRef.current.push(action);
          throw apiError;
        }
      }
    } catch (error) {
      if (process.env.NODE_ENV === 'development') {
        console.error('❌ Error editing message:', error);
      }

      // Rollback on error
      const originalState = optimisticStatesRef.current.get(messageId);
      if (originalState) {
        setMessages(prev => prev.map(m =>
          m._id === messageId ? { ...originalState, isOptimistic: false, isSaving: false } : m
        ));
      }
      optimisticStatesRef.current.delete(messageId);
      pendingActionsRef.current.delete(requestId);

      // Show error (could be enhanced with toast notification)
      console.error('Failed to edit message:', error);
    }
  }, [conversation?._id, socket, isConnected, messages]);

  // New function to handle delete confirmation
  const confirmDelete = (messageId) => {
    setMessageToDelete({ id: messageId, error: null });
    setDeleteDialogOpen(true);
  };

  const normalizeGroup = (g) => ({
    _id: g._id,
    isGroup: true,
    chatType: 'GROUP_CHAT',
    groupName: g.groupName,
    groupPhoto: g.groupPhoto,
    participants: g.participants,
    lastMessage: g.lastMessage || null,
    updatedAt: g.updatedAt,
    createdAt: g.createdAt,
    archived: g.archived || false
  });

  const fetchConversations = async () => {
    try {
      setSidebarLoading(true);

      if (showArchived) {
        // When viewing archived: fetch ONLY archived chats of both types (parallel)
        const [archivedDirects, archivedGroups] = await Promise.all([
          getArchivedDirectMessages(),
          getArchivedGroupChats()
        ]);

        const directs = Array.isArray(archivedDirects) ? archivedDirects : [];
        const groups = Array.isArray(archivedGroups) ? archivedGroups : [];
        const normalizedGroups = groups.map(normalizeGroup);
        const merged = [...directs, ...normalizedGroups];
        merged.sort((a, b) => new Date(b.updatedAt || b.createdAt) - new Date(a.updatedAt || a.createdAt));
        setConversations(merged);

        // Already have archived data, update state
        setHasArchived(merged.length > 0);
        setArchivedUserIds(directs.map((c) => c?.otherUser?._id).filter(Boolean));
      } else {
        // When viewing active: fetch ONLY unarchived chats of both types (parallel)
        const [directs, groups, archivedDirects, archivedGroups] = await Promise.all([
          getConversations(false),
          getGroups(false),
          // Fetch archived counts in parallel for badge display
          getArchivedDirectMessages().catch(() => []),
          getArchivedGroupChats().catch(() => [])
        ]);

        const directsList = Array.isArray(directs) ? directs : [];
        const groupsList = Array.isArray(groups) ? groups : [];
        const normalizedGroups = groupsList.map(normalizeGroup);
        const merged = [...directsList, ...normalizedGroups];
        merged.sort((a, b) => new Date(b.updatedAt || b.createdAt) - new Date(a.updatedAt || a.createdAt));
        setConversations(merged);

        // Update archived badge state
        const archivedDirectsList = Array.isArray(archivedDirects) ? archivedDirects : [];
        const archivedGroupsList = Array.isArray(archivedGroups) ? archivedGroups : [];
        const hasAnyArchived = archivedDirectsList.length > 0 || archivedGroupsList.length > 0;
        setHasArchived(hasAnyArchived);
        setArchivedUserIds(archivedDirectsList.map((c) => c?.otherUser?._id).filter(Boolean));
      }
    } catch (error) {
      if (process.env.NODE_ENV === 'development') {
        console.error('Error fetching conversations:', error);
      }
      setConversations([]);
    } finally {
      setSidebarLoading(false);
    }
  };

  const handleConversationUpdate = (conversationUpdate) => {
    setConversations(prev => {
      const existingIndex = prev.findIndex(c => c._id === conversationUpdate._id);
      const updatedConv = conversationUpdate;
      if (existingIndex >= 0) {
        const updated = [...prev];
        updated[existingIndex] = updatedConv;
        const [movedConversation] = updated.splice(existingIndex, 1);
        return [movedConversation, ...updated];
      } else {
        return [updatedConv, ...prev];
      }
    });

    if (conversation?._id === conversationUpdate._id) {
      if (conversationUpdate.isGroup) {
        setSelectedGroup({
          _id: conversationUpdate._id,
          name: conversationUpdate.groupName,
          photo: conversationUpdate.groupPhoto,
          participants: conversationUpdate.participants || []
        });
        setSelectedUser(null);
      } else {
        setSelectedUser(conversationUpdate.otherUser);
        setSelectedGroup(null);
      }
    }
  };

  const handleArchiveToggle = async () => {
    if (!conversation?._id) return;
    const isArchived = conversation?.archived === true || showArchived === true;
    try {
      setLoading(true);

      // Invalidate cache before making changes
      invalidateConversationsCache();

      if (isArchived) {
        await unarchiveConv(conversation._id);
        // Keep current chat open; switch the sidebar to active if needed
        setConversation(prev => (prev ? { ...prev, archived: false } : prev));
        if (showArchived) setShowArchived(false);
      } else {
        await archiveConv(conversation._id);
        // Remove from active list and clear selection
        setConversations(prev => prev.filter(c => c._id !== conversation._id));
        setConversation(null);
        setSelectedUser(null);
        setMessages([]);
        // Ensure Archived badge appears
        setHasArchived(true);
      }

      // Re-check archived existence in background (both types) - parallel fetch
      const [archivedDirectsCheck, archivedGroupsCheck] = await Promise.all([
        getArchivedDirectMessages().catch(() => []),
        getArchivedGroupChats().catch(() => [])
      ]);

      const archivedDirectsList = Array.isArray(archivedDirectsCheck) ? archivedDirectsCheck : [];
      const archivedGroupsList = Array.isArray(archivedGroupsCheck) ? archivedGroupsCheck : [];
      const hasAnyArchived = archivedDirectsList.length > 0 || archivedGroupsList.length > 0;

      setHasArchived(hasAnyArchived);
      setArchivedUserIds(archivedDirectsList.map((c) => c?.otherUser?._id).filter(Boolean));
    } catch (err) {
      console.error('❌ Error toggling archive:', err);
      console.warn('Failed to update archive status');
    } finally {
      setLoading(false);
    }
  };

  const updateConversationsList = React.useCallback((conversationId, newMessage) => {
    setConversations(prev => {
      const updated = prev.map(conv => {
        if (conv._id === conversationId) {
          return {
            ...conv,
            lastMessage: newMessage,
            updatedAt: new Date(newMessage.createdAt)
          };
        }
        return conv;
      });

      // Sort by last message time or creation time for empty conversations
      return updated.sort((a, b) => {
        const timeA = a.lastMessage?.createdAt || a.createdAt || a.updatedAt;
        const timeB = b.lastMessage?.createdAt || b.createdAt || b.updatedAt;
        return new Date(timeB) - new Date(timeA);
      });
    });
  }, []);

  const handleSelectUser = async (targetUser) => {
    // Cancel any pending requests
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }

    // Create new AbortController for this request
    abortControllerRef.current = new AbortController();
    const signal = abortControllerRef.current.signal;

    setSelectedUser(targetUser);
    setActiveTab('conversations');
    setLoading(true);
    setLoadingOlderMessages(false);
    setTypingUsers([]); // Clear typing users on new chat
    setIsMobileSidebarOpen(false);
    setIsInitialLoad(true);
    setMessages([]); // Clear previous messages immediately

    try {
      const response = await api.post('/conversations/get-or-create', {
        targetUserId: targetUser._id
      });

      if (signal.aborted) return;

      const conversationData = response.data;
      setConversation(conversationData);

      // Refresh selected user to ensure lastSeen is present
      try {
        const res = await api.get(`/users/${targetUser._id}`);
        if (res?.data) {
          setSelectedUser((prev) => ({ ...prev, ...res.data }));
        }
      } catch (_) { }

      if (socket) {
        socket.emit('join_conversation', conversationData._id);
      }

      // Load initial batch of messages
      const messagesResponse = await api.get(`/messages/${conversationData._id}?limit=50`, {
        signal
      });

      if (signal.aborted) return;

      const messagesData = messagesResponse.data.messages || messagesResponse.data;
      const hasMore = messagesResponse.data.hasMore !== undefined
        ? messagesResponse.data.hasMore
        : (Array.isArray(messagesData) && messagesData.length >= 50);

      setHasMoreMessages(hasMore);
      const loadedMessages = Array.isArray(messagesData) ? messagesData.map(msg => ({ ...msg, animate: false })) : [];
      setMessages(loadedMessages);

      // Track message versions for conflict detection
      loadedMessages.forEach(msg => {
        if (msg.version) {
          messageVersionsRef.current.set(msg._id, msg.version);
        }
      });

      setIsInitialLoad(false);

      // Scroll to bottom after messages render - use multiple attempts for reliability
      requestAnimationFrame(() => {
        scrollToBottom('auto');
        // Second attempt after a short delay to ensure images/content loaded
        setTimeout(() => scrollToBottom('auto'), 100);
      });

      setConversations(prev => {
        const exists = prev.find(c => c._id === conversationData._id);
        if (!exists) {
          const newConv = {
            _id: conversationData._id,
            otherUser: targetUser,
            lastMessage: null,
            updatedAt: new Date(), // Set current time for new conversations
            createdAt: new Date()  // Add creation time
          };
          // Add to beginning of list
          return [newConv, ...prev];
        }
        return prev;
      });

    } catch (error) {
      // Ignore abort errors
      if (error.name === 'AbortError' || error.name === 'CanceledError' || error.code === 'ERR_CANCELED') {
        return;
      }
      if (process.env.NODE_ENV === 'development') {
        console.error('Error starting conversation:', error);
        console.warn('Failed to start conversation');
      }
    } finally {
      if (!signal.aborted) {
        setLoading(false);
      }
    }
  };

  // View user profile (from UsersList or FriendsList)
  const handleViewUserProfile = async (targetUser) => {
    // Immediately show profile with available data (instant UI response)
    setViewingUserProfile(targetUser);
    setViewingUserFriendStatus(null);
    setViewingUserFriendLoading(true);
    setIsMobileSidebarOpen(false);
    // Update URL to reflect user profile view
    navigate(`/chat/profile/${targetUser._id}`);
    
    try {
      // Fetch full user data with profile info in background
      const [userRes, statusRes] = await Promise.all([
        api.get(`/users/${targetUser._id}`),
        import('@/services/api').then(m => m.getFriendshipStatus(targetUser._id))
      ]);
      
      console.log('🎵 User profile data:', userRes.data);
      console.log('🎵 User profileSong:', userRes.data.profileSong);
      console.log('🎵 Preview URL length:', userRes.data.profileSong?.preview?.length);
      console.log('🎵 Full Preview URL:', userRes.data.profileSong?.preview);
      
      // Update with full data
      setViewingUserProfile(userRes.data);
      setViewingUserFriendStatus(statusRes);
    } catch (error) {
      console.error('Error fetching user profile:', error);
      // Keep showing profile with available data
      setViewingUserFriendStatus({ status: 'none' });
    } finally {
      setViewingUserFriendLoading(false);
    }
  };

  const handleCloseUserProfile = () => {
    setViewingUserProfile(null);
    setViewingUserFriendStatus(null);
    // Navigate back to previous tab
    navigate(`/chat/${activeTab === 'profile' ? 'profile' : activeTab}`);
  };

  const handleStartChatFromProfile = (targetUser) => {
    setViewingUserProfile(null);
    setViewingUserFriendStatus(null);
    handleSelectUser(targetUser);
    // URL will be updated by handleSelectUser -> handleSelectConversation
  };

  const handleAddFriendFromProfile = async (userId) => {
    setViewingUserFriendLoading(true);
    try {
      const { sendFriendRequest } = await import('@/services/api');
      const result = await sendFriendRequest(userId);
      setViewingUserFriendStatus({ status: 'request_sent', requestId: result._id });
    } catch (error) {
      console.error('Error sending friend request:', error);
    } finally {
      setViewingUserFriendLoading(false);
    }
  };

  const handleCancelRequestFromProfile = async (requestId) => {
    setViewingUserFriendLoading(true);
    try {
      const { cancelFriendRequest } = await import('@/services/api');
      await cancelFriendRequest(requestId);
      setViewingUserFriendStatus({ status: 'none' });
    } catch (error) {
      console.error('Error cancelling friend request:', error);
    } finally {
      setViewingUserFriendLoading(false);
    }
  };

  const handleSelectConversation = async (conv) => {
    // Cancel any pending requests
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }

    // Create new AbortController for this request
    abortControllerRef.current = new AbortController();
    const signal = abortControllerRef.current.signal;

    try { handleTypingStop(); } catch (_) { }
    setConversation(conv);
    setLastSeenMessageIds([]);
    setDetailsOpen(false);
    setLoading(true);
    setLoadingOlderMessages(false);
    setTypingUsers([]); // Clear typing users on conversation change
    setIsMobileSidebarOpen(false);
    setIsInitialLoad(true);
    setMessages([]); // Clear previous messages immediately
    setViewingUserProfile(null); // Clear user profile view
    // Update URL to reflect selected conversation
    navigate(`/chat/conversation/${conv._id}`);
    // Switch back to conversations tab if viewing profile
    if (activeTab === 'profile') {
      setActiveTab('conversations');
    }

    const isGroup = conv.isGroup === true || !!conv.groupName;
    if (isGroup) {
      setSelectedGroup({
        _id: conv._id,
        name: conv.groupName,
        photo: conv.groupPhoto,
        participants: conv.participants || []
      });
      setSelectedUser(null);
    } else {
      setSelectedUser(conv.otherUser);
      setSelectedGroup(null);
      // Fetch block relationship for this peer
      try {
        const rel = await getBlockRelationshipApi(conv.otherUser._id);
        setBlockedRelationship(rel);
      } catch (_) { }
      // Refresh selected user details to include lastSeen
      try {
        const res = await api.get(`/users/${conv.otherUser._id}`);
        if (res?.data) {
          setSelectedUser((prev) => ({ ...prev, ...res.data }));
        }
      } catch (_) { }
    }

    try {
      if (socket) {
        socket.emit('join_conversation', conv._id);
      }

      // Load initial batch of messages (most recent 50)
      const messagesResponse = await api.get(`/messages/${conv._id}?limit=50`, {
        signal
      });

      // Check if request was aborted
      if (signal.aborted) return;

      const messagesData = messagesResponse.data.messages || messagesResponse.data;
      const hasMore = messagesResponse.data.hasMore !== undefined
        ? messagesResponse.data.hasMore
        : (Array.isArray(messagesData) && messagesData.length >= 50);

      setHasMoreMessages(hasMore);
      const loadedMessages = Array.isArray(messagesData) ? messagesData.map(msg => ({ ...msg, animate: false })) : [];
      setMessages(loadedMessages);

      // Track message versions for conflict detection
      loadedMessages.forEach(msg => {
        if (msg.version) {
          messageVersionsRef.current.set(msg._id, msg.version);
        }
      });

      // When opening a conversation, mark all existing messages as seen for this user (only relevant for 1:1)
      if (!isGroup) {
        const currentUserId = user?.id || user?._id;
        if (socket && currentUserId) {
          const unseenIds = messagesData
            .filter(m => {
              // Skip system messages
              if (m.type === 'system') return false;
              const senderId = typeof m.sender === 'string' ? m.sender : (m.sender?._id || m.sender?.id);
              if (!senderId || senderId === currentUserId) return false;
              const delivery = Array.isArray(m.delivery) ? m.delivery : [];
              const entry = delivery.find(d => d.user?.toString() === currentUserId.toString());
              return !entry?.seenAt;
            })
            .map(m => m._id);
          if (unseenIds.length > 0) {
            socket.emit('message_seen', { conversationId: conv._id, messageIds: unseenIds });
            setLastSeenMessageIds(unseenIds);
          }
        }
      }

      setConversations(prev => {
        const exists = prev.find(c => c._id === conv._id);
        if (!exists) {
          return [conv, ...prev];
        }
        return prev;
      });

      setIsInitialLoad(false);
      
      // Scroll to bottom after messages render - use multiple attempts for reliability
      requestAnimationFrame(() => {
        scrollToBottom('auto');
        // Second attempt after a short delay to ensure images/content loaded
        setTimeout(() => scrollToBottom('auto'), 100);
      });

    } catch (error) {
      // Ignore abort errors
      if (error.name === 'AbortError' || error.name === 'CanceledError' || error.code === 'ERR_CANCELED') {
        return;
      }
      if (process.env.NODE_ENV === 'development') {
        console.error('Error loading conversation:', error);
        console.warn('Failed to load conversation');
      }
    } finally {
      if (!signal.aborted) {
        setLoading(false);
      }
    }
  };

  const isCurrentUserBlockingSelected = () => {
    // Group conversations are not subject to this block check in current UI
    const isGroup = conversation?.isGroup === true || !!conversation?.groupName;
    if (isGroup) return false;
    const currentUserId = user?.id || user?._id;
    const otherId = selectedUser?._id;
    if (!currentUserId || !otherId) return false;
    return blockedUsers?.some(id => id === otherId) || blockedRelationship?.blockedMe;
  };



  const sendMessage = async () => {
    if (!newMessage.trim() || !conversation) return;
    if (isCurrentUserBlockingSelected()) return; // no send if you blocked the user

    const replyToId = replyingTo?._id || replyingTo?.id;
    const messageContent = newMessage.trim();
    const currentUserId = user?.id || user?._id;

    // Prevent duplicate sends (within 1 second)
    const messageKey = `${messageContent}-${replyToId || 'none'}-${Date.now()}`;
    if (sentMessageIdsRef.current.has(messageKey)) {
      return; // Already sending this message
    }
    sentMessageIdsRef.current.add(messageKey);
    // Clean up old keys after 2 seconds
    setTimeout(() => sentMessageIdsRef.current.delete(messageKey), 2000);

    setLoading(true);
    try {
      if (socket && isConnected) {
        // Create temporary message for optimistic UI
        const tempId = generateTempId();
        const tempMessage = {
          _id: tempId,
          id: tempId,
          content: messageContent,
          sender: typeof user === 'object' ? { _id: currentUserId, id: currentUserId, username: user.username, profilePic: user.profilePic } : currentUserId,
          conversation: conversation._id,
          replyTo: replyingTo || replyToId,
          status: 'sending',
          isTemporary: true,
          createdAt: new Date().toISOString(),
          animate: true
        };

        // Store temporary message metadata for reconciliation
        temporaryMessagesRef.current.set(tempId, {
          content: messageContent,
          timestamp: Date.now(),
          replyTo: replyToId,
          messageKey: messageKey
        });

        // Clean up temporary messages after 60 seconds (safety net)
        // Don't delete temp data immediately - keep it for reconnection retry
        setTimeout(() => {
          const tempData = temporaryMessagesRef.current.get(tempId);
          if (tempData && !tempData.acked) {
            // Check if message still exists and is still temporary with sending status
            setMessages(prev => {
              const msg = prev.find(m => (m._id || m.id) === tempId && m.isTemporary);
              if (msg && msg.status === 'sending') {
                // Message wasn't acknowledged, mark as error but keep temp data for retry
                return prev.map(m =>
                  (m._id || m.id) === tempId
                    ? { ...m, status: 'error', error: 'Message send timeout - tap to retry' }
                    : m
                );
              }
              return prev;
            });
          }
        }, 60000);

        // Add optimistic message to UI immediately
        setMessages(prev => {
          // Prevent duplicate temporary messages
          const hasDuplicate = prev.some(m =>
            m.isTemporary &&
            m.content === messageContent &&
            ((m.replyTo?._id || m.replyTo?.id || m.replyTo) === replyToId) &&
            Math.abs(new Date(m.createdAt).getTime() - Date.now()) < 1000
          );
          if (hasDuplicate) return prev;
          return [...prev, tempMessage];
        });
        setPendingOwnScroll(true);

        // Scroll to bottom immediately
        setTimeout(() => scrollToBottom('auto'), 0);

        // Emit to server with ack callback (if server supports it)
        socket.emit(
          'send_message',
          {
            conversationId: conversation._id,
            content: messageContent,
            replyTo: replyToId,
          },
          (ack) => {
            try {
              // If we get any ack, mark temp message as 'sent' immediately
              setMessages((prev) =>
                prev.map((m) =>
                  (m._id || m.id) === tempId && m.isTemporary && (m.status === 'sending' || !m.status)
                    ? { ...m, status: 'sent' }
                    : m
                )
              );
              // Store server message id if provided (helps reconciliation)
              if (ack && (ack.message?._id || ack.messageId)) {
                const serverId = ack.message?._id || ack.messageId;
                const existing = temporaryMessagesRef.current.get(tempId) || {};
                temporaryMessagesRef.current.set(tempId, {
                  ...existing,
                  serverMessageId: serverId,
                  acked: true,
                });
              }
              if (ack && ack.error) {
                // Server returned error in ack; reflect in UI
                setMessages((prev) =>
                  prev.map((m) =>
                    (m._id || m.id) === tempId && m.isTemporary
                      ? { ...m, status: 'error', error: ack.error }
                      : m
                  )
                );
              }
            } catch (_) { }
          }
        );
      } else {
        // Offline: queue message for later
        pendingMessagesRef.current.push({
          content: messageContent,
          replyTo: replyToId,
          conversationId: conversation._id,
          timestamp: Date.now()
        });

        // Create temporary message with "pending" status
        const tempId = generateTempId();
        const tempMessage = {
          _id: tempId,
          id: tempId,
          content: messageContent,
          sender: typeof user === 'object' ? { _id: currentUserId, id: currentUserId, username: user.username, profilePic: user.profilePic } : currentUserId,
          conversation: conversation._id,
          replyTo: replyingTo || replyToId,
          status: 'pending',
          isTemporary: true,
          createdAt: new Date().toISOString(),
          animate: true
        };

        setMessages(prev => [...prev, tempMessage]);
        setTimeout(() => scrollToBottom('auto'), 0);

        // Try to send via API as fallback
        try {
          const response = await api.post('/messages', {
            conversationId: conversation._id,
            content: messageContent,
            replyTo: replyToId
          });
          // Replace temporary with real message
          setMessages(prev => prev.map(m =>
            (m._id || m.id) === tempId ? { ...response.data, animate: true } : m
          ));
          updateConversationsList(conversation._id, response.data);
          // Remove from pending queue
          pendingMessagesRef.current = pendingMessagesRef.current.filter(p => p.timestamp !== tempMessage.createdAt);
        } catch (apiError) {
          // Keep as pending, will retry when connection restored
          console.warn('Failed to send message via API:', apiError);
        }
      }

      setNewMessage('');
      setInputDirection('ltr'); // Reset direction after sending
      setReplyingTo(null); // Clear reply after sending
      // Reset textarea height and refocus for continuous typing
      if (textareaRef.current) {
        const textarea = textareaRef.current;
        const minHeight = window.innerWidth >= 640 ? 48 : 40; // min-h-10 sm:min-h-12
        textarea.style.height = `${minHeight}px`;
        textarea.style.overflowY = 'hidden';
        // Refocus input so user can continue typing immediately
        setTimeout(() => textarea.focus(), 0);
      }
    } catch (error) {
      const status = error?.response?.status;
      const msg = error?.response?.data?.message;
      if (process.env.NODE_ENV === 'development') {
        if (status === 403) {
          console.warn("You can't message this user");
        } else {
          console.warn('Failed to send message');
        }
        console.error('Error sending message:', error);
      }
    } finally {
      setLoading(false);
    }
  };

  const handleTypingStart = React.useCallback(() => {
    if (!socket || !conversation) return;
    // Debounce typing_start to at most once per 300ms
    const emitStart = () => socket.emit('typing_start', conversation._id);
    if (!typingStartTimerRef.current) {
      emitStart();
      typingStartTimerRef.current = setTimeout(() => {
        typingStartTimerRef.current = null;
      }, 300);
    }
    // Reset idle stop timer on each keystroke; auto-stop after 1.2s idle
    if (typingIdleTimerRef.current) clearTimeout(typingIdleTimerRef.current);
    typingIdleTimerRef.current = setTimeout(() => {
      handleTypingStop();
    }, 1200);
  }, [socket, conversation]);

  const handleTypingStop = React.useCallback(() => {
    if (!socket || !conversation) return;
    if (typingIdleTimerRef.current) {
      clearTimeout(typingIdleTimerRef.current);
      typingIdleTimerRef.current = null;
    }
    socket.emit('typing_stop', conversation._id);
  }, [socket, conversation]);

  // Load older messages when scrolling to top
  // Ref to store oldest message for pagination (avoids dependency on messages array)
  const oldestMessageRef = React.useRef(null);
  // Flag to prevent scroll-to-bottom while loading older messages
  const isLoadingOlderRef = React.useRef(false);
  
  // Update oldest message ref when messages change
  React.useEffect(() => {
    if (messages.length > 0) {
      oldestMessageRef.current = messages[0];
    }
  }, [messages]);

  const loadOlderMessages = React.useCallback(async () => {
    console.log('[loadOlderMessages] Called', { 
      conversationId: conversation?._id, 
      loadingOlderMessages, 
      hasMoreMessages,
      oldestMessage: oldestMessageRef.current?.createdAt
    });
    
    if (!conversation?._id || loadingOlderMessages || !hasMoreMessages) {
      console.log('[loadOlderMessages] Early return - conditions not met');
      return;
    }

    const oldestMessage = oldestMessageRef.current;
    if (!oldestMessage || !oldestMessage.createdAt) {
      console.log('[loadOlderMessages] Early return - no oldest message');
      return;
    }

    // Set flag to prevent any scroll-to-bottom behavior
    isLoadingOlderRef.current = true;
    setLoadingOlderMessages(true);
    console.log('[loadOlderMessages] Starting load...');

    // Store scroll position BEFORE any state changes
    const container = messagesContainerRef.current;
    const previousScrollHeight = container?.scrollHeight || 0;
    // Also store the first visible message element for more reliable restoration
    const firstMessageEl = container?.querySelector('[data-message-id]');
    const firstMessageId = firstMessageEl?.getAttribute('data-message-id');
    const firstMessageOffsetTop = firstMessageEl?.offsetTop || 0;
    const scrollTopBefore = container?.scrollTop || 0;

    try {
      const beforeDate = new Date(oldestMessage.createdAt).toISOString();
      const response = await api.get(`/messages/${conversation._id}?limit=50&beforeDate=${beforeDate}`);

      const newMessages = response.data.messages || response.data;
      const hasMore = response.data.hasMore !== undefined ? response.data.hasMore : false;
      console.log('[loadOlderMessages] Got response', { 
        messagesCount: newMessages?.length, 
        hasMore,
        response: response.data 
      });

      if (Array.isArray(newMessages) && newMessages.length > 0) {
        // Prepend older messages without animation
        const olderMessages = newMessages.map(msg => ({ ...msg, animate: false }));
        
        // Track message versions for conflict detection
        olderMessages.forEach(msg => {
          if (msg.version) {
            messageVersionsRef.current.set(msg._id, msg.version);
          }
        });

        // Batch state updates - use functional update to ensure we get latest state
        setMessages(prev => [...olderMessages, ...prev]);
        setHasMoreMessages(hasMore);

        // Restore scroll position after React renders
        // Use multiple strategies for reliability
        const restoreScroll = () => {
          if (!container) return;
          
          // Method 1: Try to find the first message that was visible before and restore relative position
          if (firstMessageId) {
            const targetEl = container.querySelector(`[data-message-id="${firstMessageId}"]`);
            if (targetEl) {
              const newOffsetTop = targetEl.offsetTop;
              const offsetDiff = newOffsetTop - firstMessageOffsetTop;
              container.scrollTop = scrollTopBefore + offsetDiff;
              return;
            }
          }
          
          // Method 2: Fallback to scroll height difference
          const newScrollHeight = container.scrollHeight;
          const scrollDifference = newScrollHeight - previousScrollHeight;
          container.scrollTop = scrollDifference;
        };

        // Use a combination of RAF and setTimeout for reliable timing
        // First RAF waits for React to schedule the update
        requestAnimationFrame(() => {
          // Second RAF waits for the actual DOM paint
          requestAnimationFrame(() => {
            // Small timeout to ensure layout is complete
            setTimeout(() => {
              restoreScroll();
              // Clear the loading flag after scroll is restored
              isLoadingOlderRef.current = false;
            }, 10);
          });
        });
      } else {
        setHasMoreMessages(false);
        isLoadingOlderRef.current = false;
      }
    } catch (error) {
      if (process.env.NODE_ENV === 'development') {
        console.error('Error loading older messages:', error);
      }
      isLoadingOlderRef.current = false;
    } finally {
      setLoadingOlderMessages(false);
    }
  }, [conversation?._id, loadingOlderMessages, hasMoreMessages]);

  // Refs to avoid stale closures in scroll handler
  const hasMoreMessagesRef = React.useRef(hasMoreMessages);
  const loadingOlderMessagesRef = React.useRef(loadingOlderMessages);
  const loadOlderMessagesRef = React.useRef(loadOlderMessages);
  
  React.useEffect(() => {
    hasMoreMessagesRef.current = hasMoreMessages;
  }, [hasMoreMessages]);
  
  React.useEffect(() => {
    loadingOlderMessagesRef.current = loadingOlderMessages;
  }, [loadingOlderMessages]);
  
  React.useEffect(() => {
    loadOlderMessagesRef.current = loadOlderMessages;
  }, [loadOlderMessages]);

  // Handle scroll detection for infinite scroll - combined with main scroll handler
  // This effect adds the "load older messages" check to the existing scroll handling
  useEffect(() => {
    const container = messagesContainerRef.current;
    if (!container) return;

    let lastLoadCheck = 0;
    const loadThrottleMs = 200; // Throttle load checks

    const handleScrollForLoad = () => {
      // Don't check during initial load
      if (isInitialLoad) return;
      
      const now = Date.now();
      if (now - lastLoadCheck < loadThrottleMs) return;
      lastLoadCheck = now;

      const scrollTop = container.scrollTop;

      // Check if near top (within 300px) for loading older messages
      if (scrollTop < 300) {
        console.log('[scroll] Near top', { 
          scrollTop, 
          hasMore: hasMoreMessagesRef.current, 
          loading: loadingOlderMessagesRef.current 
        });
        if (hasMoreMessagesRef.current && !loadingOlderMessagesRef.current) {
          console.log('[scroll] Triggering loadOlderMessages');
          loadOlderMessagesRef.current();
        }
      }
    };

    container.addEventListener('scroll', handleScrollForLoad, { passive: true });
    return () => {
      container.removeEventListener('scroll', handleScrollForLoad);
    };
  }, [isInitialLoad]); // Only depend on isInitialLoad, use refs for everything else

  const handleSubmit = (e) => {
    e.preventDefault();
    if (isRecording) return; // prevent sending while recording
    try { handleTypingStop(); } catch (_) { }
    sendMessage();
  };

  const formatElapsed = (ms) => {
    const totalSeconds = Math.floor(ms / 1000);
    const mm = String(Math.floor(totalSeconds / 60)).padStart(2, '0');
    const ss = String(totalSeconds % 60).padStart(2, '0');
    return `${mm}:${ss}`;
  };

  // Helper to force scroll to the very bottom
  const scrollToBottom = (behavior = 'smooth') => {
    // Don't scroll to bottom if we're loading older messages
    if (isLoadingOlderRef.current) return;
    try {
      const el = messagesContainerRef.current;
      // First attempt: scroll the anchor into view
      if (messagesEndRef.current) {
        messagesEndRef.current.scrollIntoView({ behavior, block: 'end' });
      }
      // Second attempt: directly set to absolute bottom
      if (el) {
        el.scrollTop = el.scrollHeight;
      }
      setHasNewMessageIndicator(false);

      // Robust retries to guarantee absolute bottom even after async layout (images, fonts)
      const ensureAbsoluteBottom = () => {
        if (!el) return;
        el.scrollTop = el.scrollHeight;
      };
      // Next frame
      requestAnimationFrame(ensureAbsoluteBottom);
      // Microtask-ish delay
      setTimeout(ensureAbsoluteBottom, 0);
      // Short delays for late content
      setTimeout(ensureAbsoluteBottom, 100);
      setTimeout(ensureAbsoluteBottom, 300);
    } catch (_) { }
  };

  const isEndInView = () => {
    try {
      const el = messagesContainerRef.current;
      const endEl = messagesEndRef.current;
      if (!el || !endEl) return true;
      const endOffset = endEl.offsetTop;
      const visibleBottom = el.scrollTop + el.clientHeight;
      return visibleBottom >= endOffset - 1;
    } catch (_) {
      return true;
    }
  };

  // When user is at bottom and messages change, mark them as seen
  useEffect(() => {
    if (!socket || !conversation?._id || !user) return;
    if (!isAtBottom) return;

    const currentUserId = user.id || user._id;
    const unseen = messages.filter(m => {
      if (!m || !m.sender) return false;
      const senderId = typeof m.sender === 'string' ? m.sender : (m.sender._id || m.sender.id);
      if (!senderId || senderId === currentUserId) return false;
      const delivery = Array.isArray(m.delivery) ? m.delivery : [];
      const entry = delivery.find(d => d.user?.toString() === currentUserId.toString());
      if (entry?.seenAt) return false;
      // Avoid re-sending seen for the same ids we already sent last time
      return !lastSeenMessageIds.includes(m._id);
    }).map(m => m._id);

    if (unseen.length > 0) {
      socket.emit('message_seen', { conversationId: conversation._id, messageIds: unseen });
      setLastSeenMessageIds(prev => [...new Set([...prev, ...unseen])]);
    }
  }, [messages, isAtBottom, socket, conversation, user, lastSeenMessageIds]);



  // Enhanced recording functions
  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          sampleRate: 44100,
        }
      });
      chunksRef.current = [];
      canceledRef.current = false;
      const mediaRecorder = new MediaRecorder(stream, {
        mimeType: 'audio/webm;codecs=opus'
      });
      recorderRef.current = mediaRecorder;

      mediaRecorder.ondataavailable = (e) => {
        if (e.data && e.data.size > 0) {
          chunksRef.current.push(e.data);
        }
      };

      mediaRecorder.onstop = async () => {
        const blob = new Blob(chunksRef.current, { type: 'audio/webm' });
        // Calculate actual recording duration from timer
        const recordedDuration = (Date.now() - recordStartRef.current) / 1000;
        // stop tracks
        stream.getTracks().forEach(t => t.stop());
        clearInterval(recordTimerRef.current);
        setIsRecording(false);
        setRecordElapsed('00:00');
        setRecordProgress(0);

        if (!canceledRef.current && blob.size > 0) {
          previewBlobRef.current = blob;
          const url = URL.createObjectURL(blob);
          setPreviewUrl(url);
          setPreviewCurrentTime(0);
          // Set initial duration from recording time (will be updated when audio loads)
          setPreviewDuration(recordedDuration);
          setPreviewProgress(0);
        }
      };

      mediaRecorder.start(100);
      setIsRecording(true);
      recordStartRef.current = Date.now();
      setRecordElapsed('00:00');
      setRecordProgress(0);

      recordTimerRef.current = setInterval(() => {
        const elapsed = Date.now() - recordStartRef.current;
        setRecordElapsed(formatElapsed(elapsed));
        setRecordProgress((elapsed / MAX_RECORD_TIME) * 100);

        // Auto-stop at max time
        if (elapsed >= MAX_RECORD_TIME) {
          stopRecording();
        }
      }, 100);
    } catch (err) {
      console.error('Microphone access error:', err);
      console.warn('Microphone access denied or unavailable');
    }
  };

  const stopRecording = () => {
    try {
      if (recorderRef.current && recorderRef.current.state !== 'inactive') {
        recorderRef.current.stop();
      }
    } catch (_) { }
  };

  const cancelRecording = () => {
    canceledRef.current = true;
    stopRecording();
  };

  // Enhanced preview playback helpers
  useEffect(() => {
    if (previewUrl && previewAudioRef.current) {
      const audio = previewAudioRef.current;

      const onLoaded = () => {
        const audioDuration = audio.duration || 0;
        // Only update if we get a valid duration from the audio element
        if (audioDuration > 0 && isFinite(audioDuration)) {
          setPreviewDuration(audioDuration);
        }
        setPreviewProgress(0);
      };

      const onEnded = () => {
        setPreviewIsPlaying(false);
        setPreviewCurrentTime(0);
        setPreviewProgress(0);
      };

      const onTimeUpdate = () => {
        const currentTime = audio.currentTime || 0;
        const duration = audio.duration || 1;
        setPreviewCurrentTime(currentTime);
        setPreviewProgress((currentTime / duration) * 100);
      };

      const onPlay = () => {
        setPreviewIsPlaying(true);
        // Start high-frequency updates for smooth progress
        if (previewIntervalRef.current) clearInterval(previewIntervalRef.current);
        previewIntervalRef.current = setInterval(() => {
          if (previewAudioRef.current) {
            const current = previewAudioRef.current.currentTime || 0;
            const dur = previewAudioRef.current.duration || 1;
            setPreviewCurrentTime(current);
            setPreviewProgress((current / dur) * 100);
          }
        }, 50); // Update every 50ms for smooth progress
      };

      const onPause = () => {
        setPreviewIsPlaying(false);
        if (previewIntervalRef.current) {
          clearInterval(previewIntervalRef.current);
          previewIntervalRef.current = null;
        }
      };

      audio.addEventListener('loadedmetadata', onLoaded);
      audio.addEventListener('ended', onEnded);
      audio.addEventListener('timeupdate', onTimeUpdate);
      audio.addEventListener('play', onPlay);
      audio.addEventListener('pause', onPause);

      return () => {
        audio.removeEventListener('loadedmetadata', onLoaded);
        audio.removeEventListener('ended', onEnded);
        audio.removeEventListener('timeupdate', onTimeUpdate);
        audio.removeEventListener('play', onPlay);
        audio.removeEventListener('pause', onPause);

        if (previewIntervalRef.current) {
          clearInterval(previewIntervalRef.current);
          previewIntervalRef.current = null;
        }
      };
    }
  }, [previewUrl]);

  const togglePreviewPlay = () => {
    const audio = previewAudioRef.current;
    if (!audio) return;

    if (previewIsPlaying) {
      audio.pause();
      setPreviewIsPlaying(false);
    } else {
      audio.play()
        .then(() => setPreviewIsPlaying(true))
        .catch(err => {
          console.error('Playback failed:', err);
          setPreviewIsPlaying(false);
        });
    }
  };

  const seekPreview = (e) => {
    const audio = previewAudioRef.current;
    if (!audio || !previewDuration) return;

    const rect = e.currentTarget.getBoundingClientRect();
    const percent = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    const newTime = percent * previewDuration;

    audio.currentTime = newTime;
    setPreviewCurrentTime(newTime);
    setPreviewProgress(percent * 100);

    // Force immediate update
    if (previewIntervalRef.current) {
      clearInterval(previewIntervalRef.current);
      previewIntervalRef.current = setInterval(() => {
        if (previewAudioRef.current) {
          const current = previewAudioRef.current.currentTime || 0;
          const dur = previewAudioRef.current.duration || 1;
          setPreviewCurrentTime(current);
          setPreviewProgress((current / dur) * 100);
        }
      }, 50);
    }
  };

  const sendPreview = async () => {
    if (!previewBlobRef.current || !conversation?._id) return;
    
    // Capture duration before sending (use preview duration or audio element duration)
    const audioDuration = previewAudioRef.current?.duration;
    const finalDuration = (previewDuration > 0 && isFinite(previewDuration)) 
      ? previewDuration 
      : (audioDuration > 0 && isFinite(audioDuration) ? audioDuration : 0);
    
    try {
      const file = new File([previewBlobRef.current], `voice-message-${Date.now()}.webm`, {
        type: previewBlobRef.current.type || 'audio/webm'
      });
      const formData = new FormData();
      formData.append('file', file);
      formData.append('conversationId', conversation._id);
      // Include duration in form data for backend to store
      if (finalDuration > 0) {
        formData.append('duration', finalDuration.toString());
      }
      const response = await api.post('/upload/messages', formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      const message = response.data;
      if (message?.attachment?.fileType === 'audio') {
        // Set initial duration for immediate display
        message.attachment.initialDuration = finalDuration;
        message.attachment.initialCurrentTime = 0;
      }
      // Socket will broadcast the message, but add it here as fallback
      // The new_message handler has duplicate prevention
      setMessages(prev => {
        const messageId = message._id || message.id;
        if (!messageId) return [...prev, { ...message, animate: true }];
        // Check if message already exists (from socket)
        const exists = prev.some(m => {
          const mId = m._id || m.id;
          return mId && mId.toString() === messageId.toString();
        });
        if (exists) return prev;
        return [...prev, { ...message, animate: true }];
      });
      updateConversationsList(conversation._id, message);
      scrollToBottom('auto');
      discardPreview();
    } catch (err) {
      console.error('Voice upload failed:', err);
      console.warn('Failed to upload voice message');
    }
  };

  const handleDeleteChat = async () => {
    try {
      if (!conversation?._id) return;
      await api.delete(`/conversations/${conversation._id}`);
      setConversations(prev => prev.filter(c => c._id !== conversation._id));
      setConversation(null);
      setSelectedUser(null);
      setMessages([]);
      setDetailsOpen(false);
      setDeleteChatDialogOpen(false);
    } catch (e) {
      console.error('Failed to delete chat', e);
      console.warn(e?.response?.data?.message || 'Failed to delete chat');
    }
  };

  const discardPreview = () => {
    try {
      if (previewAudioRef.current) {
        previewAudioRef.current.pause();
      }
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    } catch (_) { }
    setPreviewUrl(null);
    setPreviewIsPlaying(false);
    setPreviewCurrentTime(0);
    setPreviewDuration(0);
    setPreviewProgress(0);
    previewBlobRef.current = null;
  };

  const handleKickMember = async (memberId) => {
    if (!memberId || !conversation?._id) return;
    try {
      setRemovingMemberIds(prev => {
        const s = new Set(prev);
        s.add(memberId);
        return s;
      });
      const updated = await removeGroupMemberApi(conversation._id, memberId);
      setGroupDetails(updated);
      setGroupMembers(updated?.participants || []);
      setSelectedGroup(prev => prev ? { ...prev, participants: updated?.participants || [] } : prev);
    } catch (e) {
      console.error('Failed to remove member', e);
      const errorMsg = e?.response?.data?.message || e?.message || 'Failed to remove member';
      alert(errorMsg);
    } finally {
      setRemovingMemberIds(prev => {
        const s = new Set(prev);
        s.delete(memberId);
        return s;
      });
    }
  };

  const handleMakeAdmin = async (memberId) => {
    if (!memberId || !conversation?._id) return;
    try {
      setMakingAdminIds(prev => {
        const s = new Set(prev);
        s.add(memberId);
        return s;
      });
      const updated = await addGroupAdminApi(conversation._id, memberId);
      setGroupDetails(updated);
      setGroupMembers(updated?.participants || []);
      setSelectedGroup(prev => prev ? { ...prev, participants: updated?.participants || [] } : prev);
    } catch (e) {
      console.error('Failed to add admin', e);
      const errorMsg = e?.response?.data?.message || e?.message || 'Failed to make admin';
      alert(errorMsg);
    } finally {
      setMakingAdminIds(prev => {
        const s = new Set(prev);
        s.delete(memberId);
        return s;
      });
    }
  };

  const handleRemoveAdmin = async (memberId) => {
    if (!memberId || !conversation?._id) return;
    try {
      setRemovingAdminIds(prev => {
        const s = new Set(prev);
        s.add(memberId);
        return s;
      });
      const updated = await removeGroupAdminApi(conversation._id, memberId);
      setGroupDetails(updated);
      setGroupMembers(updated?.participants || []);
      setSelectedGroup(prev => prev ? { ...prev, participants: updated?.participants || [] } : prev);
    } catch (e) {
      console.error('Failed to remove admin', e);
      const errorMsg = e?.response?.data?.message || e?.message || 'Failed to remove admin';
      alert(errorMsg);
    } finally {
      setRemovingAdminIds(prev => {
        const s = new Set(prev);
        s.delete(memberId);
        return s;
      });
    }
  };

  // Check if current user is an admin
  const isCurrentUserAdmin = () => {
    if (!conversation?.isGroup || !user?._id || !groupDetails) return false;
    const userId = user._id.toString();
    const groupAdminId = groupDetails.groupAdmin?._id?.toString() || groupDetails.groupAdmin?.toString();
    const isOwner = groupAdminId === userId;
    const isCoAdmin = Array.isArray(groupDetails.groupAdmins) &&
      groupDetails.groupAdmins.some(a => {
        const adminId = a?._id?.toString() || a?.toString();
        return adminId === userId;
      });
    return isOwner || isCoAdmin;
  };

  const isCurrentUserOwner = () => {
    if (!groupDetails || !user?._id) return false;
    const userId = user._id.toString();
    const groupAdminId = groupDetails.groupAdmin?._id?.toString() || groupDetails.groupAdmin?.toString();
    return groupAdminId === userId;
  };

  // Check if a member is an admin
  const isMemberAdmin = (memberId) => {
    if (!groupDetails || !memberId) return false;
    const mid = memberId.toString();
    const groupAdminId = groupDetails.groupAdmin?._id?.toString() || groupDetails.groupAdmin?.toString();
    const isOwner = groupAdminId === mid;
    const isCoAdmin = Array.isArray(groupDetails.groupAdmins) &&
      groupDetails.groupAdmins.some(a => {
        const adminId = a?._id?.toString() || a?.toString();
        return adminId === mid;
      });
    return isOwner || isCoAdmin;
  };


  return (
    <div className="h-screen flex bg-background overflow-hidden">
      {/* Tier Up Celebration Modal - Full Page */}
      <TierUpCelebration
        isOpen={tierCelebration.isOpen}
        onClose={() => setTierCelebration(prev => ({ ...prev, isOpen: false }))}
        newTier={tierCelebration.newTier}
        friendsCount={tierCelebration.friendsCount}
        wonDecorations={tierCelebration.wonDecorations || []}
      />

      {/* Tier Down Modal - Full Page */}
      <TierDownModal
        isOpen={tierDownModal.isOpen}
        onClose={() => setTierDownModal(prev => ({ ...prev, isOpen: false }))}
        lostTier={tierDownModal.lostTier}
        lostDecorations={tierDownModal.lostDecorations || []}
      />

      {/* Mobile Sidebar Overlay */}
      {isMobileSidebarOpen && (
        <div
          className="fixed inset-0 bg-black bg-opacity-50 z-40 lg:hidden"
          onClick={() => {
            setIsMobileSidebarOpen(false);
          }}
          aria-hidden="true"
        />
      )}

      <div className="hidden lg:flex flex-col items-center justify-between w-14 border-r border-border bg-card">
        <TooltipProvider>
          <div className="flex flex-col items-center gap-4 pt-4">
            {/* Chats icon */}
            <Tooltip>
              <TooltipTrigger asChild>
                <button
                  type="button"
                  onClick={() => {
                    // Only set loading if state is actually changing (tab or showArchived)
                    const isAlreadyActive = activeTab === 'conversations' && showArchived === false;
                    if (!isAlreadyActive) {
                      setSidebarLoading(true);
                    }
                    setActiveTab('conversations');
                    setShowArchived(false);
                    setIsMobileSidebarOpen(true);
                    setViewingUserProfile(null);
                    navigate('/chat/conversations');
                  }}
                  aria-label={t('nav.chats')}
                  className={`relative flex items-center justify-center w-10 h-10 rounded-full cursor-pointer hover:bg-accent/60 transition-colors ${isChatsActive ? 'text-primary' : 'text-muted-foreground'}`}
                >
                  {isChatsActive && (
                    <motion.div
                      layoutId="sidebar-indicator"
                      className="absolute start-[-10px] w-1.5 h-6 bg-primary rounded-e-full"
                      style={{ boxShadow: '0 0 8px var(--primary)' }}
                      transition={{ type: "spring", stiffness: 300, damping: 30 }}
                    />
                  )}
                  <MessageSquare className="h-5 w-5" />
                </button>
              </TooltipTrigger>
              <TooltipContent side="right">
                {t('nav.chats')}
              </TooltipContent>
            </Tooltip>
            <Tooltip>
              <TooltipTrigger asChild>
                <button
                  type="button"
                  onClick={() => {
                    setActiveTab('users');
                    setShowArchived(false);
                    setIsMobileSidebarOpen(true);
                    navigate('/chat/users');
                  }}
                  aria-label={t('nav.users')}
                  className={`relative flex items-center justify-center w-10 h-10 rounded-full cursor-pointer hover:bg-accent/60 transition-colors ${isUsersActive ? 'text-primary' : 'text-muted-foreground'}`}
                >
                  {isUsersActive && (
                    <motion.div
                      layoutId="sidebar-indicator"
                      className="absolute start-[-10px] w-1.5 h-6 bg-primary rounded-e-full"
                      style={{ boxShadow: '0 0 8px var(--primary)' }}
                      transition={{ type: "spring", stiffness: 300, damping: 30 }}
                    />
                  )}
                  <Users className="h-5 w-5" />
                </button>
              </TooltipTrigger>
              <TooltipContent side="right">
                {t('nav.users')}
              </TooltipContent>
            </Tooltip>

            <Tooltip>
              <TooltipTrigger asChild>
                <button
                  type="button"
                  onClick={() => {
                    setActiveTab('friends');
                    setShowArchived(false);
                    setIsMobileSidebarOpen(true);
                    navigate('/chat/friends');
                  }}
                  aria-label={t('nav.friends')}
                  className={`relative flex items-center justify-center w-10 h-10 rounded-full cursor-pointer hover:bg-accent/60 transition-colors ${isFriendsActive ? 'text-primary' : 'text-muted-foreground'}`}
                >
                  {isFriendsActive && (
                    <motion.div
                      layoutId="sidebar-indicator"
                      className="absolute start-[-10px] w-1.5 h-6 bg-primary rounded-e-full"
                      style={{ boxShadow: '0 0 8px var(--primary)' }}
                      transition={{ type: "spring", stiffness: 300, damping: 30 }}
                    />
                  )}
                  <UserPlus className="h-5 w-5" />
                </button>
              </TooltipTrigger>
              <TooltipContent side="right">
                {t('nav.friends')}
              </TooltipContent>
            </Tooltip>

            {user?.role === 'admin' && (
              <Tooltip>
                <TooltipTrigger asChild>
                  <button
                    type="button"
                    onClick={() => {
                      navigate('/admin');
                    }}
                    aria-label={t('admin.title')}
                    className={`relative flex items-center justify-center w-10 h-10 rounded-full cursor-pointer hover:bg-accent/60 transition-colors ${isAdminActive ? 'text-primary' : 'text-muted-foreground'}`}
                  >
                    {isAdminActive && (
                      <motion.div
                        layoutId="sidebar-indicator"
                        className="absolute start-[-10px] w-1.5 h-6 bg-primary rounded-e-full"
                        style={{ boxShadow: '0 0 8px var(--primary)' }}
                        transition={{ type: "spring", stiffness: 300, damping: 30 }}
                      />
                    )}
                    <Crown className="h-5 w-5" />
                  </button>
                </TooltipTrigger>
                <TooltipContent side="right">
                  {t('admin.title')}
                </TooltipContent>
              </Tooltip>
            )}

            <Tooltip>
              <TooltipTrigger asChild>
                <button
                  type="button"
                  onClick={() => {
                    setSettingsOpen(true);
                    navigate('/chat/settings');
                  }}
                  aria-label={t('nav.settings')}
                  className={`relative flex items-center justify-center w-10 h-10 rounded-full cursor-pointer hover:bg-accent/60 transition-colors ${isSettingsActive ? 'text-primary' : 'text-muted-foreground'}`}
                >
                  {isSettingsActive && (
                    <motion.div
                      layoutId="sidebar-indicator"
                      className="absolute start-[-10px] w-1.5 h-6 bg-primary rounded-e-full"
                      style={{ boxShadow: '0 0 8px var(--primary)' }}
                      transition={{ type: "spring", stiffness: 300, damping: 30 }}
                    />
                  )}
                  <Settings className="h-5 w-5" />
                </button>
              </TooltipTrigger>
              <TooltipContent side="right">
                {t('nav.settings')}
              </TooltipContent>
            </Tooltip>
          </div>

          {/* Bottom docked profile picture */}
          <div className="flex flex-col items-center gap-4 pb-4">
            <Tooltip>
              <TooltipTrigger asChild>
                <button
                  type="button"
                  onClick={() => {
                    setActiveTab('profile');
                    setShowArchived(false);
                    setIsMobileSidebarOpen(false);
                    setViewingUserProfile(null);
                    navigate('/chat/profile');
                  }}
                  className={`relative w-10 h-10 rounded-full cursor-pointer overflow-visible border flex items-center justify-center bg-muted text-foreground ${activeTab === 'profile' && !viewingUserProfile ? 'ring-2 ring-primary border-transparent' : 'border-border'}`}
                  aria-label={t('nav.profile')}
                >
                  {/* Avatar Decoration */}
                  <AvatarDecoration decorationId={avatarDecoration} size="sm" />

                  {activeTab === 'profile' && !viewingUserProfile && (
                    <motion.div
                      layoutId="sidebar-indicator"
                      className="absolute start-[-10px] w-1.5 h-6 bg-primary rounded-e-full"
                      style={{ boxShadow: '0 0 8px var(--primary)' }}
                      transition={{ type: "spring", stiffness: 300, damping: 30 }}
                    />
                  )}
                  {/* Avatar image - scaled up when decoration is active */}
                  <div className="absolute inset-0 rounded-full overflow-hidden" style={avatarDecoration ? { transform: 'scale(1.15.5)' } : undefined}>
                    {user?.profilePic ? (
                      <img
                        src={toAbsoluteUrl(user.profilePic)}
                        alt={user.username || t('nav.profile')}
                        className="w-full h-full object-cover"
                        onError={(e) => {
                          e.currentTarget.style.display = 'none';
                        }}
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center">
                        <span className={`text-sm font-semibold ${isProfileActive ? 'text-primary' : ''}`}>
                          {(user?.username?.[0] || 'U').toUpperCase()}
                        </span>
                      </div>
                    )}
                  </div>
                </button>
              </TooltipTrigger>
              <TooltipContent side="right">
                {t('nav.profile')}
              </TooltipContent>
            </Tooltip>
          </div>
        </TooltipProvider>
      </div>

      {/* Mobile bottom bar (left sidebar actions on mobile) */}
      {(!conversation || isMobileSidebarOpen) && (
        <div className="lg:hidden fixed bottom-0 inset-x-0 z-60 border-t border-border bg-card/95 supports-backdrop-filter:bg-card/80 backdrop-blur">
          <TooltipProvider>
            <div className="flex items-center justify-around py-2">
              <Tooltip>
                <TooltipTrigger asChild>
                  <button
                    type="button"
                    onClick={() => {
                      // Only set loading if state is actually changing (tab or showArchived)
                      const isAlreadyActive = activeTab === 'conversations' && showArchived === false;
                      if (!isAlreadyActive) {
                        setSidebarLoading(true);
                      }
                      setActiveTab('conversations');
                      setShowArchived(false);
                      setIsMobileSidebarOpen(true);
                      setViewingUserProfile(null);
                      navigate('/chat/conversations');
                    }}
                    aria-label={t('nav.chats')}
                    className={`relative flex items-center justify-center w-10 h-10 rounded-full cursor-pointer hover:bg-accent/60 transition-colors ${isChatsActive ? 'text-primary' : 'text-muted-foreground'}`}
                  >
                    {isChatsActive && (
                      <motion.div
                        layoutId="mobile-indicator"
                        className="absolute bottom-[-8px] w-10 h-1.5 bg-primary rounded-t-full"
                        style={{ boxShadow: '0 0 8px var(--primary)' }}
                        transition={{ type: "spring", stiffness: 300, damping: 30 }}
                      />
                    )}
                    <MessageSquare className="h-5 w-5" />
                  </button>
                </TooltipTrigger>
                <TooltipContent side="top">{t('nav.chats')}</TooltipContent>
              </Tooltip>

              <Tooltip>
                <TooltipTrigger asChild>
                  <button
                    type="button"
                    onClick={() => {
                      setActiveTab('users');
                      setShowArchived(false);
                      setIsMobileSidebarOpen(true);
                      navigate('/chat/users');
                    }}
                    aria-label={t('nav.users')}
                    className={`relative flex items-center justify-center w-10 h-10 rounded-full cursor-pointer hover:bg-accent/60 transition-colors ${isUsersActive ? 'text-primary' : 'text-muted-foreground'}`}
                  >
                    {isUsersActive && (
                      <motion.div
                        layoutId="mobile-indicator"
                        className="absolute bottom-[-8px] w-10 h-1.5 bg-primary rounded-t-full"
                        style={{ boxShadow: '0 0 8px var(--primary)' }}
                        transition={{ type: "spring", stiffness: 300, damping: 30 }}
                      />
                    )}
                    <Users className="h-5 w-5" />
                  </button>
                </TooltipTrigger>
                <TooltipContent side="top">{t('nav.users')}</TooltipContent>
              </Tooltip>

              <Tooltip>
                <TooltipTrigger asChild>
                  <button
                    type="button"
                    onClick={() => {
                      setActiveTab('friends');
                      setShowArchived(false);
                      setIsMobileSidebarOpen(true);
                      navigate('/chat/friends');
                    }}
                    aria-label={t('nav.friends')}
                    className={`relative flex items-center justify-center w-10 h-10 rounded-full cursor-pointer hover:bg-accent/60 transition-colors ${isFriendsActive ? 'text-primary' : 'text-muted-foreground'}`}
                  >
                    {isFriendsActive && (
                      <motion.div
                        layoutId="mobile-indicator"
                        className="absolute bottom-[-8px] w-10 h-1.5 bg-primary rounded-t-full"
                        style={{ boxShadow: '0 0 8px var(--primary)' }}
                        transition={{ type: "spring", stiffness: 300, damping: 30 }}
                      />
                    )}
                    <UserPlus className="h-5 w-5" />
                  </button>
                </TooltipTrigger>
                <TooltipContent side="top">{t('nav.friends')}</TooltipContent>
              </Tooltip>

              {user?.role === 'admin' && (
                <Tooltip>
                  <TooltipTrigger asChild>
                    <button
                      type="button"
                      onClick={() => navigate('/admin')}
                      aria-label={t('admin.title')}
                      className={`relative flex items-center justify-center w-10 h-10 rounded-full hover:bg-accent/60 transition-colors ${isAdminActive ? 'text-primary' : 'text-muted-foreground'}`}
                    >
                      {isAdminActive && (
                        <motion.div
                          layoutId="mobile-indicator"
                          className="absolute bottom-[-8px] w-10 h-1.5 bg-primary rounded-t-full"
                          style={{ boxShadow: '0 0 8px var(--primary)' }}
                          transition={{ type: "spring", stiffness: 300, damping: 30 }}
                        />
                      )}
                      <Crown className="h-5 w-5" />
                    </button>
                  </TooltipTrigger>
                  <TooltipContent side="top">{t('admin.title')}</TooltipContent>
                </Tooltip>
              )}

              <Tooltip>
                <TooltipTrigger asChild>
                  <button
                    type="button"
                    onClick={() => {
                      setSettingsOpen(true);
                      navigate('/chat/settings');
                    }}
                    aria-label={t('nav.settings')}
                    className={`relative flex items-center justify-center w-10 h-10 rounded-full cursor-pointer hover:bg-accent/60 transition-colors ${isSettingsActive ? 'text-primary' : 'text-muted-foreground'}`}
                  >
                    {isSettingsActive && (
                      <motion.div
                        layoutId="mobile-indicator"
                        className="absolute bottom-[-8px] w-10 h-1.5 bg-primary rounded-t-full"
                        style={{ boxShadow: '0 0 8px var(--primary)' }}
                        transition={{ type: "spring", stiffness: 300, damping: 30 }}
                      />
                    )}
                    <Settings className="h-5 w-5" />
                  </button>
                </TooltipTrigger>
                <TooltipContent side="top">{t('nav.settings')}</TooltipContent>
              </Tooltip>

              <Tooltip>
                <TooltipTrigger asChild>
                  <button
                    type="button"
                    onClick={() => {
                      setActiveTab('profile');
                      setShowArchived(false);
                      setIsMobileSidebarOpen(false);
                      setViewingUserProfile(null);
                      navigate('/chat/profile');
                    }}
                    aria-label={t('nav.profile')}
                    className={`relative flex items-center justify-center w-10 h-10 rounded-full cursor-pointer overflow-visible border bg-muted text-foreground ${activeTab === 'profile' && !viewingUserProfile ? 'ring-2 ring-primary border-transparent' : 'border-border'}`}
                  >
                    {/* Avatar Decoration */}
                    <AvatarDecoration decorationId={avatarDecoration} size="sm" />

                    {activeTab === 'profile' && !viewingUserProfile && (
                      <motion.div
                        layoutId="mobile-indicator"
                        className="absolute bottom-[-8px] w-10 h-1.5 bg-primary rounded-t-full"
                        style={{ boxShadow: '0 0 8px var(--primary)' }}
                        transition={{ type: "spring", stiffness: 300, damping: 30 }}
                      />
                    )}
                    {/* Avatar image - scaled up when decoration is active */}
                    <div className="absolute inset-0 rounded-full overflow-hidden flex items-center justify-center" style={avatarDecoration ? { transform: 'scale(1.15.5)' } : undefined}>
                      {user?.profilePic ? (
                        <img
                          src={toAbsoluteUrl(user.profilePic)}
                          alt={user.username || t('nav.profile')}
                          className="w-7 h-7 rounded-full object-cover"
                          onError={(e) => {
                            e.currentTarget.style.display = 'none';
                          }}
                        />
                      ) : (
                        <span className={`text-sm font-semibold ${isProfileActive ? 'text-primary' : ''}`}>
                          {(user?.username?.[0] || 'U').toUpperCase()}
                        </span>
                      )}
                    </div>
                  </button>
                </TooltipTrigger>
                <TooltipContent side="top">{t('nav.profile')}</TooltipContent>
              </Tooltip>
            </div>
          </TooltipProvider>
        </div>
      )}

      {/* Sidebar with Tabs */}
      <div className={`
        w-full sm:w-80 md:w-96 lg:w-[24rem] xl:w-[26rem] 2xl:w-[28rem] border-r border-border bg-card flex flex-col h-full shadow-lg transform transition-transform duration-300 ease-in-out z-50
        lg:translate-x-0 lg:static lg:z-auto
        ${isMobileSidebarOpen ? 'translate-x-0 fixed inset-y-0 left-0' : '-translate-x-full fixed sm:translate-x-0'}
      `}>
        {/* Content based on active tab */}
        <div className="flex-1 overflow-hidden" id="app-content">
          <Suspense
            fallback={
              <div className="w-full h-full flex items-center justify-center text-muted-foreground">
                <div className="text-center">
                  <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-primary mx-auto mb-2"></div>
                  {t('common.loading')}
                </div>
              </div>
            }
          >
            {activeTab === 'conversations' || activeTab === 'profile' ? (
              <ConversationsList
                onSelectConversation={handleSelectConversation}
                currentUser={user}
                activeConversation={conversation}
                conversations={conversations}
                onOpenArchived={() => {
                  setShowArchived(true);
                  navigate('/chat/archived');
                }}
                showArchived={showArchived}
                onBackToChats={() => {
                  setShowArchived(false);
                  navigate('/chat/conversations');
                }}
                hasArchived={hasArchived}
                typingUsers={typingUsers}
                loading={sidebarLoading}
              />
            ) : activeTab === 'friends' ? (
              <FriendsList
                onSelectUser={handleViewUserProfile}
                currentUser={user}
                onTierUp={async (newTier, newFriendsCount) => {
                  const userId = user?.id || user?._id;
                  if (userId) {
                    const currentUnlocked = unlockedDecorationsRef.current || [];
                    const alreadyUnlocked = currentUnlocked.flat();
                    const wonDecorations = getDecorationsForTier(userId, newTier, alreadyUnlocked);
                    
                    // Immediately update ref to prevent race conditions
                    const newUnlockedDecorations = [...currentUnlocked];
                    while (newUnlockedDecorations.length < newTier) {
                      newUnlockedDecorations.push([]);
                    }
                    newUnlockedDecorations[newTier - 1] = wonDecorations;
                    unlockedDecorationsRef.current = newUnlockedDecorations;
                    setUnlockedDecorations(newUnlockedDecorations);
                    
                    // Save to backend
                    unlockDecorationsForTier(newTier, wonDecorations).catch(console.error);
                    
                    setTierCelebration({ isOpen: true, newTier, friendsCount: newFriendsCount, wonDecorations });
                  }
                }}
                onFriendRemoved={async (newCount) => {
                  const oldTier = Math.min(friendsCount + 1, 9);
                  const newTier = Math.min(newCount + 1, 9);
                  setFriendsCount(newCount);
                  
                  // If tier decreased, lock decorations
                  if (newTier < oldTier && oldTier <= 9) {
                    try {
                      const result = await lockDecorationsForTier(oldTier);
                      setUnlockedDecorations(result.unlockedDecorations || []);
                      if (result.lockedDecorations?.length > 0) {
                        setTierDownModal({ isOpen: true, lostTier: newTier, lostDecorations: result.lockedDecorations });
                      }
                      // Update avatar if it was locked
                      if (result.avatarDecoration !== undefined) {
                        setAvatarDecoration(result.avatarDecoration);
                      }
                    } catch (e) { console.error(e); }
                  }
                }}
              />
            ) : (
              <UsersList
                onSelectUser={handleViewUserProfile}
                currentUser={user}
                archivedUserIds={archivedUserIds}
              />
            )}
          </Suspense>
        </div>
      </div>

      {/* Settings SlideOver */}
      <SettingsPanel
        open={settingsOpen}
        onClose={() => {
          setSettingsOpen(false);
          navigate('/chat/conversations');
        }}
        currentTheme={currentTheme}
        onThemeChange={handleThemeChange}
        user={user}
        onLogout={() => {
          logout();
        }}
        onUnblockUser={(updatedBlockedUsers) => {
          setBlockedUsers(updatedBlockedUsers);
        }}
      />

      {/* Decoration Picker Modal */}
      <Suspense fallback={null}>
        <DecorationPicker
          open={showDecorationPicker}
          onOpenChange={setShowDecorationPicker}
          currentDecoration={avatarDecoration}
          onSelect={async (decoration) => {
            setAvatarDecoration(decoration);
            try {
              await updateAvatarDecoration(decoration);
              updateProfile({ avatarDecoration: decoration });
            } catch (error) {
              console.error('Failed to save decoration:', error);
            }
          }}
          userProfilePic={user?.profilePic}
          username={user?.username}
          userRole={user?.role}
          unlockedDecorations={unlockedDecorations}
        />
      </Suspense>

      {/* Song Picker Modal */}
      <Suspense fallback={null}>
        <SongPicker
          open={showSongPicker}
          onOpenChange={setShowSongPicker}
          currentSong={profileSong}
          onSelect={async (song) => {
            console.log('🎵 Song selected:', song);
            setProfileSong(song);
            try {
              const result = await updateProfileSong(song);
              console.log('🎵 Song saved to backend:', result);
              updateProfile({ profileSong: song });
            } catch (error) {
              console.error('Failed to save profile song:', error);
            }
          }}
        />
      </Suspense>

      {/* Main Chat Area */}
      <div className="flex-1 flex flex-col min-w-0" aria-hidden={settingsOpen || detailsOpen ? true : undefined}>
        {viewingUserProfile ? (
          <UserProfileView
            user={viewingUserProfile}
            onBack={handleCloseUserProfile}
            onStartChat={handleStartChatFromProfile}
            friendshipStatus={viewingUserFriendStatus}
            onAddFriend={handleAddFriendFromProfile}
            onCancelRequest={handleCancelRequestFromProfile}
            friendActionLoading={viewingUserFriendLoading}
          />
        ) : activeTab === 'profile' ? (
          <ProfileView
            user={user}
            isProfileEditing={isProfileEditing}
            setIsProfileEditing={setIsProfileEditing}
            profileLoading={profileLoading}
            profileData={profileData}
            profileEditData={profileEditData}
            setProfileEditData={setProfileEditData}
            handleProfileSave={handleProfileSave}
            handleProfileCancel={handleProfileCancel}
            friendsCount={friendsCount}
            avatarDecoration={avatarDecoration}
            showProfilePicUpload={showProfilePicUpload}
            setShowProfilePicUpload={setShowProfilePicUpload}
            setShowDecorationPicker={setShowDecorationPicker}
            setShowSongPicker={setShowSongPicker}
            profileSong={profileSong}
            setIsMobileSidebarOpen={setIsMobileSidebarOpen}
          />
        ) : (
          /* Chat View */
          <>
            <header className="border-b border-border bg-card p-3 sm:p-4 shadow-sm">
              <div className="flex items-center justify-between">
                {/* Mobile Menu Button */}
                <button
                  onClick={() => {
                    setIsMobileSidebarOpen(true);
                  }}
                  className="lg:hidden p-2 rounded-md hover:bg-accent mr-2"
                >
                  <Menu className="h-5 w-5" />
                </button>

                {/* Selected chat info */}
                <div className="flex-1 min-w-0">
                  {selectedGroup ? (
                    <div className="flex items-center gap-3 sm:gap-4 min-w-0">
                      {selectedGroup.photo ? (
                        <img
                          src={toAbsoluteUrl(selectedGroup.photo)}
                          alt={`${selectedGroup.name} avatar`}
                          className="w-10 h-10 sm:w-12 sm:h-12 rounded-full object-cover border border-border"
                          onError={(e) => { e.currentTarget.style.display = 'none'; }}
                        />
                      ) : (
                        <div
                          className="w-10 h-10 sm:w-12 sm:h-12 rounded-full flex items-center justify-center font-semibold text-sm sm:text-base border border-border/60 shadow-sm"
                          style={{ backgroundColor: 'oklch(var(--primary) / 0.12)', color: 'var(--primary)' }}
                          aria-label={`${selectedGroup.name} avatar`}
                        >
                          {(selectedGroup.name?.[0] || 'G').toUpperCase()}
                        </div>
                      )}
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <h1 className="text-base sm:text-lg font-semibold text-foreground truncate">{selectedGroup.name}</h1>
                          <span className="text-[10px] sm:text-xs border rounded px-1.5 py-0.5 text-muted-foreground border-border">Group</span>
                        </div>
                        <p className="text-xs text-muted-foreground mt-0.5 truncate">
                          {Array.isArray(selectedGroup.participants) ? `${selectedGroup.participants.length} members` : ''}
                        </p>
                      </div>
                    </div>
                  ) : selectedUser ? (
                    <button
                      onClick={() => handleViewUserProfile(selectedUser)}
                      className="flex items-center gap-3 sm:gap-4 min-w-0 hover:opacity-80 transition-opacity cursor-pointer text-left"
                    >
                      {selectedUser.profilePic ? (
                        <img
                          src={toAbsoluteUrl(selectedUser.profilePic)}
                          alt={`${selectedUser.username} avatar`}
                          className="w-10 h-10 sm:w-12 sm:h-12 rounded-full object-cover border border-border"
                          onError={(e) => { e.currentTarget.style.display = 'none'; }}
                        />
                      ) : (
                        <div
                          className="w-10 h-10 sm:w-12 sm:h-12 rounded-full flex items-center justify-center font-semibold text-sm sm:text-base border border-border/60 shadow-sm"
                          style={{ backgroundColor: 'oklch(var(--primary) / 0.12)', color: 'var(--primary)' }}
                          aria-label={`${selectedUser.username} initials avatar`}
                        >
                          {(selectedUser.username?.[0] || 'U').toUpperCase()}
                        </div>
                      )}
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <h1 className="text-base sm:text-lg font-semibold text-foreground truncate">{selectedUser.displayName || selectedUser.username}</h1>
                          <div className={`w-2 h-2 sm:w-3 sm:h-3 rounded-full status-${selectedUser.isOnline ? 'online' : 'offline'}`}></div>
                        </div>
                        <p className="text-xs text-muted-foreground mt-0.5 truncate flex items-center gap-1">
                          {connectionState === 'reconnecting' ? (
                            <span className="text-yellow-500 flex items-center gap-1">
                              <span className="w-1.5 h-1.5 rounded-full bg-yellow-500 animate-pulse"></span>
                              {t('chat.reconnecting') || 'Reconnecting...'}
                            </span>
                          ) : connectionState === 'connecting' ? (
                            <span className="text-blue-500 flex items-center gap-1">
                              <span className="w-1.5 h-1.5 rounded-full bg-blue-500 animate-pulse"></span>
                              {t('chat.connecting') || 'Connecting...'}
                            </span>
                          ) : !isConnected ? (
                            <span className="text-red-500 flex items-center gap-1">
                              <span className="w-1.5 h-1.5 rounded-full bg-red-500"></span>
                              {t('chat.offline') || 'Offline'}
                            </span>
                          ) : (
                            selectedUser.isOnline ? t('chat.online') : `${t('chat.lastSeen')}: ${formatLastSeen(selectedUser.lastSeen)}`
                          )}
                        </p>
                      </div>
                    </button>
                  ) : null}
                </div>

                <div className="ms-auto flex items-center gap-2">
                  {conversation && (
                    <Button
                      onClick={async () => {
                        // Ensure only one sidebar is open at a time
                        setIsMobileSidebarOpen(false);
                        setSettingsOpen(false);
                        setDetailsOpen(true);

                        const isGroup = conversation?.isGroup === true || !!conversation?.groupName;
                        if (isGroup && conversation?._id) {
                          try {
                            setGroupMembersLoading(true);
                            setGroupMembersError('');
                            const res = await api.get(`/groups/${conversation._id}`);
                            const data = res?.data || {};
                            const participants = data.participants || selectedGroup?.participants || [];
                            setGroupDetails(data);
                            setGroupMembers(participants);
                          } catch (e) {
                            setGroupMembersError('Failed to load members');
                            setGroupMembers([]);
                          } finally {
                            setGroupMembersLoading(false);
                          }
                        }
                      }}
                      variant="outline"
                      size="icon"
                      className="btn-interactive"
                      title="Conversation info"
                    >
                      <Info className="h-4 w-4" />
                    </Button>
                  )}
                </div>
              </div>
            </header>

            {/* Delete Chat Confirm Dialog */}
            <AlertDialog open={deleteChatDialogOpen} onOpenChange={setDeleteChatDialogOpen}>
              <AlertDialogContent className="z-[100]">
                <AlertDialogHeader>
                  <AlertDialogTitle>Delete chat</AlertDialogTitle>
                  <AlertDialogDescription>
                    This will permanently delete this conversation and all of its messages. This action cannot be undone.
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>Cancel</AlertDialogCancel>
                  <AlertDialogAction
                    className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                    onClick={handleDeleteChat}
                  >
                    Delete
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>

            {/* Messages Area */}
            <div className="relative flex-1">
              <div 
                ref={messagesContainerRef} 
                className="absolute inset-0 p-2 sm:p-4 px-2 sm:px-4 overflow-y-auto bg-background gradient-bg"
                onClick={() => setFocusedMessageId(null)}
                style={{ 
                  contain: 'strict',
                  overscrollBehavior: 'contain'
                }}
              >
                {!conversation ? (
                  <div className="flex flex-col items-center justify-center h-full text-center px-4">
                    <div className="w-16 h-16 sm:w-24 sm:h-24 bg-muted rounded-full flex items-center justify-center mb-4">
                      <MessageCircle className="h-6 w-6 sm:h-8 sm:w-8 text-muted-foreground" />
                    </div>
                    <h3 className="text-base sm:text-lg font-semibold text-foreground mb-2">{t('chat.noChatSelected')}</h3>
                    <p className="text-muted-foreground text-sm sm:text-base max-w-sm">
                      {t('chat.chooseChatFromSidebar')}
                    </p>
                  </div>
                ) : loading ? (
                  <div className="flex items-center justify-center h-full">
                    <div className="text-center">
                      <div className="animate-spin rounded-full h-6 w-6 sm:h-8 sm:w-8 border-b-2 border-primary mx-auto mb-2"></div>
                      <p className="text-muted-foreground text-sm sm:text-base">{t('chat.loadingMessages')}</p>
                    </div>
                  </div>
                ) : messages.length === 0 ? (
                  <div className="flex flex-col items-center justify-center h-full text-center px-4">
                    <div className="w-14 h-14 sm:w-20 sm:h-20 bg-primary/10 rounded-full flex items-center justify-center mb-4">
                      <Hand className="h-5 w-5 sm:h-6 sm:w-6 text-primary" />
                    </div>
                    <h3 className="text-base sm:text-lg font-semibold text-foreground mb-2">{t('chat.noMessagesYet')}</h3>
                    <p className="text-muted-foreground text-sm sm:text-base max-w-sm">
                      {t('chat.noMessagesStart')}
                    </p>
                  </div>
                ) : (
                  <div className="space-y-0.5">
                    {/* Top loader for older messages */}
                    {loadingOlderMessages && (
                      <div className="flex justify-center py-4" ref={messagesTopRef}>
                        <div className="flex items-center gap-2 text-muted-foreground">
                          <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-primary"></div>
                          <span className="text-xs sm:text-sm">{t('chat.loadingMessages')}</span>
                        </div>
                      </div>
                    )}

                    {messages.map((message, index) => {
                      if (!message || !message.sender) return null;

                      // Skip batched images that are not the first in the batch
                      // The first image (batchIndex === 0) renders the entire grid
                      const batchId = message.attachment?.batchId;
                      const batchIndex = message.attachment?.batchIndex;
                      if (batchId && batchIndex !== undefined && batchIndex > 0) {
                        return null;
                      }

                      // Check if this is a system message
                      const isSystemMessage = message.type === 'system';

                      // System messages are displayed centered
                      if (isSystemMessage) {
                        return (
                          <div
                            key={`message-${message._id}-${index}`}
                            className="flex justify-center my-2 content-visibility-auto"
                          >
                            <div className="px-3 py-1.5 rounded-full bg-muted/50 text-muted-foreground text-xs sm:text-sm text-center max-w-[80%]">
                              {message.content}
                            </div>
                          </div>
                        );
                      }

                      // Memoized ownership check
                      const currentUserId = user?.id || user?._id;
                      const senderId = typeof message.sender === 'string'
                        ? message.sender
                        : (message.sender?._id || message.sender?.id);
                      const messageIsOwned = currentUserId && senderId && senderId === currentUserId;

                      const isFileOnlyMessage = message.attachment && (!message.content || !message.content.trim());
                      const isImageOnlyMessage = isFileOnlyMessage && message.attachment?.fileType === 'image';
                      const isBatchImage = isImageOnlyMessage && message.attachment?.batchId && message.attachment?.batchTotal > 1;
                      const hasContent = message.content && message.content.trim();

                      const messageId = message._id || message.id;
                      const isDragging = draggingMessage === messageId;
                      const dragProgress = Math.min(dragOffset / dragThreshold, 1);

                      // Get sender info for avatar
                      const senderUser = typeof message.sender === 'object' ? message.sender : null;
                      
                      // Check if this is the last message in a consecutive group from the same sender
                      // Skip over batched images (batchIndex > 0) when finding the next visible message
                      let nextVisibleIndex = index + 1;
                      while (nextVisibleIndex < messages.length) {
                        const nextMsg = messages[nextVisibleIndex];
                        const nextBatchId = nextMsg?.attachment?.batchId;
                        const nextBatchIndex = nextMsg?.attachment?.batchIndex;
                        // Skip batched images that aren't the first in their batch
                        if (nextBatchId && nextBatchIndex !== undefined && nextBatchIndex > 0) {
                          nextVisibleIndex++;
                          continue;
                        }
                        break;
                      }
                      const nextMessage = messages[nextVisibleIndex];
                      const nextSenderId = nextMessage?.sender 
                        ? (typeof nextMessage.sender === 'string' ? nextMessage.sender : (nextMessage.sender?._id || nextMessage.sender?.id))
                        : null;
                      const isLastInGroup = !nextMessage || nextMessage.type === 'system' || nextSenderId !== senderId;
                      
                      return (
                        <div
                          key={`message-${message._id}-${index}`}
                          data-message-id={messageId}
                          className={`flex ${messageIsOwned ? 'justify-end' : 'justify-start'} group content-visibility-auto items-end gap-2 ${!messageIsOwned && isLastInGroup ? 'pb-3' : ''} overflow-visible`}
                        >
                          {/* Avatar placeholder for alignment when not showing avatar */}
                          {!messageIsOwned && !isLastInGroup && (
                            <div className="flex-shrink-0" style={{ width: '44px', height: '44px' }} />
                          )}
                          
                          {/* Avatar for other user's messages - only on last message of group */}
                          {!messageIsOwned && senderUser && isLastInGroup && (
                            <div 
                              className="relative flex-shrink-0 self-end flex items-center justify-center translate-y-2"
                              style={{ width: '44px', height: '44px' }}
                            >
                              {/* Avatar decoration - positioned absolutely over the avatar */}
                              {senderUser.avatarDecoration && (
                                <AvatarDecoration decorationId={senderUser.avatarDecoration} size="sm" />
                              )}
                              {/* Avatar image/initial */}
                              <div className="w-8 h-8 rounded-full overflow-hidden bg-gradient-to-br from-primary/20 to-primary/10 flex items-center justify-center">
                                {senderUser.profilePic ? (
                                  <img
                                    src={toAbsoluteUrl(senderUser.profilePic)}
                                    alt={senderUser.username || 'User'}
                                    className="w-full h-full object-cover"
                                    loading="lazy"
                                  />
                                ) : (
                                  <span className="text-xs font-semibold text-primary">
                                    {(senderUser.displayName?.charAt(0) || senderUser.username?.charAt(0) || 'U').toUpperCase()}
                                  </span>
                                )}
                              </div>
                            </div>
                          )}
                          
                          {/* Message column - contains message row and status */}
                          <div className={`flex flex-col ${messageIsOwned ? 'items-end' : 'items-start'}`}>
                            {/* Message row with options */}
                            <div className={`flex items-center gap-1 ${messageIsOwned ? 'flex-row' : 'flex-row-reverse'}`}>
                            {/* 3 dots menu - outside message bubble */}
                            <DropdownMenu>
                              <DropdownMenuTrigger asChild>
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  className="h-6 w-6 opacity-0 group-hover:opacity-100 transition-opacity text-muted-foreground hover:text-foreground hover:bg-muted/50"
                                  aria-label="Message options"
                                >
                                  <MoreVertical className="h-4 w-4" />
                                </Button>
                              </DropdownMenuTrigger>
                              <DropdownMenuContent align={messageIsOwned ? 'end' : 'start'} className="min-w-40 z-[200]">
                                {/* Copy - available for text messages */}
                                {!message.attachment && hasContent && (
                                  <DropdownMenuItem
                                    onClick={() => handleCopyMessage(message.content, message._id)}
                                    className="cursor-pointer flex items-center"
                                  >
                                    {copiedMessageId === message._id ? (
                                      <Check className="h-4 w-4 mr-2 text-green-600" />
                                    ) : (
                                      <CopyIcon className="h-4 w-4 mr-2" />
                                    )}
                                    {copiedMessageId === message._id ? t('chat.copied') : t('chat.copy')}
                                  </DropdownMenuItem>
                                )}

                                {/* Reply - available for all messages */}
                                <DropdownMenuItem
                                  onClick={() => {
                                    setReplyingTo(message);
                                    setTimeout(() => {
                                      const textarea = document.querySelector('textarea[placeholder*="Message"]');
                                      if (textarea) textarea.focus();
                                    }, 100);
                                  }}
                                  className="cursor-pointer flex items-center"
                                >
                                  <Reply className="h-4 w-4 mr-2" />
                                  {t('chat.reply')}
                                </DropdownMenuItem>

                                {/* Edit - only for own text messages */}
                                {messageIsOwned && !message.attachment && hasContent && !message.isDeleted && (
                                  <DropdownMenuItem
                                    onClick={() => {
                                      setEditingMessageId(message._id);
                                      setEditingContent(message.content || '');
                                      if (message.version) {
                                        messageVersionsRef.current.set(message._id, message.version);
                                      }
                                    }}
                                    className="cursor-pointer flex items-center"
                                  >
                                    <Pencil className="h-4 w-4 mr-2" />
                                    {t('chat.edit')}
                                  </DropdownMenuItem>
                                )}

                                {/* Delete - only for own messages */}
                                {messageIsOwned && (
                                  <DropdownMenuItem
                                    onClick={() => confirmDelete(message._id)}
                                    className="text-destructive focus:text-destructive focus:bg-destructive/10 cursor-pointer flex items-center"
                                  >
                                    <Trash2 className="h-4 w-4 mr-2" />
                                    {t('chat.delete')}
                                  </DropdownMenuItem>
                                )}
                              </DropdownMenuContent>
                            </DropdownMenu>

                            {/* Message bubble */}
                            <div
                              className={`relative cursor-pointer overflow-visible ${
                                isBatchImage ? 'min-w-[140px] sm:min-w-[200px]' : (isFileOnlyMessage ? 'max-w-[150px] sm:max-w-[220px]' : 'max-w-[80%] sm:max-w-md')
                              } ${isImageOnlyMessage 
                                ? 'bg-transparent p-0 shadow-none' 
                                : `rounded-2xl shadow-sm ${messageIsOwned
                                  ? `message-own ${isLastInGroup ? 'rounded-br-md' : ''}`
                                  : `message-other ${isLastInGroup ? 'rounded-bl-md' : ''}`
                                } ${isFileOnlyMessage ? 'p-1' : 'px-3 py-2'}`
                              } ${isDragging ? 'select-none' : 'transition-all duration-200'
                              } ${focusedMessageId === messageId ? 'brightness-90' : ''}`}
                              style={isDragging ? {
                                transform: `translate3d(${isRTL
                                  ? (messageIsOwned ? dragOffset : -dragOffset)
                                  : (messageIsOwned ? -dragOffset : dragOffset)}px, 0, 0)`,
                                willChange: 'transform',
                                backfaceVisibility: 'hidden',
                              } : {}}
                              onPointerDown={(e) => handleDragStart(e, message, messageIsOwned)}
                              onTouchStart={(e) => handleDragStart(e, message, messageIsOwned)}
                              onClick={(e) => {
                                e.stopPropagation();
                                // Don't show time when clicking on image stack
                                if (e.target.closest('[data-image-stack], .stack-container, .card-rotate, .card')) {
                                  return;
                                }
                                setFocusedMessageId(focusedMessageId === messageId ? null : messageId);
                              }}
                            >
                              {/* Drag indicator - Reply icon that appears during drag */}
                              {isDragging && dragOffset > 8 && (
                                <div
                                  className={`absolute top-1/2 ${isRTL
                                    ? (messageIsOwned ? 'left-full ml-2' : 'right-full mr-2')
                                    : (messageIsOwned ? 'right-full mr-2' : 'left-full ml-2')
                                    } flex items-center justify-center pointer-events-none`}
                                  style={{
                                    opacity: Math.min(dragProgress * 1.5, 1),
                                    transform: `translateY(-50%) scale(${0.6 + dragProgress * 0.4})`,
                                    willChange: 'transform, opacity',
                                  }}
                                >
                                  <div className={`rounded-full p-2 ${messageIsOwned
                                    ? 'bg-primary text-primary-foreground'
                                    : 'bg-muted text-foreground'
                                    } shadow-lg ${dragProgress >= 1 ? 'ring-2 ring-primary/50' : ''}`}>
                                    <Reply className="h-4 w-4" />
                                  </div>
                                </div>
                              )}

                            {/* Reply preview - show if this message is a reply */}
                            {(() => {
                              // Handle replyTo - could be populated object, ID string, or need to look it up
                              let replyToData = message.replyTo;

                              // Debug: Log to see what we're getting
                              if (message.replyTo && process.env.NODE_ENV === 'development') {
                                console.log('Message replyTo:', message.replyTo, 'Type:', typeof message.replyTo);
                              }

                              // If replyTo exists but is not a full object, try to find it in existing messages
                              if (replyToData) {
                                // If it's just an ID string or ObjectId
                                if (typeof replyToData === 'string' || (replyToData && typeof replyToData === 'object' && !replyToData.content && !replyToData.sender && (replyToData._id || replyToData.id))) {
                                  const replyToId = typeof replyToData === 'string' ? replyToData : (replyToData._id || replyToData.id);
                                  if (replyToId) {
                                    const foundReply = messages.find(m => {
                                      const mId = m._id || m.id;
                                      return mId && mId.toString() === replyToId.toString();
                                    });
                                    if (foundReply) {
                                      replyToData = foundReply;
                                    } else {
                                      // If not found, return null - message might not be loaded yet
                                      return null;
                                    }
                                  }
                                }
                              }

                              // Only show if we have valid replyTo data with content or attachment
                              if (!replyToData || typeof replyToData !== 'object') return null;
                              if (!replyToData.content && !replyToData.attachment) return null;

                              return (
                                <div className={`mb-2 pb-2 pt-1.5 px-2 rounded-lg border-l-2 ${messageIsOwned
                                  ? 'border-primary-foreground/30 bg-muted/50 dark:bg-muted/30'
                                  : 'border-muted-foreground/30 bg-muted/50 dark:bg-muted/30'
                                  } text-xs`}>
                                  <div className="flex items-center gap-1 mb-1">
                                    <Reply className={`h-3 w-3 ${messageIsOwned ? 'text-primary-foreground/70' : 'text-muted-foreground'
                                      }`} />
                                    <span className={`font-medium ${messageIsOwned ? 'text-primary-foreground/80' : 'text-muted-foreground'
                                      }`}>
                                      {(() => {
                                        // Handle case where replyTo.sender might be a string ID or populated object
                                        const replySender = typeof replyToData.sender === 'string'
                                          ? null
                                          : replyToData.sender;
                                        const replySenderId = replySender?._id || replySender?.id || (typeof replyToData.sender === 'string' ? replyToData.sender : null);
                                        const currentUserId = user?.id || user?._id;
                                        if (replySenderId && currentUserId && replySenderId.toString() === currentUserId.toString()) {
                                          return 'You';
                                        }
                                        return replySender?.displayName || replySender?.username || 'Unknown';
                                      })()}
                                    </span>
                                  </div>
                                  <p
                                    dir={replyToData.content ? getTextDirection(replyToData.content) : 'ltr'}
                                    className={`truncate ${messageIsOwned ? 'text-primary-foreground/60' : 'text-muted-foreground/70'
                                      }`}
                                  >
                                    {replyToData.attachment
                                      ? `📎 ${replyToData.attachment.fileType || 'File'}`
                                      : (replyToData.content || 'No content')}
                                  </p>
                                </div>
                              );
                            })()}

                            {/* Show message content only if it exists and this is not file-only */}
                            {!isFileOnlyMessage && (
                              editingMessageId === message._id && !message.attachment ? (
                                <div className="space-y-2">
                                  <textarea
                                    value={editingContent}
                                    dir={getTextDirection(editingContent)}
                                    onChange={(e) => setEditingContent(e.target.value)}
                                    onKeyDown={(e) => {
                                      // Enter saves; Shift+Enter inserts newline; Esc cancels
                                      if (e.key === 'Enter' && !e.shiftKey) {
                                        e.preventDefault();
                                        if (editingContent.trim().length === 0) return;
                                        saveEditMessage(message._id, editingContent.trim());
                                        setEditingMessageId(null);
                                        setEditingContent('');
                                      } else if (e.key === 'Escape') {
                                        setEditingMessageId(null);
                                        setEditingContent('');
                                      }
                                    }}
                                    autoFocus
                                    className="text-sm sm:text-base w-full resize-none whitespace-pre-wrap bg-transparent outline-none"
                                    rows={3}
                                  />
                                  <div className="flex gap-2">
                                    <Button
                                      size="sm"
                                      className="h-8"
                                      onClick={() => {
                                        if (editingContent.trim().length === 0) return;
                                        saveEditMessage(message._id, editingContent.trim());
                                        setEditingMessageId(null);
                                        setEditingContent('');
                                      }}
                                    >
                                      Save
                                    </Button>
                                    <Button
                                      variant="outline"
                                      size="sm"
                                      className="h-8"
                                      onClick={() => {
                                        setEditingMessageId(null);
                                        setEditingContent('');
                                      }}
                                    >
                                      Cancel
                                    </Button>
                                  </div>
                                </div>
                              ) : (
                                hasContent && (
                                  <p
                                    dir={getTextDirection(message.content)}
                                    className="break-words whitespace-pre-wrap leading-relaxed text-sm sm:text-base message-content"
                                  >
                                    {message.content}
                                  </p>
                                )
                              )
                            )}

                            {/* Attachments */}
                            {message.attachment && (
                              <MessageAttachment
                                attachment={message.attachment}
                                isOwn={messageIsOwned}
                                message={message}
                                allMessages={messages}
                                onMessageDelete={deleteMessage}
                                onPreviewChange={setIsImagePreviewOpen}
                              />
                            )}
                            </div>
                            </div>
                          
                            {/* Status/Time below message - only for last message in group */}
                            {isLastInGroup && messageIsOwned && (() => {
                              const timeText = new Date(message.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
                              const currentUserId = user?.id || user?._id;
                              const otherUserId = selectedUser?._id || selectedGroup?._id;
                              const statusText = getMessageStatus(message, currentUserId, otherUserId);

                              // Determine what to show: time (when focused) or status
                              const isFocused = focusedMessageId === messageId;
                              
                              // Get display text
                              let displayText = '';
                              if (isFocused) {
                                displayText = timeText;
                              } else {
                                if (statusText === 'seen') displayText = t('chat.seen');
                                else if (statusText === 'delivered') displayText = t('chat.delivered');
                                else if (statusText === 'sent') displayText = t('chat.sent');
                                else if (statusText === 'sending') displayText = t('chat.sending');
                                else if (statusText === 'pending') displayText = t('chat.pending');
                                else if (statusText === 'error') displayText = t('chat.failed');
                              }
                              
                              // Add edited indicator
                              const editedText = message.edited ? ` · ${t('chat.edited')}` : '';

                              if (!displayText) return null;

                              return (
                                <div className={`mt-0.5 ${isRTL ? 'text-left' : 'text-right'} pe-1`}>
                                  <span className={`text-[10px] text-muted-foreground transition-all duration-200 ${statusText === 'error' ? 'text-destructive' : ''}`}>
                                    {displayText}{editedText}
                                    {statusText === 'error' && (
                                      <button
                                        onClick={(e) => {
                                          e.stopPropagation();
                                          const tempId = message._id || message.id;
                                          const messageContent = message.content || '';
                                          const messageReplyTo = message.replyTo?._id || message.replyTo?.id || message.replyTo;
                                          
                                          if (socket && isConnected) {
                                            // Update status to sending
                                            setMessages(prev => prev.map(msg => 
                                              (msg._id || msg.id) === tempId 
                                                ? { ...msg, status: 'sending', error: undefined }
                                                : msg
                                            ));
                                            
                                            // Resend via socket
                                            socket.emit('send_message', {
                                              conversationId: conversation?._id,
                                              content: messageContent,
                                              replyTo: messageReplyTo
                                            }, (ack) => {
                                              if (ack && !ack.error) {
                                                // Mark as sent and update temp data
                                                const serverId = ack.message?._id || ack.messageId;
                                                if (serverId) {
                                                  const tempData = temporaryMessagesRef.current.get(tempId) || {};
                                                  temporaryMessagesRef.current.set(tempId, {
                                                    ...tempData,
                                                    serverMessageId: serverId,
                                                    acked: true
                                                  });
                                                }
                                                setMessages(prev => prev.map(msg => 
                                                  (msg._id || msg.id) === tempId && msg.isTemporary
                                                    ? { ...msg, status: 'sent' }
                                                    : msg
                                                ));
                                              } else if (ack?.error) {
                                                // Mark as error again
                                                setMessages(prev => prev.map(msg => 
                                                  (msg._id || msg.id) === tempId
                                                    ? { ...msg, status: 'error', error: ack.error }
                                                    : msg
                                                ));
                                              }
                                            });
                                          } else {
                                            // Not connected - show message
                                            setMessages(prev => prev.map(msg => 
                                              (msg._id || msg.id) === tempId
                                                ? { ...msg, error: 'No connection - will retry when online' }
                                                : msg
                                            ));
                                          }
                                        }}
                                        className="ms-1 hover:text-destructive/80"
                                        title={t('chat.retry')}
                                      >
                                        <RotateCw className="w-3 h-3 inline" />
                                      </button>
                                    )}
                                  </span>
                                </div>
                              );
                            })()}
                          </div>
                          

                        </div>
                      );
                    })}

                    {/* Typing Indicator */}
                    {typingUsers.length > 0 && (
                      <div className="flex justify-start">
                        <div className="max-w-xs sm:max-w-md p-3 sm:p-4 rounded-2xl message-other rounded-bl-md">
                          <div className="typing-indicator">
                            <div className="typing-circle"></div>
                            <div className="typing-circle"></div>
                            <div className="typing-circle"></div>
                            <div className="typing-shadow"></div>
                            <div className="typing-shadow"></div>
                            <div className="typing-shadow"></div>
                          </div>
                        </div>
                      </div>
                    )}
                    <div ref={messagesEndRef} />
                  </div>
                )}
              </div>
              <div
                className={`absolute bottom-4 left-1/2 -translate-x-1/2 z-10 transition-all duration-300 ease-out ${hasNewMessageIndicator ? 'opacity-100 translate-y-0 pointer-events-auto' : 'opacity-0 translate-y-3 pointer-events-none'
                  }`}
                inert={!hasNewMessageIndicator ? '' : undefined}
                aria-hidden={!hasNewMessageIndicator || undefined}
              >
                <Button
                  size="sm"
                  className="rounded-full shadow-lg"
                  onClick={() => {
                    scrollToBottom('smooth');
                  }}
                >
                  New Message
                  <svg className="ml-2 h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M19 14l-7 7-7-7" strokeLinecap="round" strokeLinejoin="round" />
                    <path d="M12 21V3" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </Button>
              </div>
            </div>

            {/* Message Input */}
            {conversation && (
              (!selectedGroup && isCurrentUserBlockingSelected()) ? (
                <div className="p-3 sm:p-4 border-t border-border bg-card shadow-lg text-center text-sm text-muted-foreground">
                  {blockedUsers?.some(id => id === selectedUser._id) ? 'You Blocked This User' : 'This User Blocked You'}
                </div>
              ) : (
                <form onSubmit={handleSubmit} className="p-3 sm:p-4 border-t border-border bg-card shadow-lg">
                  {/* Reply Preview */}
                  {replyingTo && (
                    <div className="mb-2 p-2 sm:p-3 rounded-lg bg-muted/50 border border-border flex items-start justify-between gap-2">
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-1.5 mb-1">
                          <Reply className="h-3 w-3 text-muted-foreground" />
                          <span className="text-xs font-medium text-muted-foreground">
                            {t('chat.replyingTo')} {(() => {
                              const replySender = typeof replyingTo.sender === 'string'
                                ? null
                                : replyingTo.sender;
                              const replySenderId = replySender?._id || replySender?.id;
                              const currentUserId = user?.id || user?._id;
                              if (replySenderId && currentUserId && replySenderId.toString() === currentUserId.toString()) {
                                return t('chat.you').toLowerCase();
                              }
                              return replySender?.displayName || replySender?.username || t('chat.unknownUser');
                            })()}
                          </span>
                        </div>
                        <p
                          dir={replyingTo.content ? getTextDirection(replyingTo.content) : 'ltr'}
                          className="text-xs text-muted-foreground truncate"
                        >
                          {replyingTo.attachment
                            ? `📎 ${replyingTo.attachment.fileType || 'File'}`
                            : (replyingTo.content || 'No content')}
                        </p>
                      </div>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="h-6 w-6 flex-shrink-0"
                        onClick={() => setReplyingTo(null)}
                        aria-label="Cancel reply"
                      >
                        <X className="h-3 w-3" />
                      </Button>
                    </div>
                  )}
                  <div className="flex items-center space-x-2 sm:space-x-3">
                    {/* File Upload Button */}
                    <div className={`flex-shrink-0 flex items-center gap-2 transition-all duration-300 ease-in-out overflow-hidden ${newMessage.trim() && !isRecording && !previewUrl
                      ? 'w-0 opacity-0 -ml-2 sm:-ml-3 pointer-events-none'
                      : 'w-auto opacity-100 ml-0 pointer-events-auto'
                      }`}>
                      {!previewUrl ? (
                        <>
                          <div className={`transition-all duration-300 ease-in-out overflow-hidden ${newMessage.trim() && !isRecording
                            ? 'opacity-0 w-0 pointer-events-none'
                            : 'opacity-100 w-auto pointer-events-auto'
                            }`}>
                            <FileUpload
                              conversationId={conversation?._id}
                              onFileSent={(message) => {
                                // Socket will broadcast the message, but add it here as fallback
                                // The new_message handler has duplicate prevention
                                setMessages(prev => {
                                  const messageId = message._id || message.id;
                                  if (!messageId) return [...prev, { ...message, animate: true }];
                                  // Check if message already exists (from socket)
                                  const exists = prev.some(m => {
                                    const mId = m._id || m.id;
                                    return mId && mId.toString() === messageId.toString();
                                  });
                                  if (exists) return prev;
                                  return [...prev, { ...message, animate: true }];
                                });
                                updateConversationsList(conversation._id, message);
                                scrollToBottom('auto');
                              }}
                            />
                          </div>
                          {!isRecording ? (
                            <div className={`transition-all duration-300 ease-in-out overflow-hidden ${newMessage.trim()
                              ? 'opacity-0 w-0 pointer-events-none'
                              : 'opacity-100 w-auto pointer-events-auto'
                              }`}>
                              <Button
                                type="button"
                                variant="outline"
                                size="icon"
                                className="rounded-xl"
                                onClick={startRecording}
                                title={t('voice.record')}
                              >
                                <Mic className="h-4 w-4" />
                              </Button>
                            </div>
                          ) : (
                            <div className="flex items-center gap-2 bg-destructive/10 p-2 rounded-xl border border-destructive/20">
                              {/* Recording Progress Bar */}
                              <div className="w-16 h-1 bg-destructive/20 rounded-full overflow-hidden" dir="ltr">
                                <div
                                  className="h-full bg-destructive rounded-full transition-all duration-100"
                                  style={{ width: `${recordProgress}%` }}
                                />
                              </div>

                              <Button
                                type="button"
                                size="icon"
                                className="rounded-xl bg-destructive text-destructive-foreground hover:bg-destructive/90"
                                onClick={stopRecording}
                                title={t('voice.stop')}
                              >
                                <Square className="h-4 w-4" />
                              </Button>

                              <span className="text-xs text-destructive font-medium w-12 text-center">
                                {recordElapsed}
                              </span>

                              <Button
                                type="button"
                                variant="outline"
                                size="icon"
                                className="rounded-xl border-destructive/30 text-destructive hover:bg-destructive/10"
                                onClick={cancelRecording}
                                title={t('common.cancel')}
                              >
                                <X className="h-4 w-4" />
                              </Button>
                            </div>
                          )}
                        </>
                      ) : (
                        <div className="flex items-center gap-2 p-2 rounded-xl border border-border bg-card w-full max-w-md">
                          {/* Preview Playback Controls */}
                          <Button
                            type="button"
                            variant="outline"
                            size="icon"
                            className="rounded-xl flex-shrink-0"
                            onClick={togglePreviewPlay}
                            title={previewIsPlaying ? t('voice.pause') : t('voice.play')}
                          >
                            {previewIsPlaying ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
                          </Button>

                          {/* Progress Bar */}
                          <div
                            className="flex-1 relative cursor-pointer group min-w-0"
                            onClick={seekPreview}
                            dir="ltr"
                          >
                            <div className="w-full h-2 bg-muted rounded-full overflow-hidden">
                              <div
                                className="h-full bg-primary rounded-full transition-all duration-100"
                                style={{ width: `${previewProgress}%` }}
                              />
                            </div>
                            <div className="flex justify-between text-xs text-muted-foreground mt-1">
                              <span>{formatElapsed(previewCurrentTime * 1000)}</span>
                              <span>{formatElapsed(previewDuration * 1000)}</span>
                            </div>
                          </div>

                          <Button
                            type="button"
                            size="sm"
                            className="h-8 bg-green-600 hover:bg-green-700 text-white flex-shrink-0"
                            onClick={sendPreview}
                          >
                            {t('chat.send')}
                          </Button>

                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            className="h-8 flex-shrink-0"
                            onClick={discardPreview}
                          >
                            {t('voice.discard')}
                          </Button>

                          <audio ref={previewAudioRef} src={previewUrl} preload="metadata" />
                        </div>
                      )}
                    </div>

                    {/* Message Input */}
                    <div
                      className="flex-1 relative transition-all duration-300 ease-in-out"
                      style={{
                        transitionDelay: newMessage.trim() && !isRecording && !previewUrl ? '150ms' : '0ms'
                      }}
                    >
                      <textarea
                        ref={textareaRef}
                        value={newMessage}
                        dir={inputDirection}
                        onChange={(e) => {
                          const text = e.target.value;
                          setNewMessage(text);
                          // Update direction based on text content
                          setInputDirection(getTextDirection(text));
                          if (text.trim()) {
                            handleTypingStart();
                          } else {
                            handleTypingStop();
                          }
                          // Auto-resize textarea
                          if (textareaRef.current) {
                            const textarea = textareaRef.current;
                            // Reset height to auto to get the correct scrollHeight
                            textarea.style.height = 'auto';
                            // Calculate line height (leading-6 = 1.5rem = 24px)
                            const lineHeight = 24; // leading-6 in pixels
                            const padding = window.innerWidth >= 640 ? 28 : 20; // py-2.5 sm:py-3.5
                            const minHeight = window.innerWidth >= 640 ? 48 : 40; // min-h-10 sm:min-h-12
                            const maxHeight = lineHeight * 7 + padding; // 7 lines max
                            const scrollHeight = textarea.scrollHeight;

                            // Set height based on content, but cap at maxHeight
                            if (scrollHeight <= maxHeight) {
                              textarea.style.height = `${Math.max(scrollHeight, minHeight)}px`;
                              textarea.style.overflowY = 'hidden';
                            } else {
                              textarea.style.height = `${maxHeight}px`;
                              textarea.style.overflowY = 'auto';
                            }
                          }
                        }}
                        onBlur={handleTypingStop}
                        onKeyDown={(e) => {
                          // Enter sends; Shift+Enter inserts newline
                          if (e.key === 'Enter' && !e.shiftKey) {
                            e.preventDefault();
                            handleSubmit(e);
                          }
                        }}
                        placeholder={`${t('chat.message')} ${(selectedGroup ? selectedGroup.name : (selectedUser?.displayName || selectedUser?.username)) || ''}...`}
                        className={`bg-card border border-border text-foreground placeholder:text-muted-foreground outline-none focus:outline-none focus:ring-0 focus:shadow-none min-h-10 sm:min-h-12 rounded-2xl text-sm sm:text-base w-full resize-none leading-6 py-2.5 sm:py-3.5 ps-4 sm:ps-5 pe-14 sm:pe-16 transition-all duration-150 emoji-support ${isRTL ? 'text-right' : 'text-left'}`}
                        dir={isRTL ? 'rtl' : 'ltr'}
                        rows={1}
                        disabled={loading || isRecording}
                        inputMode="text"
                        autoComplete="off"
                        autoCorrect="off"
                        autoCapitalize="off"
                        spellCheck="true"
                        data-emoji-input="true"
                      />
                      {newMessage.trim() && (
                        <Button
                          type="submit"
                          size="icon"
                          className="absolute top-1 end-1 h-8 w-8 sm:h-10 sm:w-10 rounded-xl btn-interactive bg-primary hover:bg-primary/90 text-primary-foreground shadow-sm"
                          disabled={loading || isRecording}
                        >
                          {loading ? (
                            <div className="animate-spin rounded-full h-3 w-3 sm:h-4 sm:w-4 border-b-2 border-current"></div>
                          ) : (
                            <Send className="h-3 w-3 sm:h-4 sm:w-4" />
                          )}
                        </Button>
                      )}
                    </div>
                  </div>
                </form>
              )
            )}
          </>
        )}
      </div>

      {/* Delete Confirmation Dialog */}
      <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <AlertDialogContent className="z-[100]">
          <AlertDialogHeader>
            <AlertDialogTitle>
              {messageToDelete?.error ? 'Delete Failed' : 'Delete Message'}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {messageToDelete?.error
                ? messageToDelete.error
                : 'Are you sure you want to delete this message? This action cannot be undone.'
              }
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel onClick={() => {
              setDeleteDialogOpen(false);
              setMessageToDelete(null);
            }}>
              {messageToDelete?.error ? 'OK' : 'Cancel'}
            </AlertDialogCancel>
            {!messageToDelete?.error && (
              <AlertDialogAction
                onClick={() => {
                  deleteMessage(messageToDelete.id);
                  setDeleteDialogOpen(false);
                }}
                className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              >
                Delete
              </AlertDialogAction>
            )}
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
      {/* Details drawer - opens from start side (left in LTR, right in RTL) */}
      <div className={`fixed inset-0 z-[60] transition-opacity duration-300 ease-out ${detailsOpen ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'}`}>
        <div
          className={`absolute inset-0 bg-black/30 transition-opacity duration-300 ease-out ${detailsOpen ? 'opacity-100 pointer-events-auto' : 'opacity-0'}`}
          onClick={() => setDetailsOpen(false)}
        />
        <div
          className={`absolute start-0 top-0 h-full w-full sm:w-96 bg-card border-e border-border shadow-xl p-4 flex flex-col transform transition-transform duration-300 ease-out ${detailsOpen ? 'translate-x-0 pointer-events-auto' : 'ltr:-translate-x-full rtl:translate-x-full'}`}
        >
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-semibold text-foreground">{t('chat.details')}</h3>
            <Button variant="ghost" size="icon" onClick={() => setDetailsOpen(false)}>
              <X className="h-5 w-5" />
            </Button>
          </div>

          {/* Conversation target info */}
          {selectedUser && (
            <div className="flex items-center gap-3 mb-4">
              {selectedUser.profilePic ? (
                <img
                  src={toAbsoluteUrl(selectedUser.profilePic)}
                  alt={`${selectedUser.username}'s avatar`}
                  className="w-12 h-12 rounded-full object-cover border border-border"
                  onError={(e) => { e.currentTarget.style.display = 'none'; }}
                />
              ) : (
                <div
                  className="w-12 h-12 rounded-full flex items-center justify-center font-semibold border border-border/60 shadow-sm"
                  style={{
                    backgroundColor: 'oklch(var(--primary) / 0.12)',
                    color: 'var(--primary)'
                  }}
                  aria-label={`${selectedUser.username}'s initials avatar`}
                >
                  {(selectedUser.username?.[0] || 'U').toUpperCase()}
                </div>
              )}
              <div>
                <div className="font-medium text-foreground">{selectedUser.displayName || selectedUser.username}</div>
                <div className="text-xs text-muted-foreground">{selectedUser.email || ''}</div>
              </div>
            </div>
          )}

          {/* Group Members List */}
          {conversation && conversation.isGroup && (
            <div className="mb-6">
              <div className="flex items-center gap-2 mb-4">
                <Users className="h-5 w-5 text-muted-foreground" />
                <h4 className="text-sm font-semibold text-foreground">{t('chat.members')}</h4>
                {groupMembers.length > 0 && (
                  <span className="text-xs text-muted-foreground">({groupMembers.length})</span>
                )}
              </div>

              {groupMembersLoading ? (
                <div className="flex items-center justify-center py-8">
                  <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-primary"></div>
                </div>
              ) : groupMembersError ? (
                <div className="text-sm text-destructive text-center py-4">{groupMembersError}</div>
              ) : groupMembers.length === 0 ? (
                <div className="text-sm text-muted-foreground text-center py-4">No members found</div>
              ) : (
                <div className="space-y-2 max-h-96 overflow-y-auto">
                  {groupMembers.map((member) => {
                    const memberId = member._id || member.user?._id;
                    const memberIdStr = memberId?.toString();
                    const memberUsername = member.username || member.user?.username;
                    const memberEmail = member.email || member.user?.email;
                    const memberProfilePic = member.profilePic || member.user?.profilePic;
                    const memberIsOnline = member.isOnline !== undefined ? member.isOnline : member.user?.isOnline;
                    const isAdmin = isMemberAdmin(memberId);
                    const isCurrentUser = user?._id?.toString() === memberId?.toString();
                    const canManage = isCurrentUserAdmin() && !isCurrentUser;

                    return (
                      <div
                        key={memberIdStr}
                        className="flex items-center gap-3 p-2 rounded-lg hover:bg-accent/50 transition-colors group"
                      >
                        {memberProfilePic ? (
                          <img
                            src={toAbsoluteUrl(memberProfilePic)}
                            alt={`${memberUsername}'s avatar`}
                            className="w-10 h-10 rounded-full object-cover border border-border"
                            onError={(e) => { e.currentTarget.style.display = 'none'; }}
                          />
                        ) : (
                          <div
                            className="w-10 h-10 rounded-full flex items-center justify-center font-semibold text-sm border border-border/60 shadow-sm"
                            style={{ backgroundColor: 'oklch(var(--primary) / 0.12)', color: 'var(--primary)' }}
                            aria-label={`${memberUsername?.[0] || 'U'}'s initials avatar`}
                          >
                            {(memberUsername?.[0] || 'U').toUpperCase()}
                          </div>
                        )}
                        <div className="flex-1 min-w-0 flex items-center justify-between gap-2">
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-2">
                              <span className="font-medium text-foreground text-sm truncate">
                                {memberUsername || 'Unknown User'}
                              </span>
                              {isAdmin && (
                                <Crown className="h-3 w-3 text-yellow-500 flex-shrink-0" title="Moderator" />
                              )}
                              {memberIsOnline !== undefined && (
                                <div className={`w-2 h-2 rounded-full flex-shrink-0 ${memberIsOnline ? 'bg-green-500' : 'bg-muted-foreground/50'}`}></div>
                              )}
                            </div>
                            {memberEmail ? (
                              <p className="text-xs text-muted-foreground truncate">
                                {memberEmail}
                              </p>
                            ) : null}
                          </div>
                          {canManage && (
                            <div className="flex items-center gap-1 flex-shrink-0">
                              {!isAdmin ? (
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  className="h-8 w-8 sm:h-9 sm:w-9"
                                  onClick={() => handleMakeAdmin(memberIdStr)}
                                  title="Make moderator"
                                  disabled={makingAdminIds.has(memberIdStr)}
                                >
                                  {makingAdminIds.has(memberIdStr) ? (
                                    <Loader2 className="h-4 w-4 animate-spin" />
                                  ) : (
                                    <Shield className="h-4 w-4" />
                                  )}
                                </Button>
                              ) : (
                                (isCurrentUserOwner() || isCurrentUser) ? (
                                  <Button
                                    variant="ghost"
                                    size="icon"
                                    className="h-8 w-8 sm:h-9 sm:w-9"
                                    onClick={() => handleRemoveAdmin(memberIdStr)}
                                    title="Remove moderator"
                                    disabled={removingAdminIds.has(memberIdStr)}
                                  >
                                    {removingAdminIds.has(memberIdStr) ? (
                                      <Loader2 className="h-4 w-4 animate-spin" />
                                    ) : (
                                      <Shield className="h-4 w-4 text-yellow-500" />
                                    )}
                                  </Button>
                                ) : null
                              )}
                              {((groupDetails?.groupAdmin?._id?.toString() || groupDetails?.groupAdmin?.toString()) !== memberId?.toString() && (isCurrentUserOwner() || !isAdmin)) && (
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  className="h-8 w-8 sm:h-9 sm:w-9 text-destructive hover:text-destructive"
                                  onClick={() => handleKickMember(memberIdStr)}
                                  title="Remove member"
                                  disabled={removingMemberIds.has(memberIdStr)}
                                >
                                  {removingMemberIds.has(memberIdStr) ? (
                                    <Loader2 className="h-4 w-4 animate-spin" />
                                  ) : (
                                    <UserMinus className="h-4 w-4" />
                                  )}
                                </Button>
                              )}
                            </div>
                          )}
                        </div>
                      </div>
                    )
                  }
                  )}
                </div>
              )}
            </div>
          )}

          {conversation && conversation.isGroup && (
            <div className="mt-auto pt-4 border-t border-border">
              <div className="flex flex-col gap-2">
                <Button
                  variant="outline"
                  onClick={handleArchiveToggle}
                  disabled={!conversation}
                >
                  {conversation?.archived || showArchived ? t('chat.unarchiveChat') : t('chat.archiveChat')}
                </Button>

                <Button
                  variant="outline"
                  className="border-destructive text-destructive hover:bg-destructive/10"
                  onClick={() => setDeleteChatDialogOpen(true)}
                >
                  {t('chat.deleteChat')}
                </Button>
              </div>
            </div>
          )}

          <div className="space-y-6 flex-1 overflow-y-auto">
            {/* Mute toggle */}
            <div className="flex items-center justify-between">
              <div>
                <div className="text-sm font-medium text-foreground">{t('chat.muteNotifications')}</div>
                <div className="text-xs text-muted-foreground">{t('chat.silenceAlerts')}</div>
              </div>
              <button
                type="button"
                onClick={() => setIsMuted(v => !v)}
                className={`w-10 h-6 rounded-full relative transition-colors ${isMuted ? 'bg-primary' : 'bg-muted'}`}
              >
                <span className={`absolute top-1 start-1 w-4 h-4 bg-background rounded-full transition-transform ${isMuted ? 'ltr:translate-x-4 rtl:-translate-x-4' : ''}`} />
              </button>
            </div>
          </div>

          {/* Footer actions */}
          {selectedUser && conversation && !conversation.isGroup && (
            <div className="pt-4 border-t border-border grid grid-cols-1 gap-2">
              <Button
                variant="outline"
                onClick={handleArchiveToggle}
                disabled={!conversation}
              >
                {conversation?.archived || showArchived ? t('chat.unarchiveChat') : t('chat.archiveChat')}
              </Button>
              <Button
                variant="outline"
                className="border-yellow-500 text-yellow-600 hover:bg-yellow-500/10"
                onClick={async () => {
                  try {
                    if (!selectedUser?._id) return;
                    const currentlyBlocked = blockedUsers?.some(id => id === selectedUser._id);
                    if (currentlyBlocked) {
                      const res = await unblockUserApi(selectedUser._id);
                      setBlockedUsers(res.blockedUsers || []);
                      const rel = await getBlockRelationshipApi(selectedUser._id);
                      setBlockedRelationship(rel);
                    } else {
                      const res = await blockUserApi(selectedUser._id);
                      setBlockedUsers(res.blockedUsers || []);
                      const rel = await getBlockRelationshipApi(selectedUser._id);
                      setBlockedRelationship(rel);
                    }
                  } catch (e) {
                    console.warn('Failed to update block status');
                  }
                }}
              >
                {isCurrentUserBlockingSelected() ? t('chat.unblock') : t('chat.block')}
              </Button>
              <Button
                variant="outline"
                className="border-destructive text-destructive hover:bg-destructive/10"
                onClick={() => setDeleteChatDialogOpen(true)}
              >
                {t('chat.deleteChat')}
              </Button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default Chat;