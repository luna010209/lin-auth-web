import { authPrivateApi, unwrapApiData } from '../axios';

const chatBase = (personaId) => `/persona/${personaId}/chat`;

export const listPersonaChats = async (personaId, params = {}) =>
  unwrapApiData(await authPrivateApi.get(chatBase(personaId), { params }));

export const getPersonaChat = async (personaId, chatId) =>
  unwrapApiData(await authPrivateApi.get(`${chatBase(personaId)}/${chatId}`));

export const openPersonaChat = async (personaId, peerPersonaId) =>
  unwrapApiData(
    await authPrivateApi.post(chatBase(personaId), { peerPersonaId })
  );

export const markPersonaChatRead = async (personaId, chatId, messageId) =>
  unwrapApiData(
    await authPrivateApi.patch(`${chatBase(personaId)}/${chatId}/read`, null, {
      params: { messageId },
    })
  );

export const setPersonaChatArchived = async (personaId, chatId, archived) =>
  unwrapApiData(
    await authPrivateApi.patch(`${chatBase(personaId)}/${chatId}/archived`, null, {
      params: { archived },
    })
  );

export const setPersonaChatStranger = async (personaId, chatId, stranger) =>
  unwrapApiData(
    await authPrivateApi.patch(`${chatBase(personaId)}/${chatId}/stranger`, null, {
      params: { stranger },
    })
  );

export const deletePersonaChat = async (personaId, chatId) => {
  await authPrivateApi.delete(`${chatBase(personaId)}/${chatId}`);
};

export const listPersonaChatMessages = async (personaId, chatId, params = {}) =>
  unwrapApiData(
    await authPrivateApi.get(`${chatBase(personaId)}/${chatId}/message`, { params })
  );