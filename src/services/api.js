import axios from 'axios';
import { Capacitor } from '@capacitor/core';

// Get base URL from env or default
let apiBase = import.meta.env.VITE_API_BASE || 'http://localhost:5000/api';

// Fix for Android Emulator: localhost -> 10.0.2.2
if (Capacitor.getPlatform() === 'android' && (apiBase.includes('localhost') || apiBase.includes('127.0.0.1'))) {
  apiBase = apiBase.replace(/localhost|127\.0\.0\.1/g, '10.0.2.2');
  console.log('🔧 Android Emulator detected: Switched API to', apiBase);
}

const API_BASE_URL = apiBase;

// Derive origin from API_BASE_URL unless explicitly provided
let apiOrigin = import.meta.env.VITE_API_ORIGIN;

if (!apiOrigin) {
  try {
    const u = new URL(API_BASE_URL);
    // Clear pathname to keep only origin (protocol + host + optional port)
    u.pathname = '';
    apiOrigin = u.toString().replace(/\/$/, '');
  } catch {
    // Fallback: strip trailing /api
    apiOrigin = API_BASE_URL.replace(/\/api$/, '');
  }
} else {
   // Apply same fix to Origin if it was explicitly set to localhost for Android
   if (Capacitor.getPlatform() === 'android' && (apiOrigin.includes('localhost') || apiOrigin.includes('127.0.0.1'))) {
      apiOrigin = apiOrigin.replace(/localhost|127\.0\.0\.1/g, '10.0.2.2');
   }
}

const API_ORIGIN = apiOrigin;

export const toAbsoluteUrl = (path) => {
  if (!path) return path;
  if (typeof path !== 'string') return path;
  return path.startsWith('http') ? path : `${API_ORIGIN}${path}`;
};

// Convert avatar decoration ID to Cloudinary URL
export const getDecorationUrl = (decorationId) => {
  if (!decorationId) return null;
  if (typeof decorationId !== 'string') return null;
  // If already a full URL, return as-is
  if (decorationId.startsWith('http')) return decorationId;
  // Otherwise serve from Cloudinary
  return `https://res.cloudinary.com/dblxnlpnw/image/upload/v1764624758/${decorationId}.png`;
};

// Simple in-memory cache for GET requests
const requestCache = new Map();
const CACHE_TTL = 15000; // 15 seconds (reduced for fresher data)

const getCacheKey = (url, params) => {
  return `${url}:${JSON.stringify(params || {})}`;
};

// Cache invalidation helpers
export const invalidateConversationsCache = () => {
  requestCache.forEach((_, key) => {
    if (key.includes('/conversations') || key.includes('/groups')) {
      requestCache.delete(key);
    }
  });
};

export const invalidateMessagesCache = (conversationId) => {
  requestCache.forEach((_, key) => {
    if (key.includes('/messages') && (!conversationId || key.includes(conversationId))) {
      requestCache.delete(key);
    }
  });
};

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 30000, // 30 second timeout
});

// Retry configuration
const MAX_RETRIES = 3;
const RETRY_DELAY_BASE = 1000; // 1 second base delay

// Helper function for exponential backoff delay
const getRetryDelay = (retryCount) => {
  return Math.min(RETRY_DELAY_BASE * Math.pow(2, retryCount), 10000); // Max 10 seconds
};

// Helper to check if error is retryable
const isRetryableError = (error) => {
  // Retry on network errors
  if (!error.response) return true;
  
  // Retry on specific status codes
  const status = error.response.status;
  return status === 429 || status === 503 || status === 502 || status === 504 || status >= 500;
};

// Retry wrapper for API calls
const withRetry = async (requestFn, retries = MAX_RETRIES) => {
  let lastError;
  
  for (let i = 0; i <= retries; i++) {
    try {
      return await requestFn();
    } catch (error) {
      lastError = error;
      
      // Don't retry if it's not a retryable error or we've exhausted retries
      if (!isRetryableError(error) || i === retries) {
        throw error;
      }
      
      // Wait before retrying with exponential backoff
      const delay = getRetryDelay(i);
      console.log(`🔄 Retrying request in ${delay}ms (attempt ${i + 1}/${retries})`);
      await new Promise(resolve => setTimeout(resolve, delay));
    }
  }
  
  throw lastError;
};

