import { useCallback, useEffect, useState } from 'react';

import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import CircularProgress from '@mui/material/CircularProgress';
import IconButton from '@mui/material/IconButton';
import ListItem from '@mui/material/ListItem';
import ListItemButton from '@mui/material/ListItemButton';
import ListItemText from '@mui/material/ListItemText';
import Typography from '@mui/material/Typography';

import { getApiErrorMessage } from '../../api/axios';
import { deleteConversation, listConversations } from '../../api/services/aiService';
import { Iconify } from '../../components/iconify';
import { useTranslate } from '../../locales';
import { formatDateTime } from '../../utils/formatTime';

// ----------------------------------------------------------------------

export function AssistantHistory({ currentId, onOpen, onDeleted }) {
  const { t } = useTranslate('assistant');
  const [items, setItems] = useState([]);
  const [cursor, setCursor] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const load = useCallback(
    async (cursorId) => {
      setLoading(true);
      setError(null);
      try {
        const page = await listConversations(cursorId);
        // A conversation gets its title with the first answer, so one without a title is empty
        const next = (page?.items ?? []).filter((item) => item.title);
        setItems((current) => (cursorId ? [...current, ...next] : next));
        setCursor(page?.hasNext ? page.nextCursor : null);
      } catch (cause) {
        setError(getApiErrorMessage(cause, t('error.load')));
      } finally {
        setLoading(false);
      }
    },
    [t]
  );

  useEffect(() => {
    load();
  }, [load]);

  const handleDelete = async (id) => {
    if (!window.confirm(t('history.deleteConfirm'))) return;
    try {
      await deleteConversation(id);
      setItems((current) => current.filter((item) => item.id !== id));
      onDeleted(id);
    } catch (cause) {
      setError(getApiErrorMessage(cause, t('error.delete')));
    }
  };

  return (
    <Box sx={{ flex: '1 1 auto', overflowY: 'auto', p: 1 }}>
      {error && (
        <Alert severity="error" sx={{ m: 1 }}>
          {error}
        </Alert>
      )}

      {!loading && !error && items.length === 0 && (
        <Typography color="text.secondary" sx={{ py: 8, textAlign: 'center' }}>
          {t('history.empty')}
        </Typography>
      )}

      {items.map((item) => (
        <ListItem
          key={item.id}
          component="div"
          disablePadding
          secondaryAction={
            <IconButton
              edge="end"
              onClick={() => handleDelete(item.id)}
              aria-label={t('history.delete')}
              title={t('history.delete')}
            >
              <Iconify icon="solar:trash-bin-trash-linear" />
            </IconButton>
          }
        >
          <ListItemButton
            selected={item.id === currentId}
            onClick={() => onOpen(item.id)}
            sx={{ borderRadius: 1 }}
          >
            <ListItemText
              primary={item.title}
              secondary={formatDateTime(item.updatedAt)}
              slotProps={{ primary: { noWrap: true, variant: 'body2' } }}
            />
          </ListItemButton>
        </ListItem>
      ))}

      <Box sx={{ py: 2, textAlign: 'center' }}>
        {loading && <CircularProgress size={24} />}
        {!loading && cursor != null && (
          <Button size="small" color="inherit" onClick={() => load(cursor)}>
            {t('history.more')}
          </Button>
        )}
      </Box>
    </Box>
  );
}
