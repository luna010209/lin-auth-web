import dayjs from 'dayjs';
import { useCallback, useEffect, useRef, useState } from 'react';

import { getApiErrorMessage } from '../../api/axios';
import {
  askAssistant,
  createConversation,
  listConversationMessages,
  saveActionResult,
} from '../../api/services/aiService';
import { useTranslate } from '../../locales';
import { useActivePersona } from '../persona/context/ActivePersonaContext';
import {
  ACTIONS,
  OPEN_PAGE,
  SERVICE,
  TargetNotFoundError,
  isPersonaAction,
  isSameCard,
  isSearch,
  prepareCard,
  resolvePage,
  resultPath,
  runChange,
  runSearch,
  toDraft,
} from './assistantActions';

// ----------------------------------------------------------------------

/** lin-ai stops after 5 results for one user message. */
const MAX_SEARCHES = 5;

let lastEntryId = 0;
const toEntry = (kind, text, path) => {
  lastEntryId += 1;
  return { id: `new-${lastEntryId}`, kind, text, path };
};

const toHistoryEntries = (page) =>
  (page?.items ?? [])
    .map((message) => ({
      id: `saved-${message.id}`,
      kind: message.role === 'USER' ? 'user' : 'assistant',
      text: message.content,
    }))
    .reverse();

function buildContext(persona, language) {
  const headline = persona.headline ? `, headline '${persona.headline}'` : '';
  const type = persona.network ? `, type ${persona.network}` : '';
  return (
    `Today: ${dayjs().format('YYYY-MM-DD')}. ` +
    `Current persona: id ${persona.id}, name ${persona.displayName || 'not set'}${headline}${type}. ` +
    `App language: ${language.toUpperCase()}.`
  );
}

