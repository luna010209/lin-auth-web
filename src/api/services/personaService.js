import { authPrivateApi, unwrapApiData } from '../axios';
import { fileToApiByteArray } from '../../utils/fileBytes';

export const fetchPersonas = async () => unwrapApiData(await authPrivateApi.get('/persona'));

export const fetchInactivePersonas = async () =>
  unwrapApiData(await authPrivateApi.get('/persona', { params: { active: false } }));

export const fetchPersona = async (personaId) =>
  unwrapApiData(await authPrivateApi.get(`/persona/${personaId}`));

export const createPersona = async (body) => {
  const data = unwrapApiData(await authPrivateApi.post('/persona', body));
  if (typeof data === 'number' && Number.isFinite(data)) {
    return data;
  }
  if (typeof data === 'string' && /^\d+$/.test(data.trim())) {
    return Number(data.trim());
  }
  return data;
};

export const updatePersona = async (personaId, body) => {
  await authPrivateApi.put(`/persona/${personaId}`, body);
};

export const updatePersonaAvatar = async (personaId, file) => {
  const content = await fileToApiByteArray(file);
  if (!content) {
    throw new Error('Avatar file is empty or invalid');
  }

  const contentType = file.type || 'image/jpeg';

  await authPrivateApi.put(`/persona/${personaId}/avatar`, {
    contentType,
    content,
  });
};

/** Deactivates the persona. Its data is kept, and activatePersona restores it. */
export const deletePersona = async (personaId) => {
  await authPrivateApi.delete(`/persona/${personaId}`);
};

export const activatePersona = async (personaId) => {
  await authPrivateApi.put(`/persona/${personaId}/activate`);
};