// Add token to requests automatically
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    
    // Add cache-busting for non-GET requests
    if (config.method !== 'get') {
      // Invalidate related cache entries
      const baseUrl = config.url?.split('?')[0];
      requestCache.forEach((_, key) => {
        if (key.includes(baseUrl)) {
          requestCache.delete(key);
        }
      });
    }
    
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Handle responses with automatic retry for transient errors
api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const config = error.config;
    const status = error.response?.status;
    const reqUrl = config?.url || '';

    // Handle 401 unauthorized
    if (status === 401) {
      const isLoginAttempt = reqUrl.includes('/auth/login');

      if (!isLoginAttempt) {
        // For non-login 401s, clear token and navigate to login
        localStorage.removeItem('token');
        if (window.location.pathname !== '/login') {
          window.location.assign('/login');
        }
      }
      return Promise.reject(error);
    }

    // Automatic retry for retryable errors
    if (config && isRetryableError(error)) {
      config._retryCount = config._retryCount || 0;
      
      if (config._retryCount < MAX_RETRIES) {
        config._retryCount++;
        
        // Wait with exponential backoff
        const delay = getRetryDelay(config._retryCount - 1);
        
        // For rate limiting (429), use the Retry-After header if available
        if (status === 429) {
          const retryAfter = error.response.headers['retry-after'];
          if (retryAfter) {
            const retryDelay = parseInt(retryAfter, 10) * 1000;
            await new Promise(resolve => setTimeout(resolve, retryDelay));
          } else {
            await new Promise(resolve => setTimeout(resolve, delay));
          }
        } else {
          await new Promise(resolve => setTimeout(resolve, delay));
        }
        
        console.log(`🔄 Retrying ${config.method?.toUpperCase()} ${config.url} (attempt ${config._retryCount}/${MAX_RETRIES})`);
        return api(config);
      }
    }

    return Promise.reject(error);
  }
);

export const updateMessage = (messageId, content) =>
  api.patch(`/messages/${messageId}`, { content }).then(res => res.data);

// Optimized conversation fetching with caching
export const getConversations = async (archived = false, { limit = 50, skip = 0 } = {}) => {
  const cacheKey = getCacheKey(`/conversations/my-conversations`, { archived, limit, skip });
  const cached = requestCache.get(cacheKey);
  
  if (cached && Date.now() - cached.timestamp < CACHE_TTL) {
    return cached.data;
  }
  
  const res = await api.get(`/conversations/my-conversations?archived=${archived}&limit=${limit}&skip=${skip}`);
  const data = res.data;
  
  // Handle both array response and paginated response format
  const result = Array.isArray(data) ? data : (data?.conversations || []);
  
  requestCache.set(cacheKey, { data: result, timestamp: Date.now() });
  return result;
};

// Type-specific archive endpoints with caching
export const getArchivedDirectMessages = async ({ limit = 50, skip = 0 } = {}) => {
  const cacheKey = getCacheKey('/conversations/archived/direct-messages', { limit, skip });
  const cached = requestCache.get(cacheKey);
  
  if (cached && Date.now() - cached.timestamp < CACHE_TTL) {
    return cached.data;
  }
  
  const res = await api.get(`/conversations/archived/direct-messages?limit=${limit}&skip=${skip}`);
  const data = res.data;
  
  // Handle both array response and paginated response format
  const result = Array.isArray(data) ? data : (data?.conversations || []);
  
  requestCache.set(cacheKey, { data: result, timestamp: Date.now() });
  return result;
};

// Groups API
export const createGroup = (name, memberIds = [], photo) =>
  api.post('/groups', { name, memberIds, photo }).then(res => res.data);

export const getGroups = async (archived = false, { limit = 50, skip = 0 } = {}) => {
  const cacheKey = getCacheKey(`/groups`, { archived, limit, skip });
  const cached = requestCache.get(cacheKey);
  
  if (cached && Date.now() - cached.timestamp < CACHE_TTL) {
    return cached.data;
  }
  
  const res = await api.get(`/groups?archived=${archived}&limit=${limit}&skip=${skip}`);
  const data = res.data;
  
  // Handle both array response and paginated response format
  const result = Array.isArray(data) ? data : (data?.groups || []);
  
  requestCache.set(cacheKey, { data: result, timestamp: Date.now() });
  return result;
};

