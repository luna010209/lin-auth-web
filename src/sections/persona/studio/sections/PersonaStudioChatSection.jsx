import { useCallback, useEffect, useState } from 'react';
import { enqueueSnackbar } from 'notistack';

import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Card from '@mui/material/Card';
import CircularProgress from '@mui/material/CircularProgress';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';

import { getApiErrorMessage } from '../../../../api/axios';
import {
  listPersonaChats,
  openPersonaChat,
} from '../../../../api/services/personaChatService';
import { EmptyContent } from '../../../../components/emptyContent/EmptyContent';
import { useTranslate } from '../../../../locales';
import { formatDateTime } from '../../../../utils/formatTime';

export function PersonaStudioChatSection({ personaId }) {
  const { t } = useTranslate('persona');
  const s = useCallback((key) => t(`studio.${key}`), [t]);
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [peerId, setPeerId] = useState('');
  const [opening, setOpening] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const page = await listPersonaChats(personaId, { limit: 30 });
      setItems(page?.items ?? []);
    } catch (error) {
      enqueueSnackbar(getApiErrorMessage(error, s('loadFail')), { variant: 'error' });
      setItems([]);
    } finally {
      setLoading(false);
    }
  }, [personaId, s]);

  useEffect(() => {
    load();
  }, [load]);

  const handleOpen = async () => {
    const id = Number(peerId);
    if (!Number.isFinite(id) || id <= 0) {
      enqueueSnackbar(s('chat.peerRequired'), { variant: 'warning' });
      return;
    }
    try {
      setOpening(true);
      await openPersonaChat(personaId, id);
      setPeerId('');
      await load();
      enqueueSnackbar(s('chat.opened'), { variant: 'success' });
    } catch (error) {
      enqueueSnackbar(getApiErrorMessage(error, s('saveFail')), { variant: 'error' });
    } finally {
      setOpening(false);
    }
  };

  return (
    <Box>
      <Typography variant="h5" sx={{ mb: 2 }}>
        {s('nav.chat')}
      </Typography>

      <Card sx={{ p: 2, mb: 2 }}>
        <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1}>
          <TextField
            size="small"
            label={s('chat.peerPersonaId')}
            value={peerId}
            onChange={(e) => setPeerId(e.target.value)}
            fullWidth
          />
          <Button variant="contained" disabled={opening} onClick={handleOpen}>
            {s('chat.open')}
          </Button>
        </Stack>
        <Typography variant="caption" color="text.secondary" sx={{ mt: 1, display: 'block' }}>
          {s('chat.hint')}
        </Typography>
      </Card>

      {loading ? (
        <Box sx={{ py: 6, display: 'flex', justifyContent: 'center' }}>
          <CircularProgress />
        </Box>
      ) : items.length === 0 ? (
        <EmptyContent title={s('chat.empty')} />
      ) : (
        <Stack spacing={1.5}>
          {items.map((chat) => (
            <Card key={chat.chatId} sx={{ p: 2 }}>
              <Typography variant="subtitle2">
                {s('chat.thread')} #{chat.chatId}
                {chat.peerDisplayName ? ` · ${chat.peerDisplayName}` : ''}
              </Typography>
              <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
                {chat.lastMessagePreview || s('chat.noPreview')}
              </Typography>
              {chat.lastMessageAt && (
                <Typography variant="caption" color="text.disabled">
                  {formatDateTime(chat.lastMessageAt)}
                </Typography>
              )}
            </Card>
          ))}
        </Stack>
      )}
    </Box>
  );
}