import { forwardRef, useEffect, useMemo, useRef, useState } from 'react';
import { enqueueSnackbar } from 'notistack';

import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import CircularProgress from '@mui/material/CircularProgress';
import Dialog from '@mui/material/Dialog';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import DialogContentText from '@mui/material/DialogContentText';
import DialogTitle from '@mui/material/DialogTitle';
import IconButton from '@mui/material/IconButton';
import InputBase from '@mui/material/InputBase';
import Stack from '@mui/material/Stack';

import { getApiErrorMessage } from '../../api/axios';
import { createPersonaPostWithMedia } from '../../api/services/personaResources';
import { updatePersona } from '../../api/services/personaService';
import { Iconify } from '../../components/iconify';
import { NetworkToggle } from '../../components/networkToggle/NetworkToggle';
import { useHeicConverter } from '../../hooks/useHeicConverter';
import { PersonaAvatar } from '../../layouts/social/PersonaSwitcher';
import { useTranslate } from '../../locales';
import { useActivePersona } from '../persona/context/ActivePersonaContext';
import { NETWORK_CHOICES, postChoicesOf } from '../../utils/network';
import { PHOTO_ACCEPT_ATTR, isPhoto } from '../../utils/photoFile';

// ----------------------------------------------------------------------

const MAX_IMAGES = 10;

/**
 * "What's new?" box at the top of the feed. The ref points at the text input.
 * Always shows all three type buttons; prompts to upgrade to Both when the persona
 * can't post to the chosen type.
 */
