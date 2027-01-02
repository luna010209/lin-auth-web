import { authPrivateApi, authPublicApi, unwrapApiData } from '../axios';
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

// Profile

export const getPublicPersonaProfile = async (personaId) =>
  unwrapApiData(await authPublicApi.get(`/public/persona/${personaId}`));

export const listPublicPersonaPosts = async (personaId) =>
  unwrapApiData(await authPublicApi.get(`/public/persona/${personaId}/post`));

export const getPersonaProfile = async (personaId, viewerPersonaId) =>
  unwrapApiData(
    await authPrivateApi.get(`/persona/${personaId}/profile`, {
      params: viewerPersonaId ? { viewerPersonaId } : {},
    })
  );

export const listPublicPersonaFollowers = async (personaId) =>
  unwrapApiData(await authPublicApi.get(`/public/persona/${personaId}/followers`));

export const listPublicPersonaFollowing = async (personaId) =>
  unwrapApiData(await authPublicApi.get(`/public/persona/${personaId}/following`));

export const listPublicPersonaConnections = async (personaId) =>
  unwrapApiData(await authPublicApi.get(`/public/persona/${personaId}/connections`));

export const getPublicPersonaInfo = async (personaId) =>
  unwrapApiData(await authPublicApi.get(`/public/persona/${personaId}/info`));

// Following / Connecting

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

/** Any post the persona can see, not only its own. */
export const getPersonaPost = async (personaId, postId) =>
  unwrapApiData(await authPrivateApi.get(`/persona/${personaId}/post/${postId}`));

/** Build POST /persona/{id}/post body (network, title, description, optional image files). */
export async function buildPersonaPostCreateBody({
  network,
  privacy,
  title,
  description,
  imageFiles = [],
} = {}) {
  const body = { network, privacy: privacy || 'PUBLIC' };
  const trimmedTitle = typeof title === 'string' ? title.trim() : '';
  const trimmedDescription = typeof description === 'string' ? description.trim() : '';

  if (trimmedTitle) body.title = trimmedTitle;
  if (trimmedDescription) body.description = trimmedDescription;

  const files = Array.isArray(imageFiles) ? imageFiles.filter((f) => f instanceof File) : [];
  if (files.length > 0) {
    body.images = await Promise.all(
      files.map(async (file) => {
        const content = await fileToApiByteArray(file);
        if (!content) {
          throw new Error('Image file is empty or invalid');
        }
        return {
          contentType: file.type || 'image/jpeg',
          content,
        };
      })
    );
  }

  return body;
}

export const createPersonaPost = async (personaId, body) =>
  unwrapApiData(await authPrivateApi.post(`/persona/${personaId}/post`, body));

/** Create post from text fields and optional local image files. */
export const createPersonaPostWithMedia = async (personaId, fields, imageFiles) => {
  const body = await buildPersonaPostCreateBody({ ...fields, imageFiles });
  return createPersonaPost(personaId, body);
};

export const updatePersonaPost = async (personaId, postId, body) => {
  await authPrivateApi.put(`/persona/${personaId}/post/${postId}`, body);
};

/** Permanent: the post cannot be restored. */
export const deletePersonaPost = async (personaId, postId) => {
  await authPrivateApi.delete(`/persona/${personaId}/post/${postId}`);
};

export const listPersonaFeed = async (personaId, params = {}) =>
  unwrapApiData(await authPrivateApi.get(`/persona/${personaId}/feed`, { params }));

// For people who are not logged in
export const listPublicFeed = async (params = {}) =>
  unwrapApiData(await authPublicApi.get('/public/feed', { params }));

export const getPublicPost = async (postId) =>
  unwrapApiData(await authPublicApi.get(`/public/post/${postId}`));

export const listPublicPostComments = async (postId, params = {}) =>
  unwrapApiData(await authPublicApi.get(`/public/post/${postId}/comment`, { params }));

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

// ----------------------------------------------------------------------
// Story

export const listStoryGroups = async (personaId, params = {}) =>
  unwrapApiData(await authPrivateApi.get(`/persona/${personaId}/story/feed`, { params }));

export const createPersonaStory = async (personaId, body) =>
  unwrapApiData(await authPrivateApi.post(`/persona/${personaId}/story`, body));

export const createPersonaStoryWithMedia = async (personaId, { network, text, privacy }, file) => {
  const body = { network, text: text?.trim() || undefined, privacy: privacy || 'PUBLIC' };
  if (file) {
    body.contentType = file.type || 'image/jpeg';
    body.content = await fileToApiByteArray(file);
  }
  return createPersonaStory(personaId, body);
};

export const markStoryViewed = async (personaId, storyId) => {
  await authPrivateApi.post(`/persona/${personaId}/story/${storyId}/view`);
};

export const deleteStory = async (personaId, storyId) => {
  await authPrivateApi.delete(`/persona/${personaId}/story/${storyId}`);
};

// ----------------------------------------------------------------------
// Reel

export const listReelFeed = async (personaId, params = {}) =>
  unwrapApiData(await authPrivateApi.get(`/persona/${personaId}/reel/feed`, { params }));

export const createPersonaReel = async (personaId, body) =>
  unwrapApiData(await authPrivateApi.post(`/persona/${personaId}/reel`, body));

export const createPersonaReelWithMedia = async (
  personaId,
  { network, privacy, caption, durationSeconds, trimStartMs, trimEndMs, overlayText, overlayPosition },
  file,
) => {
  const body = {
    network,
    privacy: privacy || 'PUBLIC',
    caption: caption?.trim() || undefined,
    durationSeconds,
    trimStartMs,
    trimEndMs,
    overlayText,
    overlayPosition,
  };
  if (file) {
    body.contentType = file.type || 'video/mp4';
    body.content = await fileToApiByteArray(file);
  }
  return createPersonaReel(personaId, body);
};

export const recordReelView = async (personaId, reelId) => {
  await authPrivateApi.post(`/persona/${personaId}/reel/${reelId}/view`);
};

export const deleteReel = async (personaId, reelId) => {
  await authPrivateApi.delete(`/persona/${personaId}/reel/${reelId}`);
};

// ----------------------------------------------------------------------

export const updatePersonaCertificateWithFile = async (personaId, certificateId, fields, file) => {
  const payload = { ...fields };
  if (file) {
    const content = await fileToApiByteArray(file);
    payload.contentType = file.type || 'application/pdf';
    payload.content = content;
  }
  await personaCertificateApi.update(personaId, certificateId, payload);
};