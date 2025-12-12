import { io } from 'socket.io-client';
import { Capacitor } from '@capacitor/core';

// Prefer explicit origin, otherwise derive origin from API base
let apiBase = import.meta.env.VITE_API_BASE;

// Fix for Android Emulator: localhost -> 10.0.2.2
if (Capacitor.getPlatform() === 'android' && apiBase && (apiBase.includes('localhost') || apiBase.includes('127.0.0.1'))) {
  apiBase = apiBase.replace(/localhost|127\.0\.0\.1/g, '10.0.2.2');
  console.log('🔧 Android Emulator (Socket) detected: Switched API to', apiBase);
}

const API_BASE = apiBase;

let apiOrigin = import.meta.env.VITE_API_ORIGIN;

if (!apiOrigin) {
  try {
    if (API_BASE) {
        const u = new URL(API_BASE);
        u.pathname = '';
        apiOrigin = u.toString().replace(/\/$/, '');
    } else {
        apiOrigin = '';
    }
  } catch {
    apiOrigin = '';
  }
} else {
   // Apply same fix to Origin if it was explicitly set to localhost for Android
   if (Capacitor.getPlatform() === 'android' && (apiOrigin.includes('localhost') || apiOrigin.includes('127.0.0.1'))) {
      apiOrigin = apiOrigin.replace(/localhost|127\.0\.0\.1/g, '10.0.2.2');
   }
}

const API_ORIGIN = apiOrigin;

// Socket.IO expects http(s) endpoint; use origin directly
const SOCKET_HTTP_URL = API_ORIGIN || (() => {
  try {
    const u = new URL(API_BASE);
    return `${u.protocol}//${u.host}`;
  } catch {
    // Fallback; in practice .env.android or .env.device must be set
    if (Capacitor.getPlatform() === 'android') {
        return 'http://10.0.2.2:5000';
    }
    return 'http://localhost:5000';
  }
})();

class SocketService {
  constructor() {
    this.socket = null;
    this.reconnectAttempts = 0;
    this.maxReconnectAttempts = 10;
    this.listeners = new Map();
  }

  connect(token) {
    // Ensure we are not creating multiple connections
    if (this.socket?.connected) {
      return this.socket;
    }

    // Disconnect existing socket if any
    if (this.socket) {
      this.socket.removeAllListeners();
      this.socket.disconnect();
    }

    if (process.env.NODE_ENV === 'development') {
      console.log('🔌 Connecting socket to:', SOCKET_HTTP_URL);
    }
    
    this.socket = io(SOCKET_HTTP_URL, { 
      auth: { token },
      transports: ['websocket', 'polling'], // Prefer websocket
      upgrade: true,
      rememberUpgrade: true,
      reconnection: true,
      reconnectionAttempts: this.maxReconnectAttempts,
      reconnectionDelay: 1000,
      reconnectionDelayMax: 5000,
      randomizationFactor: 0.5,
      timeout: 20000,
      autoConnect: true,
      // Performance options
      forceNew: false,
      multiplex: true,
      // Buffer management
      closeOnBeforeunload: true
    });

    this.socket.on('connect', () => {
      this.reconnectAttempts = 0;
      if (process.env.NODE_ENV === 'development') {
        console.log('✅ Connected to server via Socket.IO');
      }
    });
    
    this.socket.on('connect_error', (err) => {
      this.reconnectAttempts++;
      if (process.env.NODE_ENV === 'development') {
        console.error('❌ Socket connection error:', err.message);
      }
      
      // Exponential backoff for reconnection
      if (this.reconnectAttempts < this.maxReconnectAttempts) {
        const delay = Math.min(1000 * Math.pow(2, this.reconnectAttempts), 30000);
        setTimeout(() => {
          if (!this.socket?.connected) {
            this.socket?.connect();
          }
        }, delay);
      }
    });

    this.socket.on('disconnect', (reason) => {
      if (process.env.NODE_ENV === 'development') {
        console.log('Disconnected from server:', reason);
      }
      
      // Auto-reconnect for certain disconnect reasons
      if (reason === 'io server disconnect') {
        // Server initiated disconnect, try to reconnect
        setTimeout(() => this.socket?.connect(), 1000);
      }
    });

    // Handle reconnection
    this.socket.on('reconnect', (attemptNumber) => {
      if (process.env.NODE_ENV === 'development') {
        console.log('🔄 Reconnected after', attemptNumber, 'attempts');
      }
      this.reconnectAttempts = 0;
    });

    // Handle batch status updates for better performance
    this.socket.on('message_status_batch', (data) => {
      if (data?.updates) {
        data.updates.forEach(update => {
          this.socket.emit('message_status_update', {
            ...update,
            conversationId: data.conversationId
          });
        });
      }
    });

    return this.socket;
  }

  disconnect() {
    if (this.socket) {
      this.socket.removeAllListeners();
      this.socket.disconnect();
      this.socket = null;
    }
    this.reconnectAttempts = 0;
  }

  getSocket() {
    return this.socket;
  }

  isConnected() {
    return this.socket?.connected ?? false;
  }

  // Emit with acknowledgment and timeout
  emitWithAck(event, data, timeout = 5000) {
    return new Promise((resolve, reject) => {
      if (!this.socket?.connected) {
        reject(new Error('Socket not connected'));
        return;
      }

      const timer = setTimeout(() => {
        reject(new Error('Socket emit timeout'));
      }, timeout);

      this.socket.emit(event, data, (response) => {
        clearTimeout(timer);
        if (response?.error) {
          reject(new Error(response.error));
        } else {
          resolve(response);
        }
      });
    });
  }
}

export default new SocketService();
