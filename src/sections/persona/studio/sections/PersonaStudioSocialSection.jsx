import { useCallback, useEffect, useState } from 'react';
import { enqueueSnackbar } from 'notistack';

import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Card from '@mui/material/Card';
import CircularProgress from '@mui/material/CircularProgress';
import Divider from '@mui/material/Divider';
import MenuItem from '@mui/material/MenuItem';
import Stack from '@mui/material/Stack';
import Tab from '@mui/material/Tab';
import Tabs from '@mui/material/Tabs';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';

import { Iconify } from '../../../../components/iconify';
import { EmptyContent } from '../../../../components/emptyContent/EmptyContent';
import { getApiErrorMessage } from '../../../../api/axios';
import {
  followPersona,
  listPersonaFollowers,
  listPersonaFollowing,
  respondConnectionRequest,
  sendConnectionRequest,
  unfollowPersona,
} from '../../../../api/services/personaResources';
import { useTranslate } from '../../../../locales';

export function PersonaStudioSocialSection({ personaId }) {
  const { t } = useTranslate('persona');
  const s = useCallback((key) => t(`studio.${key}`), [t]);
  const [tab, setTab] = useState(0);
  const [following, setFollowing] = useState([]);
  const [followers, setFollowers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [targetId, setTargetId] = useState('');
  const [connectingId, setConnectingId] = useState('');
  const [connectionStatus, setConnectionStatus] = useState('CONNECTED');

  const reload = useCallback(async () => {
    setLoading(true);
    try {
      const [f1, f2] = await Promise.all([
        listPersonaFollowing(personaId),
        listPersonaFollowers(personaId),
      ]);
      setFollowing(Array.isArray(f1) ? f1 : []);
      setFollowers(Array.isArray(f2) ? f2 : []);
    } catch (error) {
      enqueueSnackbar(getApiErrorMessage(error, s('loadFail')), { variant: 'error' });
    } finally {
      setLoading(false);
    }
  }, [personaId, s]);

  useEffect(() => {
    reload();
  }, [reload]);

  const handleFollow = async () => {
    const id = Number(targetId);
    if (!Number.isFinite(id)) return;
    try {
      await followPersona(personaId, id);
      enqueueSnackbar(s('social.followed'), { variant: 'success' });
      setTargetId('');
      reload();
    } catch (error) {
      enqueueSnackbar(getApiErrorMessage(error, s('saveFail')), { variant: 'error' });
    }
  };

  const handleConnect = async () => {
    const id = Number(targetId);
    if (!Number.isFinite(id)) return;
    try {
      const newId = await sendConnectionRequest(personaId, id);
      enqueueSnackbar(`${s('social.requestSent')} (#${newId})`, { variant: 'success' });
      setTargetId('');
    } catch (error) {
      enqueueSnackbar(getApiErrorMessage(error, s('saveFail')), { variant: 'error' });
    }
  };

  const handleRespond = async () => {
    const id = Number(connectingId);
    if (!Number.isFinite(id)) return;
    try {
      await respondConnectionRequest(personaId, id, connectionStatus);
      enqueueSnackbar(s('saved'), { variant: 'success' });
      setConnectingId('');
    } catch (error) {
      enqueueSnackbar(getApiErrorMessage(error, s('saveFail')), { variant: 'error' });
    }
  };

  if (loading) {
    return <Box sx={{ py: 8, display: 'flex', justifyContent: 'center' }}><CircularProgress /></Box>;
  }

  const list = tab === 0 ? following : followers;

  return (
    <Card sx={{ p: { xs: 2, md: 3 } }}>
      <Typography variant="h5" sx={{ mb: 2 }}>{s('nav.social')}</Typography>
      <Tabs value={tab} onChange={(_, v) => setTab(v)} sx={{ mb: 2 }}>
        <Tab label={s('social.following')} icon={<Iconify icon="solar:user-check-bold" width={20} />} iconPosition="start" />
        <Tab label={s('social.followers')} icon={<Iconify icon="solar:users-group-two-rounded-bold" width={20} />} iconPosition="start" />
      </Tabs>
      {!list.length ? <EmptyContent title={tab === 0 ? s('social.noFollowing') : s('social.noFollowers')} sx={{ py: 4 }} /> : (
        <Stack spacing={1} sx={{ mb: 3 }}>
          {list.map((row) => (
            <Card key={row.id} variant="outlined" sx={{ p: 1.5, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <Typography variant="body2">
                {tab === 0
                  ? `${s('social.persona')} #${row.followingPersonaId}`
                  : `${s('social.persona')} #${row.followerPersonaId}`}
              </Typography>
              {tab === 0 && (
                <Button size="small" color="error" onClick={async () => { await unfollowPersona(personaId, row.followingPersonaId); reload(); }}>
                  {s('social.unfollow')}
                </Button>
              )}
            </Card>
          ))}
        </Stack>
      )}
      <Divider sx={{ my: 2 }} />
      <Typography variant="subtitle2" gutterBottom>{s('social.followTitle')}</Typography>
      <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1} sx={{ mb: 3 }}>
        <TextField size="small" label={s('social.targetPersonaId')} value={targetId} onChange={(e) => setTargetId(e.target.value)} fullWidth />
        <Button variant="contained" onClick={handleFollow}>{s('social.follow')}</Button>
        <Button variant="outlined" color="secondary" onClick={handleConnect}>{s('social.connect')}</Button>
      </Stack>
      <Typography variant="subtitle2" gutterBottom>{s('social.respondTitle')}</Typography>
      <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1}>
        <TextField size="small" label={s('social.connectingId')} value={connectingId} onChange={(e) => setConnectingId(e.target.value)} fullWidth />
        <TextField select size="small" label={s('social.status')} value={connectionStatus} onChange={(e) => setConnectionStatus(e.target.value)} sx={{ minWidth: 160 }}>
          <MenuItem value="CONNECTED">{s('social.accept')}</MenuItem>
          <MenuItem value="IGNORE">{s('social.ignore')}</MenuItem>
        </TextField>
        <Button variant="contained" color="secondary" onClick={handleRespond}>{s('save')}</Button>
      </Stack>
    </Card>
  );
}