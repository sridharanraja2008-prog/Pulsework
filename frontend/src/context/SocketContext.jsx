import { useCallback, useEffect, useRef, useState } from 'react';
import { io } from 'socket.io-client';
import { SocketContext } from '@/context/SocketContextValue';
import { useAuth } from '@/hooks/useAuth';
import {
  TOKEN_STORAGE_KEY,
  fetchActivities,
  fetchNotifications,
  markAllNotificationsRead,
  markNotificationRead,
} from '@/lib/api';

function resolveSocketUrl() {
  const explicit = String(import.meta.env.VITE_SOCKET_URL || '').trim();
  if (explicit) return explicit;
  const apiBase = String(import.meta.env.VITE_API_BASE_URL || '')
    .trim()
    .replace(/\/+$/, '');
  if (apiBase && /^https?:\/\//i.test(apiBase)) {
    return apiBase.replace(/\/api$/i, '');
  }
  return '/';
}

const SOCKET_URL = resolveSocketUrl();

function prependUnique(list, item, maxItems = 50) {
  const itemId = item?.id || item?._id;
  if (!itemId) return list;
  if (list.some((existing) => (existing.id || existing._id) === itemId)) {
    return list;
  }
  return [item, ...list].slice(0, maxItems);
}

export function SocketProvider({ children }) {
  const { user, isAuthenticated } = useAuth();
  const [connected, setConnected] = useState(false);
  const [activities, setActivities] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [toasts, setToasts] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(false);
  const [socketInstance, setSocketInstance] = useState(null);
  const socketRef = useRef(null);
  const seenToastIdsRef = useRef(new Set());

  const dismissToast = useCallback((id) => {
    if (!id) return;
    setToasts((prev) => prev.filter((t) => (t.id || t._id) !== id));
  }, []);

  const pushToast = useCallback((item) => {
    const id = item?.id || item?._id;
    if (!id || seenToastIdsRef.current.has(id)) return;
    seenToastIdsRef.current.add(id);

    setToasts((prev) => [item, ...prev].slice(0, 4));
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => (t.id || t._id) !== id));
    }, 5000);
  }, []);

  const refreshFeed = useCallback(async () => {
    if (!isAuthenticated) return;
    setLoading(true);
    try {
      const [activityData, notificationData] = await Promise.all([
        fetchActivities({ limit: 30 }),
        fetchNotifications({ limit: 40 }),
      ]);
      setActivities(Array.isArray(activityData) ? activityData : []);
      const notifList = Array.isArray(notificationData?.notifications)
        ? notificationData.notifications
        : [];
      setNotifications(notifList);
      setUnreadCount(
        typeof notificationData?.unreadCount === 'number'
          ? notificationData.unreadCount
          : notifList.filter((n) => n.unread).length
      );
    } catch {
      // Ignore transient network errors during background refresh
    } finally {
      setLoading(false);
    }
  }, [isAuthenticated]);

  useEffect(() => {
    if (!isAuthenticated || !user) {
      if (socketRef.current) {
        socketRef.current.removeAllListeners();
        socketRef.current.disconnect();
        socketRef.current = null;
      }
      return undefined;
    }

    let active = true;
    const token =
      typeof window !== 'undefined'
        ? window.localStorage.getItem(TOKEN_STORAGE_KEY)
        : '';

    const socket = io(SOCKET_URL, {
      withCredentials: true,
      auth: token ? { token } : undefined,
      transports: ['websocket', 'polling'],
      autoConnect: true,
    });

    socketRef.current = socket;

    const handleConnect = () => {
      if (!active) return;
      setConnected(true);
      setSocketInstance(socket);
    };

    const handleDisconnect = () => {
      if (!active) return;
      setConnected(false);
    };

    const handleActivityNew = (activity) => {
      if (!active || !activity) return;
      setActivities((prev) => prependUnique(prev, activity, 50));
      pushToast(activity);
    };

    const handleNotificationNew = (notification) => {
      if (!active || !notification) return;
      const notifId = notification.id || notification._id;
      pushToast(notification);
      setNotifications((prev) => {
        if (!notifId || prev.some((n) => (n.id || n._id) === notifId)) {
          return prev;
        }
        setUnreadCount((count) => count + 1);
        return [{ ...notification, unread: true }, ...prev].slice(0, 50);
      });
    };

    socket.on('connect', handleConnect);
    socket.on('disconnect', handleDisconnect);
    socket.on('activity:new', handleActivityNew);
    socket.on('notification:new', handleNotificationNew);

    Promise.all([
      fetchActivities({ limit: 30 }),
      fetchNotifications({ limit: 40 }),
    ])
      .then(([activityData, notificationData]) => {
        if (!active) return;
        setActivities(Array.isArray(activityData) ? activityData : []);
        const notifList = Array.isArray(notificationData?.notifications)
          ? notificationData.notifications
          : [];
        setNotifications(notifList);
        setUnreadCount(
          typeof notificationData?.unreadCount === 'number'
            ? notificationData.unreadCount
            : notifList.filter((n) => n.unread).length
        );
      })
      .catch(() => {});

    return () => {
      active = false;
      socket.off('connect', handleConnect);
      socket.off('disconnect', handleDisconnect);
      socket.off('activity:new', handleActivityNew);
      socket.off('notification:new', handleNotificationNew);
      socket.removeAllListeners();
      socket.disconnect();
      if (socketRef.current === socket) {
        socketRef.current = null;
      }
      setConnected(false);
      setSocketInstance(null);
    };
  }, [isAuthenticated, user, pushToast]);

  const markAsRead = useCallback(async (id) => {
    if (!id) return;
    setNotifications((prev) =>
      prev.map((n) => ((n.id || n._id) === id ? { ...n, unread: false } : n))
    );
    setUnreadCount((prev) => Math.max(0, prev - 1));
    try {
      await markNotificationRead(id);
    } catch {
      // Ignore errors
    }
  }, []);

  const markAllAsRead = useCallback(async () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, unread: false })));
    setUnreadCount(0);
    try {
      await markAllNotificationsRead();
    } catch {
      // Ignore errors
    }
  }, []);

  return (
    <SocketContext.Provider
      value={{
        socket: isAuthenticated ? socketInstance : null,
        connected: isAuthenticated ? connected : false,
        activities: isAuthenticated ? activities : [],
        notifications: isAuthenticated ? notifications : [],
        toasts: isAuthenticated ? toasts : [],
        unreadCount: isAuthenticated ? unreadCount : 0,
        loading,
        markAsRead,
        markAllAsRead,
        dismissToast,
        refreshFeed,
      }}
    >
      {children}
    </SocketContext.Provider>
  );
}
