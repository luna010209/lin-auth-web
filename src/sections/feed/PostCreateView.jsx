import { useEffect, useMemo, useRef, useState } from 'react';
import { enqueueSnackbar } from 'notistack';

import Avatar from '@mui/material/Avatar';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import ButtonBase from '@mui/material/ButtonBase';
import Card from '@mui/material/Card';
import CircularProgress from '@mui/material/CircularProgress';
import Dialog from '@mui/material/Dialog';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import DialogContentText from '@mui/material/DialogContentText';
import DialogTitle from '@mui/material/DialogTitle';
import Divider from '@mui/material/Divider';
import IconButton from '@mui/material/IconButton';
import InputBase from '@mui/material/InputBase';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';

import { getApiErrorMessage } from '../../api/axios';
import { createPersonaPostWithMedia } from '../../api/services/personaResources';
import { updatePersona } from '../../api/services/personaService';
import { Iconify } from '../../components/iconify';
import { PageDocumentTitle } from '../../components/documentTitle/PageDocumentTitle';
import { NetworkToggle } from '../../components/networkToggle/NetworkToggle';
import { useHeicConverter } from '../../hooks/useHeicConverter';
import { PersonaAvatar } from '../../layouts/social/PersonaSwitcher';
import { useTranslate } from '../../locales';
import { useRouter } from '../../routes/hooks/useRouter';
import { paths } from '../../routes/paths';
import { useActivePersona } from '../persona/context/ActivePersonaContext';
import { NETWORK_CHOICES, postChoicesOf } from '../../utils/network';
import { PHOTO_ACCEPT_ATTR, isPhoto } from '../../utils/photoFile';

// ----------------------------------------------------------------------

const MAX_IMAGES = 10;

