import { useEffect, useRef, useState } from 'react';

import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Drawer from '@mui/material/Drawer';
import IconButton from '@mui/material/IconButton';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';

import { PageDocumentTitle } from '../../components/documentTitle/PageDocumentTitle';
import { Iconify } from '../../components/iconify';
import { useTranslate } from '../../locales';
import { useParams } from '../../routes/hooks/useParams';
import { useRouter } from '../../routes/hooks/useRouter';
import { paths } from '../../routes/paths';
import { AssistantChat } from './AssistantChat';
import { AssistantHistory } from './AssistantHistory';
import { AssistantMascot } from './AssistantMascot';
import { useAssistantChat } from './useAssistantChat';
import { useChatMood } from './useChatMood';

// ----------------------------------------------------------------------

const LIST_WIDTH = 280;
const CHAT_WIDTH = 760;

/** Keeps the address (`/ai/12`) and the open chat the same, whichever of them changes. */
function useChatAddress(chat) {
  const params = useParams();
  const router = useRouter();
  const urlId = Number(params.conversationId) || null;
  const { conversationId, openConversation, reset } = chat;
  const lastUrlId = useRef(undefined);
  const lastChatId = useRef(conversationId);

  // The address changed: a click in the list, "New chat", the Back button or a new visit
  useEffect(() => {
    const isFirst = lastUrlId.current === undefined;
    if (lastUrlId.current === urlId) return;
    lastUrlId.current = urlId;
    if (urlId === conversationId) return;

    if (urlId != null) openConversation(urlId);
    else if (isFirst) router.replace(paths.ai.chat(conversationId));
    else reset();
  });

  // The chat changed: its first message, a deleted chat or another persona
  useEffect(() => {
    if (lastChatId.current === conversationId) return;
    lastChatId.current = conversationId;
    if (conversationId !== urlId) router.replace(paths.ai.chat(conversationId));
  });

  return {
    open: (id) => router.push(paths.ai.chat(id)),
    startNew: () => (urlId == null ? reset() : router.push(paths.ai.root)),
  };
}

/** The full LIN AI page: the chat list on the left and the open chat on the right. */
export function AssistantView() {
  const { t } = useTranslate('assistant');
  const chat = useAssistantChat();
  const { mood, showWelcome, setIsTyping } = useChatMood(chat);
  const address = useChatAddress(chat);
  const [listOpen, setListOpen] = useState(false);

  const { persona, status, entries } = chat;
  // Leaving a chat now would hide whether the change was saved
  const locked = status === 'saving';
  // A new answer can add a chat to the list or give it a title
  const lastAnswerId = entries.findLast(
    (entry) => entry.kind === 'assistant' && entry.id.startsWith('new-')
  )?.id;

  const startNew = () => {
    address.startNew();
    setListOpen(false);
  };

  const chatList = (
    <>
      <Box sx={{ p: 1.5 }}>
        <Button
          fullWidth
          variant="outlined"
          color="inherit"
          onClick={startNew}
          disabled={locked}
          startIcon={<Iconify icon="solar:pen-new-square-linear" />}
        >
          {t('newChat')}
        </Button>
      </Box>
      <AssistantHistory
        currentId={chat.conversationId}
        refreshKey={lastAnswerId}
        disabled={locked}
        onOpen={(id) => {
          address.open(id);
          setListOpen(false);
        }}
        onDeleted={(id) => {
          if (id === chat.conversationId) chat.reset();
        }}
      />
    </>
  );

  return (
    <Box
      sx={{
        display: 'flex',
        height: {
          xs: 'calc(100dvh - 2 * var(--social-bar-height) - env(safe-area-inset-bottom))',
          md: '100dvh',
        },
      }}
    >
      <PageDocumentTitle title={t('title')} />

      <Box
        component="aside"
        aria-label={t('history.title')}
        sx={(theme) => ({
          width: LIST_WIDTH,
          flexShrink: 0,
          display: { xs: 'none', md: 'flex' },
          flexDirection: 'column',
          borderRight: `1px solid ${theme.vars.palette.divider}`,
        })}
      >
        {chatList}
      </Box>

      <Drawer
        open={listOpen}
        onClose={() => setListOpen(false)}
        sx={{ display: { md: 'none' } }}
        slotProps={{
          paper: {
            'aria-label': t('history.title'),
            sx: { width: LIST_WIDTH, display: 'flex', flexDirection: 'column' },
          },
        }}
      >
        {chatList}
      </Drawer>

      <Stack sx={{ flex: '1 1 auto', minWidth: 0 }}>
        <Stack
          direction="row"
          sx={(theme) => ({
            px: 1.5,
            py: 1,
            minHeight: 64,
            flexShrink: 0,
            alignItems: 'center',
            borderBottom: `1px solid ${theme.vars.palette.divider}`,
          })}
        >
          <IconButton
            onClick={() => setListOpen(true)}
            aria-label={t('history.title')}
            title={t('history.title')}
            sx={{ display: { md: 'none' } }}
          >
            <Iconify icon="solar:history-linear" width={22} />
          </IconButton>
          {!showWelcome && <AssistantMascot mood={mood} />}
          <Box sx={{ flexGrow: 1, minWidth: 0, px: 0.5 }}>
            <Typography variant="subtitle1" component="h1" noWrap>
              {t('title')}
            </Typography>
            {persona && (
              <Typography variant="caption" color="text.secondary" noWrap component="p">
                {t('actingAs', { name: persona.displayName || t('card.untitled') })}
              </Typography>
            )}
          </Box>
        </Stack>

        <AssistantChat
          chat={chat}
          mood={mood}
          showWelcome={showWelcome}
          onTypingChange={setIsTyping}
          maxWidth={CHAT_WIDTH}
        />
      </Stack>
    </Box>
  );
}
