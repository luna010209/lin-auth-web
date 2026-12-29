import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Chip from '@mui/material/Chip';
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
import { AssistantMascot } from './AssistantMascot';
import { isAppPage, isPartlySaved } from './assistantActions';

// ----------------------------------------------------------------------

/** lin-ai's limit for one user message. */
const MAX_MESSAGE_LENGTH = 4000;
const NOTE_SEVERITY = { note: 'success', info: 'info', problem: 'warning' };
const SUGGESTIONS = ['writePost', 'improvePersona', 'findPosts'];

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

/** An answer of the assistant. Only pages of this app are links; other addresses and images stay text. */
function AnswerText({ text, onOpenLink }) {
  const components = useMemo(
    () => ({
      a: ({ href, children }) =>
        isAppPage(href) ? (
          <Link
            component={RouterLink}
            href={href}
            onClick={onOpenLink}
            underline="always"
            sx={{ color: 'inherit', fontWeight: 600 }}
          >
            {children}
          </Link>
        ) : (
          children
        ),
      img: ({ alt }) => alt,
    }),
    [onOpenLink]
  );

  return (
    <MarkdownContent
      enableGfm
      components={components}
      sx={{ '& ul, & ol': { pl: 2.5, my: 0.75 } }}
    >
      {text}
    </MarkdownContent>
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
        <AnswerText text={text} onOpenLink={onOpenLink} />
      )}
    </Box>
  );
}

function Composer({ onSend, onTypingChange, disabled, placeholder, sendLabel, px }) {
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
        px,
        pt: 1.5,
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

/** The messages, the open form and the text box. `maxWidth` keeps them in the middle of a wide page. */
export function AssistantChat({
  chat,
  mood,
  showWelcome,
  onTypingChange,
  onOpenLink,
  maxWidth,
}) {
  const { t } = useTranslate('assistant');
  const listRef = useRef(null);
  // The list is created again each time the chat opens, so it has to start at the newest message.
  const setListRef = useCallback((node) => {
    listRef.current = node;
    if (node) node.scrollTop = node.scrollHeight;
  }, []);

  const { persona, entries, status, error, card } = chat;
  const busy = status !== 'idle';
  const lastEntryId = entries.at(-1)?.id;
  const cardName = card?.name;

  useEffect(() => {
    const list = listRef.current;
    if (list) list.scrollTop = list.scrollHeight;
  }, [lastEntryId, cardName, status, error]);

  const centered = (space) =>
    maxWidth
      ? (theme) => `max(${theme.spacing(space)}, calc((100% - ${maxWidth}px) / 2))`
      : space;

  return (
    <>
      <Stack ref={setListRef} spacing={1.5} sx={{ flex: '1 1 auto', overflowY: 'auto', py: 2, px: centered(2) }}>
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
            onOpenLink={onOpenLink}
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
            <AssistantMascot mood="think" />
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
        onTypingChange={onTypingChange}
        disabled={busy || !persona || isPartlySaved(card)}
        placeholder={t(persona ? 'placeholder' : 'noPersona')}
        sendLabel={t('send')}
        px={centered(1.5)}
      />
    </>
  );
}
