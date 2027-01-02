import { useEffect, useMemo, useRef, useState } from 'react';
import { enqueueSnackbar } from 'notistack';

import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import ButtonBase from '@mui/material/ButtonBase';
import Card from '@mui/material/Card';
import CircularProgress from '@mui/material/CircularProgress';
import Divider from '@mui/material/Divider';
import IconButton from '@mui/material/IconButton';
import InputBase from '@mui/material/InputBase';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';

import { getApiErrorMessage } from '../../api/axios';
import { createPersonaStoryWithMedia } from '../../api/services/personaResources';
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

const VIDEO_ACCEPT = 'video/mp4,video/quicktime,video/webm';
const ALL_ACCEPT = `${PHOTO_ACCEPT_ATTR},${VIDEO_ACCEPT}`;

function isVideo(file) {
  return file?.type?.startsWith('video/');
}

export function StoryCreateView() {
  const { t } = useTranslate('feed');
  const router = useRouter();
  const { activePersona: viewer } = useActivePersona();

  const fileInputRef = useRef(null);
  const [text, setText] = useState('');
  const [file, setFile] = useState(null);
  const [posting, setPosting] = useState(false);
  const [dragOver, setDragOver] = useState(false);
  const [choice, setChoice] = useState(null);
  const [privacy, setPrivacy] = useState('PUBLIC');
  const { convert, converting } = useHeicConverter();

  const validChoices = viewer ? postChoicesOf(viewer.network) : [];
  const defaultNetwork = viewer?.network ?? 'LIFE';
  const network = choice && validChoices.includes(choice) ? choice : defaultNetwork;

  const preview = useMemo(() => (file ? URL.createObjectURL(file) : null), [file]);
  useEffect(() => () => { if (preview) URL.revokeObjectURL(preview); }, [preview]);

  if (!viewer) return null;

  const handleFile = async (incoming) => {
    const picked = incoming[0];
    if (!picked) return;
    if (isVideo(picked)) {
      setFile(picked);
    } else if (isPhoto(picked)) {
      const [converted] = await convert([picked]);
      setFile(converted);
    }
  };

  const handleFileInput = (event) => {
    handleFile(Array.from(event.target.files ?? []));
    event.target.value = '';
  };

  const handleDrop = (event) => {
    event.preventDefault();
    setDragOver(false);
    handleFile(Array.from(event.dataTransfer.files ?? []));
  };

  const canPost = (text.trim() || file) && !posting && !converting;

  const submit = async () => {
    if (!canPost) return;
    try {
      setPosting(true);
      await createPersonaStoryWithMedia(viewer.id, { network, text: text.trim(), privacy }, file);
      enqueueSnackbar(t('story.createSuccess'), { variant: 'success' });
      router.push(paths.main.home);
    } catch (error) {
      enqueueSnackbar(getApiErrorMessage(error, t('story.createFail')), { variant: 'error' });
    } finally {
      setPosting(false);
    }
  };

  return (
    <>
      <PageDocumentTitle title={t('story.createTitle')} />

      <Box sx={{ width: 1, maxWidth: 480, mx: 'auto', py: { xs: 2, sm: 4 }, px: { xs: 2, sm: 3 } }}>
        {/* Header */}
        <Stack direction="row" sx={{ alignItems: 'center', mb: 3 }}>
          <IconButton onClick={() => router.back()} sx={{ mr: 1 }}>
            <Iconify icon="solar:arrow-left-linear" width={24} />
          </IconButton>
          <Typography variant="h5" sx={{ flexGrow: 1 }}>
            {t('story.createTitle')}
          </Typography>
          <Button
            variant="contained"
            color="inherit"
            onClick={submit}
            disabled={!canPost}
            sx={{ borderRadius: 999, px: 3 }}
          >
            {posting ? t('story.sharing') : t('story.share')}
          </Button>
        </Stack>

        <Card sx={{ p: { xs: 2, sm: 3 }, borderRadius: 3 }}>
        {/* Author */}
        <Stack direction="row" spacing={1.5} sx={{ alignItems: 'center', mb: 2.5 }}>
          <PersonaAvatar persona={viewer} size={44} />
          <Box>
            <Typography variant="subtitle1">{viewer.displayName}</Typography>
            <Typography variant="caption" color="text.secondary">
              {t('story.expiresNote')}
            </Typography>
          </Box>
        </Stack>

        {/* Media preview or upload zone */}
        {preview ? (
          <Box sx={{ position: 'relative', mb: 2, borderRadius: 3, overflow: 'hidden', bgcolor: 'common.black' }}>
            {isVideo(file) ? (
              <Box
                component="video"
                src={preview}
                controls
                sx={{ width: 1, maxHeight: 480, display: 'block', mx: 'auto' }}
              />
            ) : (
              <Box
                component="img"
                src={preview}
                alt=""
                sx={{ width: 1, maxHeight: 480, objectFit: 'contain', display: 'block', mx: 'auto' }}
              />
            )}
            <IconButton
              onClick={() => setFile(null)}
              sx={{
                position: 'absolute',
                top: 8,
                right: 8,
                color: 'common.white',
                bgcolor: 'rgba(0,0,0,0.5)',
                backdropFilter: 'blur(4px)',
                '&:hover': { bgcolor: 'rgba(0,0,0,0.7)' },
              }}
            >
              <Iconify icon="mingcute:close-line" width={20} />
            </IconButton>
          </Box>
        ) : (
          <Box
            onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
            onDragLeave={() => setDragOver(false)}
            onDrop={handleDrop}
            onClick={() => fileInputRef.current?.click()}
            sx={{
              mb: 2,
              py: 6,
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: 1.5,
              borderRadius: 3,
              border: (theme) => `2px dashed ${dragOver ? theme.vars.palette.primary.main : theme.vars.palette.divider}`,
              bgcolor: dragOver ? 'action.hover' : 'background.neutral',
              cursor: 'pointer',
              transition: 'all 0.2s',
              '&:hover': { bgcolor: 'action.hover' },
            }}
          >
            <input
              ref={fileInputRef}
              type="file"
              hidden
              accept={ALL_ACCEPT}
              onChange={handleFileInput}
            />
            {converting ? (
              <CircularProgress size={32} color="inherit" />
            ) : (
              <Iconify icon="solar:camera-add-linear" width={40} sx={{ color: 'text.secondary' }} />
            )}
            <Typography variant="body2" color="text.secondary">
              {t('story.addMedia')}
            </Typography>
            <Typography variant="caption" color="text.disabled">
              {t('story.mediaHint')}
            </Typography>
          </Box>
        )}

        {/* Text overlay input */}
        <InputBase
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder={t('story.textPlaceholder')}
          multiline
          minRows={2}
          maxRows={4}
          fullWidth
          inputProps={{ maxLength: 500 }}
          sx={{
            typography: 'body1',
            p: 2,
            mb: 2,
            borderRadius: 2,
            bgcolor: (theme) => theme.vars.palette.background.neutral,
            '&.Mui-focused': { bgcolor: 'transparent', outline: (theme) => `1.5px solid ${theme.vars.palette.text.primary}` },
          }}
        />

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
            onChange={(next) => validChoices.includes(next) && setChoice(next)}
            disabled={posting}
          />
        </Stack>
        </Card>
      </Box>
    </>
  );
}
