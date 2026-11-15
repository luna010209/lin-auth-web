import { authPrivateApi, unwrapApiData } from '../axios';
import { fileToApiByteArray } from '../../utils/fileBytes';

// ----------------------------------------------------------------------

function segmentApi(segment) {
  const base = (personaId) => `/persona/${personaId}/${segment}`;

  return {
    list: async (personaId) => unwrapApiData(await authPrivateApi.get(base(personaId))),
    get: async (personaId, itemId) =>
      unwrapApiData(await authPrivateApi.get(`${base(personaId)}/${itemId}`)),
    create: async (personaId, body) =>
      unwrapApiData(await authPrivateApi.post(base(personaId), body)),
    update: async (personaId, itemId, body) => {
      await authPrivateApi.put(`${base(personaId)}/${itemId}`, body);
    },
    remove: async (personaId, itemId) => {
      await authPrivateApi.delete(`${base(personaId)}/${itemId}`);
    },
    reorder: async (personaId, orderBody) => {
      await authPrivateApi.put(`${base(personaId)}/reorder`, orderBody);
    },
  };
}

export const personaEducationApi = segmentApi('education');
export const personaExperienceApi = segmentApi('experience');
export const personaHobbyApi = segmentApi('hobby');
export const personaLanguageApi = segmentApi('language');
export const personaSkillApi = segmentApi('skill');
export const personaProjectApi = segmentApi('project');
export const personaWebsiteApi = segmentApi('website');
export const personaCertificateApi = segmentApi('certificate');

// ----------------------------------------------------------------------

export const listPersonaFollowing = async (personaId) =>
  unwrapApiData(await authPrivateApi.get(`/persona/${personaId}/following`));

export const listPersonaFollowers = async (personaId) =>
  unwrapApiData(await authPrivateApi.get(`/persona/${personaId}/following/followers`));

export const followPersona = async (personaId, followingPersonaId) =>
  unwrapApiData(
    await authPrivateApi.post(`/persona/${personaId}/following`, { followingPersonaId })
  );

export const unfollowPersona = async (personaId, followingPersonaId) => {
  await authPrivateApi.delete(`/persona/${personaId}/following/${followingPersonaId}`);
};

export const sendConnectionRequest = async (personaId, receiverPersonaId) =>
  unwrapApiData(
    await authPrivateApi.post(`/persona/${personaId}/connecting`, { receiverPersonaId })
  );

export const respondConnectionRequest = async (personaId, connectingId, status) => {
  await authPrivateApi.put(`/persona/${personaId}/connecting/${connectingId}/status`, { status });
};

// ----------------------------------------------------------------------

export const listPersonaProducts = async () =>
  unwrapApiData(await authPrivateApi.get('/persona/product'));

export const getPersonaProduct = async (product) =>
  unwrapApiData(await authPrivateApi.get(`/persona/product/${product}`));

export const setPersonaProduct = async (personaId, product) =>
  unwrapApiData(await authPrivateApi.put('/persona/product', { personaId, product }));

// ----------------------------------------------------------------------

export const listPersonaPosts = async (personaId, params = {}) =>
  unwrapApiData(await authPrivateApi.get(`/persona/${personaId}/post`, { params }));

export const createPersonaPost = async (personaId, body) =>
  unwrapApiData(await authPrivateApi.post(`/persona/${personaId}/post`, body));

export const updatePersonaPost = async (personaId, postId, body) => {
  await authPrivateApi.put(`/persona/${personaId}/post/${postId}`, body);
};

export const listPersonaFeed = async (personaId, params = {}) =>
  unwrapApiData(await authPrivateApi.get(`/persona/${personaId}/feed`, { params }));

export const listSavedPosts = async (personaId, params = {}) =>
  unwrapApiData(await authPrivateApi.get(`/persona/${personaId}/saved-post`, { params }));

export const savePost = async (personaId, postId) =>
  unwrapApiData(await authPrivateApi.post(`/persona/${personaId}/post/${postId}/save`));

export const unsavePost = async (personaId, postId) => {
  await authPrivateApi.delete(`/persona/${personaId}/post/${postId}/save`);
};

export const reactToPost = async (personaId, postId, reaction) =>
  unwrapApiData(
    await authPrivateApi.post(`/persona/${personaId}/post/${postId}/like`, { reaction })
  );

export const removePostReaction = async (personaId, postId) => {
  await authPrivateApi.delete(`/persona/${personaId}/post/${postId}/like`);
};

export const listPostComments = async (personaId, postId, params = {}) =>
  unwrapApiData(
    await authPrivateApi.get(`/persona/${personaId}/post/${postId}/comment`, { params })
  );

export const createPostComment = async (personaId, postId, body) =>
  unwrapApiData(await authPrivateApi.post(`/persona/${personaId}/post/${postId}/comment`, body));

export const updatePostComment = async (personaId, postId, commentId, body) => {
  await authPrivateApi.put(`/persona/${personaId}/post/${postId}/comment/${commentId}`, body);
};

export const deletePostComment = async (personaId, postId, commentId) => {
  await authPrivateApi.delete(`/persona/${personaId}/post/${postId}/comment/${commentId}`);
};

// ----------------------------------------------------------------------

export const createPersonaCertificateWithFile = async (personaId, fields, file) => {
  const payload = { ...fields };
  if (file) {
    const content = await fileToApiByteArray(file);
    payload.contentType = file.type || 'application/pdf';
    payload.content = content;
  }
  return personaCertificateApi.create(personaId, payload);
};

export const updatePersonaCertificateWithFile = async (personaId, certificateId, fields, file) => {
  const payload = { ...fields };
  if (file) {
    const content = await fileToApiByteArray(file);
    payload.contentType = file.type || 'application/pdf';
    payload.content = content;
  }
  await personaCertificateApi.update(personaId, certificateId, payload);
};