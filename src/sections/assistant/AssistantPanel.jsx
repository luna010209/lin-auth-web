import { useState } from 'react';

import Box from '@mui/material/Box';
import Drawer from '@mui/material/Drawer';
import IconButton from '@mui/material/IconButton';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';

import { Iconify } from '../../components/iconify';
import { useTranslate } from '../../locales';
import { AssistantChat } from './AssistantChat';
import { AssistantHistory } from './AssistantHistory';
import { AssistantMascot } from './AssistantMascot';
import { useAssistantChat } from './useAssistantChat';
import { useChatMood } from './useChatMood';

// ----------------------------------------------------------------------

/** The small chat panel that the mascot opens. */
export function AssistantPanel({ open, onClose }) {
  const { t } = useTranslate('assistant');
  const chat = useAssistantChat();
  const { mood, showWelcome, setIsTyping } = useChatMood(chat);
  const [historyOpen, setHistoryOpen] = useState(false);

  const { persona, status } = chat;
  const busy = status !== 'idle';

  const startNew = () => {
    chat.reset();
    setHistoryOpen(false);
  };

  const headerButton = (icon, label, onClick, disabled) => (
    <IconButton onClick={onClick} disabled={disabled} aria-label={label} title={label}>
      <Iconify icon={icon} width={22} />
    </IconButton>
  );

  return (
    <Drawer
      anchor="right"
      open={open}
      onClose={onClose}
      slotProps={{
        paper: {
          'aria-label': t('title'),
          sx: { width: { xs: 1, sm: 440 }, display: 'flex', flexDirection: 'column' },
        },
      }}
    >
      <Stack
        direction="row"
        sx={(theme) => ({
          px: 1.5,
          py: 1,
          alignItems: 'center',
          borderBottom: `1px solid ${theme.vars.palette.divider}`,
        })}
      >
        {historyOpen &&
          headerButton('solar:arrow-left-linear', t('back'), () => setHistoryOpen(false))}
        {!historyOpen && !showWelcome && <AssistantMascot mood={mood} />}
        <Box sx={{ flexGrow: 1, minWidth: 0, px: 0.5 }}>
          <Typography variant="subtitle1" noWrap>
            {t(historyOpen ? 'history.title' : 'title')}
          </Typography>
          {!historyOpen && persona && (
            <Typography variant="caption" color="text.secondary" noWrap component="p">
              {t('actingAs', { name: persona.displayName || t('card.untitled') })}
            </Typography>
          )}
        </Box>
        {headerButton('solar:pen-new-square-linear', t('newChat'), startNew, status === 'saving')}
        {!historyOpen &&
          headerButton('solar:history-linear', t('history.title'), () => setHistoryOpen(true), busy)}
        {headerButton('mingcute:close-line', t('close'), onClose)}
      </Stack>

      {historyOpen ? (
        <AssistantHistory
          currentId={chat.conversationId}
          onOpen={(id) => {
            chat.openConversation(id);
            setHistoryOpen(false);
          }}
          onDeleted={(id) => {
            if (id === chat.conversationId) chat.reset();
          }}
        />
      ) : (
        <AssistantChat
          chat={chat}
          mood={mood}
          showWelcome={showWelcome}
          onTypingChange={setIsTyping}
          onOpenLink={onClose}
        />
      )}
    </Drawer>
  );
}
