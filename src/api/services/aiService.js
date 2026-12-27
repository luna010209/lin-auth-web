import { aiApi, unwrapApiData } from '../axios';

// ----------------------------------------------------------------------

/** Code of this app in lin-ai. The chat history shows only conversations with this code. */
const PRODUCT = 'PROFILE';

export const createConversation = async () =>
  unwrapApiData(await aiApi.post('/ai/conversation', { product: PRODUCT }));

export const listConversations = async (cursorId) =>
  unwrapApiData(await aiApi.get('/ai/conversation', { params: { product: PRODUCT, cursorId } }));

/** Newest first, without action results. */
export const listConversationMessages = async (conversationId, cursorId) =>
  unwrapApiData(await aiApi.get(`/ai/conversation/${conversationId}`, { params: { cursorId } }));

export const deleteConversation = async (conversationId) => {
  await aiApi.delete(`/ai/conversation/${conversationId}`);
};

/** Returns { reply, action }. The action is null when there is only a reply. */
export const askAssistant = async (body) => unwrapApiData(await aiApi.post('/ai/assistant', body));

/** Saves what happened after a form, so the assistant knows it at the next message. */
export const saveActionResult = async (conversationId, action, content) => {
  await aiApi.post(`/ai/conversation/${conversationId}/result`, { action, content });
};
