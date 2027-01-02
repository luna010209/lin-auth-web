import { authPrivateApi, unwrapApiData } from '../axios';

export const fetchNotifications = async (personaId, limit = 20) =>
  unwrapApiData(await authPrivateApi.get(`/persona/${personaId}/notification`, { params: { limit } }));

export const fetchUnreadCount = async (personaId) =>
  unwrapApiData(await authPrivateApi.get(`/persona/${personaId}/notification/unread-count`));

export const markNotificationRead = async (personaId, notificationId) =>
  unwrapApiData(await authPrivateApi.put(`/persona/${personaId}/notification/${notificationId}/read`));

export const markAllNotificationsRead = async (personaId) =>
  unwrapApiData(await authPrivateApi.put(`/persona/${personaId}/notification/read-all`));
