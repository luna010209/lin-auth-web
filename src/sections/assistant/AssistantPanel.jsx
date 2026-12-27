import { useCallback, useEffect, useRef, useState } from 'react';

import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Chip from '@mui/material/Chip';
import CircularProgress from '@mui/material/CircularProgress';
import Drawer from '@mui/material/Drawer';
import IconButton from '@mui/material/IconButton';
import InputBase from '@mui/material/InputBase';
import Link from '@mui/material/Link';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';

import { Iconify } from '../../components/iconify';
import { MarkdownContent } from '../../components/markdown/MarkdownContent';
import { useTranslate } from '../../locales';
import { RouterLink } from '../../routes/components/RouterLink';
import { AssistantActionCard } from './AssistantActionCard';
import { AssistantHistory } from './AssistantHistory';
import { AssistantMascot } from './AssistantMascot';
import { isPartlySaved } from './assistantActions';
import { useAssistant } from './useAssistant';

// ----------------------------------------------------------------------

/** lin-ai's limit for one user message. */
const MAX_MESSAGE_LENGTH = 4000;
const NOTE_SEVERITY = { note: 'success', info: 'info', problem: 'warning' };
const SUGGESTIONS = ['writePost', 'improvePersona', 'findPosts'];
/** How the mascot reacts to a new chat entry, and for how long. */
const REACTIONS = {
  assistant: { mood: 'talk', duration: 2000 },
  link: { mood: 'talk', duration: 2000 },
  note: { mood: 'happy', duration: 2500 },
};

/** The mascot's mood. A finished change is shown first, even while its result is still being saved. */
function useMascotMood(lastEntry, busy, isTyping) {
  const [endedId, setEndedId] = useState(null);
  const entryId = lastEntry?.id;
  // Messages from an opened chat are not new, so the mascot does not react to them
  const reaction = entryId?.startsWith('new-') ? REACTIONS[lastEntry.kind] : undefined;
  const duration = reaction?.duration;

  useEffect(() => {
    if (!duration) return undefined;
    const timer = setTimeout(() => setEndedId(entryId), duration);
    return () => clearTimeout(timer);
  }, [entryId, duration]);

  const mood = endedId === entryId ? undefined : reaction?.mood;
  if (mood === 'happy') return mood;
  if (busy) return 'think';
  return mood ?? (isTyping ? 'listen' : 'idle');
}

/** Shows the full address, but moves inside the app without loading it again. */
function PageLink({ path, onClick }) {
  return (
    <Link
      component={RouterLink}
      href={path}
      onClick={onClick}
      variant="body2"
      underline="always"
      sx={{ color: 'inherit', overflowWrap: 'anywhere' }}
    >
      {`${window.location.origin}${path}`}
    </Link>
  );
}

function ChatEntry({ kind, text, path, onOpenLink }) {
  if (kind === 'link') {
    return (
      <Box
        sx={(theme) => ({
          px: 1.5,
          py: 1,
          borderRadius: 2,
          border: `1px solid ${theme.vars.palette.divider}`,
        })}
      >
        <Typography variant="subtitle2">{text}</Typography>
        <PageLink path={path} onClick={onOpenLink} />
      </Box>
    );
  }

  if (NOTE_SEVERITY[kind]) {
    return (
      <Alert severity={NOTE_SEVERITY[kind]} sx={{ py: 0 }}>
        {text}
        {path && (
          <Box>
            <PageLink path={path} onClick={onOpenLink} />
          </Box>
        )}
      </Alert>
    );
  }

  const isUser = kind === 'user';

  return (
    <Box
      sx={{
        maxWidth: '88%',
        px: 1.5,
        py: 1,
        borderRadius: 2,
        typography: 'body2',
        overflowWrap: 'anywhere',
        alignSelf: isUser ? 'flex-end' : 'flex-start',
        bgcolor: isUser ? 'text.primary' : 'action.hover',
        color: isUser ? 'background.paper' : 'text.primary',
        ...(isUser && { whiteSpace: 'pre-wrap' }),
      }}
    >
      {isUser ? (
        text
      ) : (
        <MarkdownContent enableGfm sx={{ '& ul, & ol': { pl: 2.5, my: 0.75 } }}>
          {text}
        </MarkdownContent>
      )}
    </Box>
  );
}

