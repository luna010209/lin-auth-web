import { authPrivateApi, unwrapApiData } from '../axios';

/** GET /auth/admin/users/overview — requires ROLE_ADMIN */
export const fetchAdminUserOverview = async () =>
  unwrapApiData(await authPrivateApi.get('/auth/admin/users/overview'));

/** GET /auth/admin/users?from=&to= — requires ROLE_ADMIN */
export const fetchAdminUserStats = async (params = {}) =>
  unwrapApiData(await authPrivateApi.get('/auth/admin/users', { params }));

/** POST /auth/users/lookup — resolve display fields by auth user ids */
export const lookupAuthUsers = async (ids) =>
  unwrapApiData(await authPrivateApi.post('/auth/users/lookup', { ids }));

/** GET /auth/users/{userId}/exists */
export const checkAuthUserExists = async (userId) => {
  await authPrivateApi.get(`/auth/users/${userId}/exists`);
};