/** One chat with lin-ai: the messages, the searches and the open action form. */
export function useAssistant() {
  const { t, currentLang } = useTranslate('assistant');
  const { activePersona: persona, refresh, bumpDataVersion } = useActivePersona();
  const personaId = persona?.id ?? null;

  const [conversationId, setConversationId] = useState(null);
  const [entries, setEntries] = useState([]); // { id, kind: user | assistant | link | note | info | problem, text, path }
  const [olderCursor, setOlderCursor] = useState(null);
  const [status, setStatus] = useState('idle'); // idle | thinking | searching | saving | loading
  const [error, setError] = useState(null); // { message, retry }
  const [card, setCard] = useState(null);

  // An answer that arrives after the chat was changed or closed must not appear in the new one.
  const runRef = useRef(0);
  const chatPersonaRef = useRef(personaId);
  const keepChatRef = useRef(false);

  const addEntry = (kind, text, path) => {
    if (text) setEntries((current) => [...current, toEntry(kind, text, path)]);
  };

  const reset = useCallback(() => {
    runRef.current += 1;
    setConversationId(null);
    setEntries([]);
    setOlderCursor(null);
    setStatus('idle');
    setError(null);
    setCard(null);
  }, []);

  // A new persona gets a new chat, so a post cannot go to the wrong one. The chat stays only when
  // it deactivated its own persona, so the user can still read the answer.
  useEffect(() => {
    if (personaId == null || chatPersonaRef.current === personaId) return;
    const isFirstLoad = chatPersonaRef.current == null;
    chatPersonaRef.current = personaId;
    if (keepChatRef.current) {
      keepChatRef.current = false;
      return;
    }
    if (!isFirstLoad) reset();
  }, [personaId, reset]);

  /** Tells the assistant what happened. The change itself is done, so an error here is not shown. */
  const saveResult = async (id, name, result) => {
    if (id == null) return;
    try {
      await saveActionResult(id, name, JSON.stringify(result));
    } catch {
      // The assistant does not know about it, but the user sees the note in the chat
    }
  };

  const openCard = async (action, id, isCurrent) => {
    try {
      const next = await prepareCard(action, persona);
      if (!next || !isCurrent()) return;
      setCard((current) => (isSameCard(current, next) ? { ...next, files: current.files } : next));
    } catch (cause) {
      const isNotFound = cause instanceof TargetNotFoundError;
      const message = isNotFound
        ? t(isPersonaAction(action.name) ? 'error.personaNotFound' : 'error.postNotFound')
        : getApiErrorMessage(cause, t('error.load'));
      if (!isCurrent()) return;
      setCard(null);
      addEntry('problem', message);
      await saveResult(id, action.name, {
        success: false,
        error: isNotFound ? 'Not found. Search again for the correct id.' : message,
      });
    }
  };

  const showLink = async (action, id, isCurrent) => {
    let result;
    try {
      const link = await resolvePage(action.data, personaId);
      if (!link || !isCurrent()) return;
      addEntry('link', link.name || t(`page.${link.page}`), link.path);
      result = { success: true, info: 'The app shows the link to the user.' };
    } catch (cause) {
      if (!isCurrent()) return;
      const message =
        cause instanceof TargetNotFoundError
          ? t('error.personaNotFound')
          : getApiErrorMessage(cause, t('error.load'));
      addEntry('problem', message);
      result = { success: false, error: message };
    }
    await saveResult(id, action.name, result);
  };

  const ask = async (firstMessage, firstSearches) => {
    runRef.current += 1;
    const run = runRef.current;
    const isCurrent = () => run === runRef.current;

    let message = firstMessage;
    let searches = firstSearches;
    setError(null);
    setStatus('thinking');

    try {
      let id = conversationId;
      if (id == null) {
        id = await createConversation();
        if (!isCurrent()) return;
        setConversationId(id);
      }

      for (;;) {
        const answer = await askAssistant({
          conversationId: id,
          service: SERVICE,
          context: buildContext(persona, currentLang.value),
          actions: ACTIONS,
          messages: [message],
          draft: toDraft(card),
        });
        if (!isCurrent()) return;
        addEntry('assistant', answer?.reply);

        const action = answer?.action;
        if (!action) break;

        if (action.name === OPEN_PAGE) {
          await showLink(action, id, isCurrent);
          break;
        }

        if (!isSearch(action.name)) {
          await openCard(action, id, isCurrent);
          break;
        }

        if (searches >= MAX_SEARCHES) {
          setError({ message: t('error.tooManySearches') });
          break;
        }

        setStatus('searching');
        const content = await runSearch(action, persona);
        if (!isCurrent()) return;
        searches += 1;
        message = { role: 'RESULT', action: action.name, content };
        setStatus('thinking');
      }
    } catch (cause) {
      if (!isCurrent()) return;
      setError({
        message: getApiErrorMessage(cause, t('error.answer')),
        retry: { message, searches },
      });
    }

    if (isCurrent()) setStatus('idle');
  };

  const send = (text) => {
    addEntry('user', text);
    ask({ role: 'USER', content: text }, 0);
  };

  const retry = () => ask(error.retry.message, error.retry.searches);

  /** Reloads the open page, and the persona list when a persona changed. */
  const refreshApp = async (name) => {
    if (isPersonaAction(name)) await refresh();
    bumpDataVersion();
  };

  const submitCard = async () => {
    const run = runRef.current;
    const isCurrent = () => run === runRef.current;
    const { name, target } = card;

    setStatus('saving');
    setCard({ ...card, error: null, failed: [] });

    try {
      const { result, saved, failed } = await runChange(card);

      if (name === 'DEACTIVATE_PERSONA' && target.id === personaId) {
        keepChatRef.current = true;
      }
      if (failed.length > 0) {
        if (isCurrent()) setCard({ ...card, saved, failed, error: null });
      } else {
        const path = resultPath(card, result) ?? undefined;
        if (isCurrent()) {
          setCard(null);
          addEntry('note', t(`action.${name}.done`), path);
        }
        await saveResult(conversationId, name, { success: true, path, ...result });
      }
      await refreshApp(name);
    } catch (cause) {
      const message = getApiErrorMessage(cause, t('error.save'));
      if (isCurrent()) setCard({ ...card, error: message, failed: [] });
      await saveResult(conversationId, name, { success: false, error: message });
    }

    if (isCurrent()) setStatus('idle');
  };

  /** Closes the form. Details that failed stay unsaved. */
  const closeCard = async () => {
    const run = runRef.current;
    const { name, saved, failed } = card;
    const isPartial = failed.length > 0;

    setCard(null);
    setStatus('saving');
    addEntry('info', t(isPartial ? 'note.partial' : 'note.cancelled'));
    await saveResult(
      conversationId,
      name,
      isPartial
        ? {
            success: Boolean(saved.personaId) || saved.items.length > 0,
            personaId: saved.personaId ?? card.target?.id,
            notSaved: failed.map(({ item, message }) => `${item}: ${message}`),
          }
        : { success: false, error: 'The user cancelled it.' }
    );
    if (run === runRef.current) setStatus('idle');
  };

  const loadMessages = async (id, cursorId, onLoaded) => {
    const run = runRef.current;
    setStatus('loading');
    try {
      const page = await listConversationMessages(id, cursorId);
      if (run !== runRef.current) return;
      onLoaded(toHistoryEntries(page));
      setOlderCursor(page?.hasNext ? page.nextCursor : null);
    } catch (cause) {
      if (run !== runRef.current) return;
      setError({ message: getApiErrorMessage(cause, t('error.load')) });
    }
    setStatus('idle');
  };

  const openConversation = (id) => {
    reset();
    setConversationId(id);
    loadMessages(id, undefined, setEntries);
  };

  const loadOlder = () =>
    loadMessages(conversationId, olderCursor, (older) =>
      setEntries((current) => [...older, ...current])
    );

  return {
    persona,
    conversationId,
    entries,
    hasOlder: olderCursor != null,
    status,
    error,
    card,
    setCard,
    send,
    retry,
    submitCard,
    closeCard,
    reset,
    openConversation,
    loadOlder,
  };
}