function Composer({ onSend, onTypingChange, disabled, placeholder, sendLabel }) {
  const [text, setText] = useState('');
  const hasText = Boolean(text.trim());
  const canSend = hasText && !disabled;

  useEffect(() => {
    onTypingChange(hasText);
    return () => onTypingChange(false);
  }, [hasText, onTypingChange]);

  const submit = () => {
    if (!canSend) return;
    onSend(text.trim());
    setText('');
  };

  return (
    <Stack
      direction="row"
      spacing={1}
      sx={(theme) => ({
        p: 1.5,
        pb: 'calc(12px + env(safe-area-inset-bottom))',
        alignItems: 'flex-end',
        borderTop: `1px solid ${theme.vars.palette.divider}`,
      })}
    >
      <InputBase
        value={text}
        onChange={(event) => setText(event.target.value.slice(0, MAX_MESSAGE_LENGTH))}
        onKeyDown={(event) => {
          // While typing Korean, Japanese or Chinese, Enter only finishes the word
          if (event.key !== 'Enter' || event.shiftKey || event.nativeEvent.isComposing) return;
          event.preventDefault();
          submit();
        }}
        placeholder={placeholder}
        inputProps={{ 'aria-label': placeholder }}
        multiline
        maxRows={6}
        fullWidth
        autoFocus
        sx={{ px: 1.5, py: 1, borderRadius: 2, bgcolor: 'action.hover', typography: 'body2' }}
      />
      <IconButton onClick={submit} disabled={!canSend} aria-label={sendLabel} title={sendLabel}>
        <Iconify icon="solar:plain-2-bold" width={24} />
      </IconButton>
    </Stack>
  );
}

/** Chat with lin-ai. It stays mounted while closed, so the conversation is still there. */
export function AssistantPanel({ open, onClose }) {
  const { t } = useTranslate('assistant');
  const chat = useAssistant();
  const [historyOpen, setHistoryOpen] = useState(false);
  const [isTyping, setIsTyping] = useState(false);
  const listRef = useRef(null);
  // The list is created again each time the panel opens, so it has to start at the newest message.
  const setListRef = useCallback((node) => {
    listRef.current = node;
    if (node) node.scrollTop = node.scrollHeight;
  }, []);

  const { persona, entries, status, error, card } = chat;
  const busy = status !== 'idle';
  const lastEntry = entries.at(-1);
  const lastEntryId = lastEntry?.id;
  const cardName = card?.name;
  const mood = useMascotMood(lastEntry, busy, isTyping);
  const showWelcome = entries.length === 0 && !busy && !error;

  useEffect(() => {
    const list = listRef.current;
    if (list) list.scrollTop = list.scrollHeight;
  }, [lastEntryId, cardName, status, error]);

  const startNew = () => {
    chat.reset();
    setHistoryOpen(false);
  };

  const headerButton = (icon, label, onClick, disabled) => (
    <IconButton onClick={onClick} disabled={disabled} aria-label={label} title={label}>
      <Iconify icon={icon} width={22} />
    </IconButton>
  );

  const renderChat = () => (
    <>
      <Stack ref={setListRef} spacing={1.5} sx={{ flex: '1 1 auto', overflowY: 'auto', p: 2 }}>
        {chat.hasOlder && (
          <Button size="small" color="inherit" onClick={chat.loadOlder} disabled={busy}>
            {t('older')}
          </Button>
        )}

        {showWelcome && (
          <Stack spacing={2} sx={{ py: 6, alignItems: 'center', textAlign: 'center' }}>
            <AssistantMascot mood={mood} size={120} />
            <Typography variant="h6">{t('empty.title')}</Typography>
            <Typography variant="body2" color="text.secondary">
              {t('empty.description')}
            </Typography>
            <Stack spacing={1} sx={{ alignItems: 'center' }}>
              {SUGGESTIONS.map((key) => (
                <Chip
                  key={key}
                  variant="outlined"
                  label={t(`suggestion.${key}`)}
                  onClick={() => chat.send(t(`suggestion.${key}`))}
                  disabled={!persona}
                />
              ))}
            </Stack>
          </Stack>
        )}

        {entries.map((entry) => (
          <ChatEntry
            key={entry.id}
            kind={entry.kind}
            text={entry.text}
            path={entry.path}
            onOpenLink={onClose}
          />
        ))}

        {card && (
          <AssistantActionCard
            card={card}
            onChange={chat.setCard}
            onSubmit={chat.submitCard}
            onCancel={chat.closeCard}
            saving={status === 'saving'}
            busy={busy}
          />
        )}

        {busy && status !== 'saving' && (
          <Stack direction="row" spacing={1} role="status" sx={{ alignItems: 'center' }}>
            <CircularProgress size={16} color="inherit" />
            <Typography variant="body2" color="text.secondary">
              {t(`status.${status}`)}
            </Typography>
          </Stack>
        )}

        {error && (
          <Alert
            severity="error"
            action={
              error.retry && (
                <Button size="small" color="inherit" onClick={chat.retry} disabled={busy}>
                  {t('retry')}
                </Button>
              )
            }
          >
            {error.message}
          </Alert>
        )}
      </Stack>

      <Composer
        onSend={chat.send}
        onTypingChange={setIsTyping}
        disabled={busy || !persona || isPartlySaved(card)}
        placeholder={t(persona ? 'placeholder' : 'noPersona')}
        sendLabel={t('send')}
      />
    </>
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
        renderChat()
      )}
    </Drawer>
  );
}
