import { createContext } from 'react';

export const SocketContext = createContext({
  socket: null,
  connected: false,
  activities: [],
  notifications: [],
  toasts: [],
  unreadCount: 0,
  loading: false,
  markAsRead: async () => {},
  markAllAsRead: async () => {},
  dismissToast: () => {},
  refreshFeed: async () => {},
});