export function PostCreateView() {
  const { t } = useTranslate('feed');
  const router = useRouter();
  const { activePersona: viewer, refresh } = useActivePersona();

  const fileInputRef = useRef(null);
  const [text, setText] = useState('');
  const [files, setFiles] = useState([]);
  const [posting, setPosting] = useState(false);
  const [dragOver, setDragOver] = useState(false);
  const [upgradingTo, setUpgradingTo] = useState(null);
  const [choice, setChoice] = useState(null);
  const [pendingNetwork, setPendingNetwork] = useState(null);
  const [privacy, setPrivacy] = useState('PUBLIC');
  const { convert, converting } = useHeicConverter();

  const validChoices = viewer ? postChoicesOf(viewer.network) : [];
  const defaultNetwork = viewer?.network ?? 'LIFE';
  const network =
    choice && validChoices.includes(choice) ? choice : defaultNetwork;

  const previews = useMemo(() => files.map((f) => URL.createObjectURL(f)), [files]);
  useEffect(() => () => previews.forEach((url) => URL.revokeObjectURL(url)), [previews]);

  if (!viewer) return null;

  const addFiles = async (incoming) => {
    const picked = incoming.filter(isPhoto).slice(0, MAX_IMAGES - files.length);
    const ready = await convert(picked);
    setFiles((cur) => [...cur, ...ready].slice(0, MAX_IMAGES));
  };

  const handleFileInput = (event) => {
    addFiles(Array.from(event.target.files ?? []));
    event.target.value = '';
  };

  const handleDrop = (event) => {
    event.preventDefault();
    setDragOver(false);
    addFiles(Array.from(event.dataTransfer.files ?? []));
  };

  const handleNetworkChange = (next) => {
    if (validChoices.includes(next)) setChoice(next);
    else setPendingNetwork(next);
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
      setChoice(pendingNetwork);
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
        { network, privacy, description: text.trim() || undefined },
        files,
      );
      enqueueSnackbar(t('composer.success'), { variant: 'success' });
      router.push(paths.main.home);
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
      <PageDocumentTitle title={t('createPost.title')} />

      <Box sx={{ width: 1, maxWidth: 640, mx: 'auto', py: { xs: 2, sm: 4 }, px: { xs: 2, sm: 3 } }}>
        {/* Header */}
        <Stack direction="row" sx={{ alignItems: 'center', mb: 3 }}>
          <IconButton onClick={() => router.back()} sx={{ mr: 1 }}>
            <Iconify icon="solar:arrow-left-linear" width={24} />
          </IconButton>
          <Typography variant="h5" sx={{ flexGrow: 1 }}>
            {t('createPost.title')}
          </Typography>
          <Button
            variant="contained"
            color="inherit"
            onClick={submit}
            disabled={!canPost}
            sx={{ borderRadius: 999, px: 3 }}
          >
            {posting ? t('composer.posting') : t('composer.post')}
          </Button>
        </Stack>

        <Card sx={{ p: { xs: 2, sm: 3 }, borderRadius: 3 }}>
          {/* Author info */}
          <Stack direction="row" spacing={1.5} sx={{ alignItems: 'center', mb: 2.5 }}>
            <PersonaAvatar persona={viewer} size={48} />
            <Box>
              <Typography variant="subtitle1">{viewer.displayName}</Typography>
              {viewer.headline && (
                <Typography variant="caption" color="text.secondary">
                  {viewer.headline}
                </Typography>
              )}
            </Box>
          </Stack>

          {/* Text area */}
          <InputBase
            autoFocus
            value={text}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) submit();
            }}
            placeholder={t('composer.placeholder')}
            multiline
            minRows={4}
            fullWidth
            sx={{
              typography: 'body1',
              fontSize: '1.125rem',
              p: 2,
              mb: 2,
              borderRadius: 2,
              bgcolor: (theme) => theme.vars.palette.background.neutral,
              '&.Mui-focused': {
                bgcolor: 'transparent',
                outline: (theme) => `1.5px solid ${theme.vars.palette.text.primary}`,
              },
            }}
          />

        {/* Image preview grid */}
        {previews.length > 0 && (
          <Box
            sx={{
              mb: 2,
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fill, minmax(140px, 1fr))',
              gap: 1,
            }}
          >
            {previews.map((url, index) => (
              <Box
                key={url}
                sx={{
                  position: 'relative',
                  borderRadius: 2,
                  overflow: 'hidden',
                  aspectRatio: '1',
                }}
              >
                <Box
                  component="img"
                  src={url}
                  alt=""
                  sx={{
                    width: 1,
                    height: 1,
                    objectFit: 'cover',
                    display: 'block',
                  }}
                />
                <IconButton
                  size="small"
                  onClick={() => setFiles((cur) => cur.filter((_, i) => i !== index))}
                  sx={{
                    position: 'absolute',
                    top: 6,
                    right: 6,
                    color: 'common.white',
                    bgcolor: 'rgba(0,0,0,0.5)',
                    backdropFilter: 'blur(4px)',
                    '&:hover': { bgcolor: 'rgba(0,0,0,0.7)' },
                  }}
                >
                  <Iconify icon="mingcute:close-line" width={16} />
                </IconButton>
              </Box>
            ))}
          </Box>
        )}

        {/* Drop zone / add photos */}
        <Box
          onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
          onDragLeave={() => setDragOver(false)}
          onDrop={handleDrop}
          onClick={() => fileInputRef.current?.click()}
          sx={{
            mb: 3,
            p: 3,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: 1,
            borderRadius: 2,
            border: (theme) => `2px dashed ${dragOver ? theme.vars.palette.primary.main : theme.vars.palette.divider}`,
            bgcolor: dragOver ? 'action.hover' : 'transparent',
            cursor: 'pointer',
            transition: 'all 0.2s',
            '&:hover': { bgcolor: 'action.hover' },
          }}
        >
          <input
            ref={fileInputRef}
            type="file"
            hidden
            multiple
            accept={PHOTO_ACCEPT_ATTR}
            onChange={handleFileInput}
          />
          {converting ? (
            <CircularProgress size={28} color="inherit" />
          ) : (
            <Iconify icon="solar:gallery-add-linear" width={32} sx={{ color: 'text.secondary' }} />
          )}
          <Typography variant="body2" color="text.secondary">
            {t('createPost.addPhotos')}
          </Typography>
          {files.length > 0 && (
            <Typography variant="caption" color="text.disabled">
              {t('createPost.photoCount', { count: files.length, max: MAX_IMAGES })}
            </Typography>
          )}
        </Box>

          <Divider sx={{ my: 1 }} />

          {/* Settings */}
          <Stack spacing={1.5}>
            <Typography variant="overline" color="text.disabled" sx={{ px: 0.5 }}>
              Settings
            </Typography>

            {/* Privacy toggle */}
            <Stack direction="row" spacing={1.5} sx={{ alignItems: 'center', px: 0.5 }}>
              <Iconify
                icon={privacy === 'PUBLIC' ? 'solar:global-bold-duotone' : 'solar:lock-bold-duotone'}
                width={22}
                sx={{ color: privacy === 'PUBLIC' ? 'info.main' : 'warning.main' }}
              />
              <Box sx={{ flexGrow: 1 }}>
                <Typography variant="subtitle2">
                  {t(`story.privacy.${privacy.toLowerCase()}`)}
                </Typography>
                <Typography variant="caption" color="text.disabled">
                  {privacy === 'PUBLIC' ? 'Visible to everyone' : 'Only followers can see'}
                </Typography>
              </Box>
              <Stack direction="row" sx={{ border: (theme) => `1px solid ${theme.vars.palette.divider}`, borderRadius: 1.5, overflow: 'hidden' }}>
                {['PUBLIC', 'PRIVATE'].map((opt) => (
                  <ButtonBase
                    key={opt}
                    onClick={() => setPrivacy(opt)}
                    disabled={posting}
                    sx={{
                      px: 2,
                      py: 0.75,
                      typography: 'caption',
                      fontWeight: 600,
                      bgcolor: privacy === opt ? 'text.primary' : 'transparent',
                      color: privacy === opt ? 'background.default' : 'text.secondary',
                      transition: 'all 0.2s',
                    }}
                  >
                    {t(`story.privacy.${opt.toLowerCase()}Label`)}
                  </ButtonBase>
                ))}
              </Stack>
            </Stack>

            {/* Network toggle */}
            <NetworkToggle
              label={t('composer.postTo')}
              options={NETWORK_CHOICES}
              value={network}
              onChange={handleNetworkChange}
              disabled={posting}
            />
          </Stack>
        </Card>
      </Box>

      {/* Network upgrade dialog (same as PostComposer) */}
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
}
