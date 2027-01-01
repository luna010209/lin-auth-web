import { useCallback, useEffect, useState } from 'react';
import { enqueueSnackbar } from 'notistack';

import Avatar from '@mui/material/Avatar';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import CircularProgress from '@mui/material/CircularProgress';
import Divider from '@mui/material/Divider';
import IconButton from '@mui/material/IconButton';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';

import { Iconify } from '../../components/iconify';
import { NetworkLabels } from '../../components/networkToggle/NetworkLabels';
import { getApiErrorMessage } from '../../api/axios';
import { fetchPersona } from '../../api/services/personaService';
import {
  listPublicPersonaConnections,
  listPublicPersonaFollowers,
  listPublicPersonaFollowing,
} from '../../api/services/personaResources';
import { useTranslate } from '../../locales';
import { formatDateTime } from '../../utils/formatTime';
import { resolvePersonaAvatarUrl } from '../../utils/personaMedia';
import { RouterLink } from '../../routes/components/RouterLink';
import { paths } from '../../routes/paths';
import { FollowersDialog } from './FollowersDialog';

// ----------------------------------------------------------------------

function StatItem({ label, value, onClick }) {
  return (
    <Stack
      alignItems="center"
      onClick={onClick}
      sx={{
        minWidth: 56,
        cursor: onClick ? 'pointer' : 'default',
        borderRadius: 1,
        px: 1,
        py: 0.5,
        '&:hover': onClick ? { bgcolor: 'action.hover' } : {},
      }}
    >
      <Typography variant="h6">{value}</Typography>
      <Typography variant="caption" color="text.secondary">
        {label}
      </Typography>
    </Stack>
  );
}

// ----------------------------------------------------------------------

export function PersonaDetailPanel({ personaId, avatarCacheBust, onClose, onEdit }) {
  const { t } = useTranslate('persona');
  const tf = useCallback((key) => t(`label.${key}`), [t]);
  const m = useCallback((key) => t(`message.${key}`), [t]);

  const [loading, setLoading] = useState(true);
  const [meta, setMeta] = useState(null);
  const [stats, setStats] = useState({ followers: 0, following: 0, connections: 0 });
  const [dialogOpen, setDialogOpen] = useState(false);
  const [dialogTab, setDialogTab] = useState(0);

  useEffect(() => {
    if (!personaId) return undefined;

    let cancelled = false;
    setLoading(true);

    Promise.all([
      fetchPersona(personaId),
      listPublicPersonaFollowers(personaId).catch(() => []),
      listPublicPersonaFollowing(personaId).catch(() => []),
      listPublicPersonaConnections(personaId).catch(() => []),
    ])
      .then(([persona, followers, following, connections]) => {
        if (cancelled) return;
        setMeta(persona);
        setStats({
          followers: Array.isArray(followers) ? followers.length : 0,
          following: Array.isArray(following) ? following.length : 0,
          connections: Array.isArray(connections) ? connections.length : 0,
        });
      })
      .catch((error) => {
        if (cancelled) return;
        enqueueSnackbar(getApiErrorMessage(error, m('loadDetailFail')), { variant: 'error' });
        onClose?.();
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [personaId, m, onClose]);

  const openDialog = (tabIndex) => {
    setDialogTab(tabIndex);
    setDialogOpen(true);
  };

  const avatarUrl = resolvePersonaAvatarUrl(meta, avatarCacheBust);
  const name = meta?.displayName?.trim() || '';

  return (
    <>
      <Card
        sx={{
          position: { lg: 'sticky' },
          top: { lg: 88 },
          border: (theme) => `1px solid ${theme.palette.divider}`,
        }}
      >
        <CardContent sx={{ p: { xs: 2, md: 2.5 } }}>
          {/* Header */}
          <Stack direction="row" sx={{ alignItems: 'flex-start', justifyContent: 'space-between' }}>
            <Typography variant="h6" noWrap>
              {loading ? tf('detailTitle') : name || tf('detailTitle')}
            </Typography>
            {onClose && (
              <IconButton size="small" onClick={onClose} aria-label={tf('cancel')}>
                <Iconify icon="mingcute:close-line" />
              </IconButton>
            )}
          </Stack>

          {loading ? (
            <Box sx={{ display: 'flex', justifyContent: 'center', py: 6 }}>
              <CircularProgress size={32} />
            </Box>
          ) : (
            <Stack spacing={2} sx={{ mt: 2 }}>
              {/* Avatar + Info */}
              <Stack alignItems="center" spacing={1}>
                <Avatar
                  src={avatarUrl || undefined}
                  alt={name}
                  sx={{
                    width: 80,
                    height: 80,
                    fontSize: 32,
                    fontWeight: 600,
                    bgcolor: 'primary.main',
                    color: 'primary.contrastText',
                  }}
                >
                  {name.charAt(0).toUpperCase() || null}
                </Avatar>

                <Typography variant="subtitle1">{name}</Typography>

                {meta?.headline && (
                  <Typography variant="body2" color="text.secondary" textAlign="center">
                    {meta.headline}
                  </Typography>
                )}

                <NetworkLabels network={meta?.network} />

                {meta?.createdAt && (
                  <Typography variant="caption" color="text.disabled">
                    {tf('createdAt')}: {formatDateTime(meta.createdAt)}
                  </Typography>
                )}
              </Stack>

              <Divider />

              {/* Stats */}
              <Stack direction="row" justifyContent="center" spacing={3}>
                <StatItem label={t('studio.social.followers')} value={stats.followers} onClick={() => openDialog(0)} />
                <StatItem label={t('studio.social.following')} value={stats.following} onClick={() => openDialog(1)} />
                <StatItem label={t('studio.social.connections')} value={stats.connections} onClick={() => openDialog(2)} />
              </Stack>

              <Divider />

              {/* Actions */}
              <Stack spacing={1}>
                <Button
                  variant="contained"
                  fullWidth
                  startIcon={<Iconify icon="solar:pen-bold" width={18} />}
                  onClick={() => onEdit?.(personaId)}
                >
                  {tf('edit')}
                </Button>

                <Button
                  component={RouterLink}
                  href={paths.persona.profile(personaId)}
                  variant="outlined"
                  fullWidth
                  startIcon={<Iconify icon="solar:eye-bold" width={18} />}
                >
                  {t('studio.viewProfile')}
                </Button>

                <Button
                  component={RouterLink}
                  href={paths.persona.studio(personaId)}
                  variant="soft"
                  color="secondary"
                  fullWidth
                  startIcon={<Iconify icon="solar:widget-4-bold" width={18} />}
                >
                  {t('studio.openStudio')}
                </Button>
              </Stack>
            </Stack>
          )}
        </CardContent>
      </Card>

      <FollowersDialog
        open={dialogOpen}
        onClose={() => setDialogOpen(false)}
        personaId={personaId}
        initialTab={dialogTab}
      />
    </>
  );
}