export const getArchivedGroupChats = async ({ limit = 50, skip = 0 } = {}) => {
  const cacheKey = getCacheKey('/groups/archived', { limit, skip });
  const cached = requestCache.get(cacheKey);
  
  if (cached && Date.now() - cached.timestamp < CACHE_TTL) {
    return cached.data;
  }
  
  const res = await api.get(`/groups/archived?limit=${limit}&skip=${skip}`);
  const data = res.data;
  
  // Handle both array response and paginated response format
  const result = Array.isArray(data) ? data : (data?.groups || []);
  
  requestCache.set(cacheKey, { data: result, timestamp: Date.now() });
  return result;
};

export const getGroup = (groupId) =>
  api.get(`/groups/${groupId}`).then(res => res.data);

export const updateGroup = (groupId, payload) =>
  api.patch(`/groups/${groupId}`, payload).then(res => res.data);

export const addGroupMembers = (groupId, memberIds) =>
  api.post(`/groups/${groupId}/members`, { memberIds }).then(res => res.data);

export const removeGroupMember = (groupId, userId) =>
  api.delete(`/groups/${groupId}/members/${userId}`).then(res => res.data);

export const leaveGroup = (groupId) =>
  api.post(`/groups/${groupId}/leave`).then(res => res.data);

// Add/remove group admins (co-admins)
export const addGroupAdmin = (groupId, targetUserId) =>
  api.post(`/groups/${groupId}/admins`, { targetUserId }).then(res => res.data);

export const removeGroupAdmin = (groupId, userId) =>
  api.delete(`/groups/${groupId}/admins/${userId}`).then(res => res.data);

export const deleteGroup = (groupId) =>
  api.delete(`/groups/${groupId}`).then(res => res.data);

export const archiveConversation = (conversationId) =>
  api.patch(`/conversations/${conversationId}/archive`).then(res => res.data);

export const unarchiveConversation = (conversationId) =>
  api.patch(`/conversations/${conversationId}/unarchive`).then(res => res.data);

export const blockUser = (targetUserId) =>
  api.post('/users/block', { targetUserId }).then(res => res.data);

export const unblockUser = (targetUserId) =>
  api.post('/users/unblock', { targetUserId }).then(res => res.data);

export const getBlockedUsers = () =>
  api.get('/users/blocked').then(res => res.data);

export const getBlockRelationship = (targetUserId) =>
  api.get(`/users/blocked/relationship/${targetUserId}`).then(res => res.data);

export const updateUserNote = (text) =>
  api.patch('/users/note', { text }).then(res => res.data);

export const updateUserProfile = (profileData) =>
  api.patch('/users/profile', profileData).then(res => res.data);

export const updateAvatarDecoration = (avatarDecoration) =>
  api.patch('/users/decoration', { avatarDecoration }).then(res => res.data);

export const updateProfileSong = (profileSong) =>
  api.patch('/users/profile-song', { profileSong }).then(res => res.data);

export const getUnlockedDecorations = () =>
  api.get('/users/decorations/unlocked').then(res => res.data);

export const unlockDecorationsForTier = (tier, decorations) =>
  api.post('/users/decorations/unlock', { tier, decorations }).then(res => res.data);

export const lockDecorationsForTier = (tier) =>
  api.post('/users/decorations/lock', { tier }).then(res => res.data);

export const getCurrentUser = () =>
  api.get('/users/me').then(res => res.data);

// Friends API
export const sendFriendRequest = (targetUserId) =>
  api.post('/friends/request', { targetUserId }).then(res => res.data);

export const acceptFriendRequest = (requestId) =>
  api.post(`/friends/request/${requestId}/accept`).then(res => res.data);

export const rejectFriendRequest = (requestId) =>
  api.post(`/friends/request/${requestId}/reject`).then(res => res.data);

export const cancelFriendRequest = (requestId) =>
  api.delete(`/friends/request/${requestId}`).then(res => res.data);

export const getPendingFriendRequests = () =>
  api.get('/friends/requests/pending').then(res => res.data);

export const getSentFriendRequests = () =>
  api.get('/friends/requests/sent').then(res => res.data);

export const getFriends = () =>
  api.get('/friends').then(res => res.data);

export const removeFriend = (friendId) =>
  api.delete(`/friends/${friendId}`).then(res => res.data);

export const getFriendshipStatus = (targetUserId) =>
  api.get(`/friends/status/${targetUserId}`).then(res => res.data);

export default api;
export { API_BASE_URL, API_ORIGIN };