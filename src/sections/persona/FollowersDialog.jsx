import { useCallback, useEffect, useState } from 'react';

import Avatar from '@mui/material/Avatar';
import Box from '@mui/material/Box';
import ButtonBase from '@mui/material/ButtonBase';
import CircularProgress from '@mui/material/CircularProgress';
import Dialog from '@mui/material/Dialog';
import DialogTitle from '@mui/material/DialogTitle';
import IconButton from '@mui/material/IconButton';
import List from '@mui/material/List';
import ListItem from '@mui/material/ListItem';
import ListItemAvatar from '@mui/material/ListItemAvatar';
import ListItemText from '@mui/material/ListItemText';
import Tab from '@mui/material/Tab';
import Tabs from '@mui/material/Tabs';
import Typography from '@mui/material/Typography';

import {
  listPublicPersonaConnections,
  listPublicPersonaFollowers,
  listPublicPersonaFollowing,
} from '../../api/services/personaResources';
import { Iconify } from '../../components/iconify';
import { useTranslate } from '../../locales';
import { RouterLink } from '../../routes/components/RouterLink';
import { paths } from '../../routes/paths';

// ----------------------------------------------------------------------

const TAB_KEYS = ['followers', 'following', 'connections'];

export function FollowersDialog({ open, onClose, personaId, initialTab = 0 }) {
  const { t } = useTranslate('feed');
  const [tab, setTab] = useState(initialTab);
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (open) setTab(initialTab);
  }, [open, initialTab]);

  const loadTab = useCallback(async () => {
    if (!open || !personaId) return;
    setLoading(true);
    try {
      const fetchers = [
        listPublicPersonaFollowers,
        listPublicPersonaFollowing,
        listPublicPersonaConnections,
      ];
      const data = await fetchers[tab](personaId);
      setItems(Array.isArray(data) ? data : []);
    } catch {
      setItems([]);
    } finally {
      setLoading(false);
    }
  }, [open, personaId, tab]);

  useEffect(() => {
    loadTab();
  }, [loadTab]);

  return (
    <Dialog open={open} onClose={onClose} maxWidth="xs" fullWidth>
      <DialogTitle component="div" sx={{ display: 'flex', alignItems: 'center', pr: 1 }}>
        <Typography variant="h6" sx={{ flexGrow: 1 }}>
          {t(`personaProfile.${TAB_KEYS[tab]}`)}
        </Typography>
        <IconButton onClick={onClose} size="small">
          <Iconify icon="solar:close-circle-linear" width={22} />
        </IconButton>
      </DialogTitle>

      <Tabs
        value={tab}
        onChange={(_, v) => setTab(v)}
        sx={{ px: 2, borderBottom: 1, borderColor: 'divider' }}
      >
        <Tab label={t('personaProfile.followers')} />
        <Tab label={t('personaProfile.following')} />
        <Tab label={t('personaProfile.connections')} />
      </Tabs>

      {loading ? (
        <Box sx={{ display: 'flex', justifyContent: 'center', py: 6 }}>
          <CircularProgress size={28} />
        </Box>
      ) : items.length === 0 ? (
        <Typography variant="body2" color="text.secondary" textAlign="center" sx={{ py: 6 }}>
          {t('personaProfile.noResults')}
        </Typography>
      ) : (
        <List sx={{ maxHeight: 400, overflow: 'auto' }}>
          {items.map((persona) => (
            <ListItem
              key={persona.id}
              component={ButtonBase}
              onClick={onClose}
              sx={{
                px: 2.5,
                py: 1,
                textAlign: 'left',
                width: '100%',
              }}
            >
              <ListItemAvatar>
                <Avatar
                  component={RouterLink}
                  href={paths.persona.profile(persona.id)}
                  src={persona.avatarUrl || undefined}
                  alt={persona.displayName}
                  sx={{
                    width: 40,
                    height: 40,
                    bgcolor: 'primary.main',
                    color: 'primary.contrastText',
                    textDecoration: 'none',
                  }}
                >
                  {(persona.displayName || '?').charAt(0).toUpperCase()}
                </Avatar>
              </ListItemAvatar>
              <ListItemText
                primary={
                  <Typography
                    component={RouterLink}
                    href={paths.persona.profile(persona.id)}
                    variant="subtitle2"
                    sx={{ color: 'text.primary', textDecoration: 'none', '&:hover': { textDecoration: 'underline' } }}
                  >
                    {persona.displayName}
                  </Typography>
                }
                secondary={persona.headline}
              />
            </ListItem>
          ))}
        </List>
      )}
    </Dialog>
  );
}
