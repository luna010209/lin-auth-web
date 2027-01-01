import { useCallback, useEffect, useState } from 'react';
import { useParams } from 'react-router';
import { enqueueSnackbar } from 'notistack';

import Avatar from '@mui/material/Avatar';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Card from '@mui/material/Card';
import CircularProgress from '@mui/material/CircularProgress';
import Container from '@mui/material/Container';
import Divider from '@mui/material/Divider';
import Stack from '@mui/material/Stack';
import Tab from '@mui/material/Tab';
import Tabs from '@mui/material/Tabs';
import Typography from '@mui/material/Typography';

import { getApiErrorMessage } from '../../api/axios';
import {
  followPersona,
  getPersonaProfile,
  listPublicPersonaPosts,
  sendConnectionRequest,
  unfollowPersona,
} from '../../api/services/personaResources';
import { Iconify } from '../../components/iconify';
import { NetworkLabels } from '../../components/networkToggle/NetworkLabels';
import { useTranslate } from '../../locales';
import { resolvePersonaAvatarUrl } from '../../utils/personaMedia';
import { useActivePersona } from './context/ActivePersonaContext';
import { FollowersDialog } from './FollowersDialog';
import { PostCard } from '../feed/PostCard';

// ----------------------------------------------------------------------

function StatItem({ label, value, onClick }) {
  return (
    <Stack
      alignItems="center"
      onClick={onClick}
      sx={{
        minWidth: 64,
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

export function PersonaProfileView() {
  const { personaId } = useParams();
  const { t } = useTranslate('feed');
  const { activePersona } = useActivePersona();

  const [profile, setProfile] = useState(null);
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState(0);
  const [actionLoading, setActionLoading] = useState(false);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [dialogTab, setDialogTab] = useState(0);

  const openDialog = (tabIndex) => {
    setDialogTab(tabIndex);
    setDialogOpen(true);
  };

  const isSelf = activePersona && String(activePersona.id) === String(personaId);

  const loadProfile = useCallback(async () => {
    try {
      const data = await getPersonaProfile(personaId, activePersona?.id);
      setProfile(data);
    } catch (err) {
      enqueueSnackbar(getApiErrorMessage(err), { variant: 'error' });
    }
  }, [personaId, activePersona?.id]);

  const loadPosts = useCallback(async () => {
    try {
      const data = await listPublicPersonaPosts(personaId);
      setPosts(Array.isArray(data) ? data : data?.items || []);
    } catch {
      // posts may not be available
    }
  }, [personaId]);

  useEffect(() => {
    setLoading(true);
    Promise.all([loadProfile(), loadPosts()]).finally(() => setLoading(false));
  }, [loadProfile, loadPosts]);

  const handleFollow = async () => {
    if (!activePersona) return;
    setActionLoading(true);
    try {
      if (profile.followStatus === 'FOLLOWING') {
        await unfollowPersona(activePersona.id, Number(personaId));
      } else {
        await followPersona(activePersona.id, Number(personaId));
      }
      await loadProfile();
    } catch (err) {
      enqueueSnackbar(getApiErrorMessage(err), { variant: 'error' });
    } finally {
      setActionLoading(false);
    }
  };

  const handleConnect = async () => {
    if (!activePersona) return;
    setActionLoading(true);
    try {
      await sendConnectionRequest(activePersona.id, Number(personaId));
      await loadProfile();
      enqueueSnackbar(t('personaProfile.connectionSent'), { variant: 'success' });
    } catch (err) {
      enqueueSnackbar(getApiErrorMessage(err), { variant: 'error' });
    } finally {
      setActionLoading(false);
    }
  };

  if (loading) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', py: 10 }}>
        <CircularProgress />
      </Box>
    );
  }

  if (!profile) {
    return (
      <Container maxWidth="sm" sx={{ py: 6, textAlign: 'center' }}>
        <Typography variant="h6" color="text.secondary">
          {t('personaProfile.notFound')}
        </Typography>
      </Container>
    );
  }

  const avatarUrl = resolvePersonaAvatarUrl(profile);
  const name = profile.displayName?.trim() || '';

  return (
    <Container maxWidth="sm" sx={{ py: 3 }}>
      <Card sx={{ overflow: 'visible' }}>
        {/* Hero */}
        <Box
          sx={{
            height: 120,
            background: (theme) =>
              `linear-gradient(135deg, ${theme.vars.palette.primary.lighter} 0%, ${theme.vars.palette.primary.main} 100%)`,
            borderRadius: '12px 12px 0 0',
          }}
        />

        <Stack alignItems="center" sx={{ mt: -6, px: 3, pb: 2 }}>
          <Avatar
            src={avatarUrl || undefined}
            alt={name}
            sx={{
              width: 96,
              height: 96,
              fontSize: 40,
              fontWeight: 600,
              border: (theme) => `4px solid ${theme.vars.palette.background.paper}`,
              bgcolor: 'primary.main',
              color: 'primary.contrastText',
            }}
          >
            {name.charAt(0).toUpperCase() || null}
          </Avatar>

          <Typography variant="h5" sx={{ mt: 1.5 }}>
            {name}
          </Typography>

          {profile.headline && (
            <Typography variant="body2" color="text.secondary" textAlign="center">
              {profile.headline}
            </Typography>
          )}

          <NetworkLabels network={profile.network} sx={{ mt: 0.5 }} />

          {/* Stats */}
          <Stack direction="row" spacing={4} sx={{ mt: 2 }}>
            <StatItem label={t('personaProfile.followers')} value={profile.followerCount} onClick={() => openDialog(0)} />
            <StatItem label={t('personaProfile.following')} value={profile.followingCount} onClick={() => openDialog(1)} />
            <StatItem label={t('personaProfile.connections')} value={profile.connectionCount} onClick={() => openDialog(2)} />
          </Stack>

          {/* Actions */}
          {!isSelf && activePersona && (
            <Stack direction="row" spacing={1.5} sx={{ mt: 2 }}>
              <Button
                variant={profile.followStatus === 'FOLLOWING' ? 'outlined' : 'contained'}
                size="small"
                startIcon={
                  <Iconify
                    icon={
                      profile.followStatus === 'FOLLOWING'
                        ? 'solar:check-circle-bold'
                        : 'solar:add-circle-bold'
                    }
                    width={18}
                  />
                }
                onClick={handleFollow}
                disabled={actionLoading}
              >
                {profile.followStatus === 'FOLLOWING'
                  ? t('personaProfile.following')
                  : t('personaProfile.follow')}
              </Button>

              {profile.connectionStatus === 'NONE' && (
                <Button
                  variant="outlined"
                  size="small"
                  startIcon={<Iconify icon="solar:link-bold" width={18} />}
                  onClick={handleConnect}
                  disabled={actionLoading}
                >
                  {t('personaProfile.connect')}
                </Button>
              )}

              {profile.connectionStatus === 'CONNECT_PENDING' && (
                <Button variant="outlined" size="small" disabled>
                  {t('personaProfile.pending')}
                </Button>
              )}

              {profile.connectionStatus === 'CONNECTED' && (
                <Button
                  variant="outlined"
                  size="small"
                  color="success"
                  startIcon={<Iconify icon="solar:check-circle-bold" width={18} />}
                  disabled
                >
                  {t('personaProfile.connected')}
                </Button>
              )}
            </Stack>
          )}
        </Stack>

        {/* Bio */}
        {profile.bio && (
          <>
            <Divider />
            <Box sx={{ px: 3, py: 2 }}>
              <Typography variant="body2" color="text.secondary" sx={{ whiteSpace: 'pre-line' }}>
                {profile.bio}
              </Typography>
            </Box>
          </>
        )}

        <Divider />

        {/* Tabs */}
        <Tabs value={tab} onChange={(_, v) => setTab(v)} sx={{ px: 2 }}>
          <Tab label={t('personaProfile.posts')} />
        </Tabs>
      </Card>

      {/* Posts list */}
      {tab === 0 && (
        <Stack spacing={2} sx={{ mt: 2 }}>
          {posts.length === 0 ? (
            <Typography variant="body2" color="text.secondary" textAlign="center" sx={{ py: 4 }}>
              {t('personaProfile.noPosts')}
            </Typography>
          ) : (
            (Array.isArray(posts) ? posts : []).map((post) => (
              <PostCard
                key={post.id}
                post={post}
                author={{
                  id: profile.id,
                  displayName: profile.displayName,
                  avatarUrl: profile.avatarUrl,
                }}
                viewer={activePersona}
              />
            ))
          )}
        </Stack>
      )}
      <FollowersDialog
        open={dialogOpen}
        onClose={() => setDialogOpen(false)}
        personaId={personaId}
        initialTab={dialogTab}
      />
    </Container>
  );
}