export const PostComposer = forwardRef(function PostComposer(
  { viewer, feedMode, onPosted },
  inputRef
) {
  const { t } = useTranslate('feed');
  const { refresh } = useActivePersona();
  const fileInputRef = useRef(null);
  const [text, setText] = useState('');
  const [files, setFiles] = useState([]);
  const [posting, setPosting] = useState(false);
  const [upgradingTo, setUpgradingTo] = useState(null); // null | target network string while API call is in flight
  const [choice, setChoice] = useState(null); // { feedMode, network }, only for the feed it was made in
  const [pendingNetwork, setPendingNetwork] = useState(null); // network the user clicked but can't use yet

  const validChoices = postChoicesOf(viewer.network);
  const defaultNetwork = validChoices.includes(feedMode) ? feedMode : validChoices[0];
  const network =
    choice?.feedMode === feedMode && validChoices.includes(choice.network)
      ? choice.network
      : defaultNetwork;
  const { convert, converting } = useHeicConverter();

  const previews = useMemo(() => files.map((file) => URL.createObjectURL(file)), [files]);

  useEffect(() => () => previews.forEach((url) => URL.revokeObjectURL(url)), [previews]);

  const addFiles = async (event) => {
    const picked = Array.from(event.target.files ?? []).filter(isPhoto);
    event.target.value = '';
    const ready = await convert(picked.slice(0, MAX_IMAGES - files.length));
    setFiles((current) => [...current, ...ready].slice(0, MAX_IMAGES));
  };

  const handleNetworkChange = (next) => {
    if (validChoices.includes(next)) {
      setChoice({ feedMode, network: next });
    } else {
      setPendingNetwork(next);
    }
  };

  const confirmUpgrade = async (targetNetwork) => {
    try {
      setUpgradingTo(targetNetwork);
      await updatePersona(viewer.id, {
        displayName: viewer.displayName,
        headline: viewer.headline,
        bio: viewer.bio,
        network: targetNetwork,
      });
      await refresh();
      setChoice({ feedMode, network: pendingNetwork });
    } catch (error) {
      enqueueSnackbar(getApiErrorMessage(error, t('composer.fail')), { variant: 'error' });
    } finally {
      setUpgradingTo(null);
      setPendingNetwork(null);
    }
  };

  const canPost = (text.trim() || files.length > 0) && !posting && !converting;

  const submit = async () => {
    if (!canPost) return;

    try {
      setPosting(true);
      await createPersonaPostWithMedia(
        viewer.id,
        { network, description: text.trim() || undefined },
        files
      );
      setText('');
      setFiles([]);
      enqueueSnackbar(t('composer.success'), { variant: 'success' });
      setChoice(null);
      onPosted?.(network);
    } catch (error) {
      enqueueSnackbar(getApiErrorMessage(error, t('composer.fail')), { variant: 'error' });
    } finally {
      setPosting(false);
    }
  };

  const currentLabel = viewer.network ? t(`feed.mode.${viewer.network}`) : '';
  const pendingLabel = pendingNetwork ? t(`feed.mode.${pendingNetwork}`) : '';

  return (
    <>
      <Box
        sx={(theme) => ({
          px: { xs: 2, sm: 3 },
          py: 2,
          display: 'flex',
          gap: 1.5,
          borderBottom: `1px solid ${theme.vars.palette.divider}`,
        })}
      >
        <PersonaAvatar persona={viewer} size={40} />

        <Box sx={{ flexGrow: 1, minWidth: 0 }}>
          <InputBase
            inputRef={inputRef}
            value={text}
            onChange={(event) => setText(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === 'Enter' && (event.metaKey || event.ctrlKey)) submit();
            }}
            placeholder={t('composer.placeholder')}
            inputProps={{ 'aria-label': t('composer.placeholder') }}
            multiline
            fullWidth
            sx={{ typography: 'body1', py: 1 }}
          />

          {previews.length > 0 && (
            <Box sx={{ mt: 1, display: 'flex', gap: 1, overflowX: 'auto', pb: 0.5 }}>
              {previews.map((url, index) => (
                <Box key={url} sx={{ position: 'relative', flexShrink: 0 }}>
                  <Box
                    component="img"
                    src={url}
                    alt=""
                    sx={{ display: 'block', height: 120, borderRadius: 1.5, objectFit: 'cover' }}
                  />
                  <IconButton
                    size="small"
                    onClick={() => setFiles((current) => current.filter((_, i) => i !== index))}
                    aria-label={t('composer.removeImage')}
                    sx={{
                      position: 'absolute',
                      top: 4,
                      right: 4,
                      color: 'common.white',
                      bgcolor: 'rgba(0, 0, 0, 0.6)',
                      '&:hover': { bgcolor: 'rgba(0, 0, 0, 0.8)' },
                    }}
                  >
                    <Iconify icon="mingcute:close-line" width={16} />
                  </IconButton>
                </Box>
              ))}
            </Box>
          )}

          <NetworkToggle
            label={t('composer.postTo')}
            options={NETWORK_CHOICES}
            value={network}
            onChange={handleNetworkChange}
            disabled={posting}
          />

          <Stack direction="row" sx={{ mt: 0.5, ml: -1, alignItems: 'center' }}>
            <input
              ref={fileInputRef}
              type="file"
              hidden
              multiple
              accept={PHOTO_ACCEPT_ATTR}
              onChange={addFiles}
            />
            <IconButton
              onClick={() => fileInputRef.current?.click()}
              disabled={files.length >= MAX_IMAGES || posting || converting}
              aria-label={t('composer.addImages')}
              title={t('composer.addImages')}
              sx={{ color: 'text.secondary' }}
            >
              {converting ? (
                <CircularProgress size={22} color="inherit" />
              ) : (
                <Iconify icon="solar:gallery-add-linear" width={22} />
              )}
            </IconButton>

            <Box sx={{ flexGrow: 1 }} />

            <Button
              variant="contained"
              color="inherit"
              onClick={submit}
              disabled={!canPost}
              sx={{ borderRadius: 999, px: 2.5 }}
            >
              {posting ? t('composer.posting') : t('composer.post')}
            </Button>
          </Stack>
        </Box>
      </Box>

      <Dialog open={!!pendingNetwork} onClose={() => setPendingNetwork(null)}>
        <DialogTitle>{t('composer.changeNetwork.title')}</DialogTitle>
        <DialogContent>
          <DialogContentText>
            {t('composer.changeNetwork.text', { name: viewer.displayName, current: currentLabel })}
          </DialogContentText>
          <DialogContentText sx={{ mt: 1, color: 'text.secondary' }}>
            {t('composer.changeNetwork.note', { name: viewer.displayName })}
          </DialogContentText>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setPendingNetwork(null)} disabled={!!upgradingTo}>
            {t('composer.changeNetwork.cancel', { current: currentLabel })}
          </Button>
          {pendingNetwork !== 'BOTH' && (
            <Button onClick={() => confirmUpgrade(pendingNetwork)} variant="outlined" disabled={!!upgradingTo}>
              {upgradingTo === pendingNetwork
                ? <CircularProgress size={18} color="inherit" />
                : t('composer.changeNetwork.confirmTarget', { target: pendingLabel })}
            </Button>
          )}
          <Button onClick={() => confirmUpgrade('BOTH')} variant="contained" disabled={!!upgradingTo}>
            {upgradingTo === 'BOTH'
              ? <CircularProgress size={18} color="inherit" />
              : t('composer.changeNetwork.confirm')}
          </Button>
        </DialogActions>
      </Dialog>
    </>
  );
});
