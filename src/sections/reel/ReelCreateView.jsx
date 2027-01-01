import { useEffect, useMemo, useRef, useState } from 'react';
import { enqueueSnackbar } from 'notistack';

import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import CircularProgress from '@mui/material/CircularProgress';
import IconButton from '@mui/material/IconButton';
import InputBase from '@mui/material/InputBase';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';

import { getApiErrorMessage } from '../../api/axios';
import { createPersonaReelWithMedia } from '../../api/services/personaResources';
import { Iconify } from '../../components/iconify';
import { PageDocumentTitle } from '../../components/documentTitle/PageDocumentTitle';
import { NetworkToggle } from '../../components/networkToggle/NetworkToggle';
import { PersonaAvatar } from '../../layouts/social/PersonaSwitcher';
import { useTranslate } from '../../locales';
import { useRouter } from '../../routes/hooks/useRouter';
import { paths } from '../../routes/paths';
import { useActivePersona } from '../persona/context/ActivePersonaContext';
import { NETWORK_CHOICES, postChoicesOf } from '../../utils/network';

// ----------------------------------------------------------------------

const VIDEO_ACCEPT = 'video/mp4,video/quicktime,video/webm';
const MAX_DURATION = 60;

export function ReelCreateView() {
  const { t } = useTranslate('feed');
  const router = useRouter();
  const { activePersona: viewer } = useActivePersona();

  const fileInputRef = useRef(null);
  const videoRef = useRef(null);
  const [caption, setCaption] = useState('');
  const [file, setFile] = useState(null);
  const [duration, setDuration] = useState(null);
  const [posting, setPosting] = useState(false);
  const [dragOver, setDragOver] = useState(false);
  const [choice, setChoice] = useState(null);

  const validChoices = viewer ? postChoicesOf(viewer.network) : [];
  const defaultNetwork = viewer?.network ?? 'LIFE';
  const network = choice && validChoices.includes(choice) ? choice : defaultNetwork;

  const preview = useMemo(() => (file ? URL.createObjectURL(file) : null), [file]);
  useEffect(() => () => { if (preview) URL.revokeObjectURL(preview); }, [preview]);

  if (!viewer) return null;

  const handleFile = (incoming) => {
    const picked = incoming[0];
    if (picked?.type?.startsWith('video/')) {
      setFile(picked);
      setDuration(null);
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

  const handleLoadedMetadata = () => {
    const v = videoRef.current;
    if (v) setDuration(Math.round(v.duration));
  };

  const canPost = file && !posting && (!duration || duration <= MAX_DURATION);

  const submit = async () => {
    if (!canPost) return;
    try {
      setPosting(true);
      await createPersonaReelWithMedia(
        viewer.id,
        { network, caption: caption.trim(), durationSeconds: duration },
        file,
      );
      enqueueSnackbar(t('reel.createSuccess'), { variant: 'success' });
      router.push(paths.main.home);
    } catch (error) {
      enqueueSnackbar(getApiErrorMessage(error, t('reel.createFail')), { variant: 'error' });
    } finally {
      setPosting(false);
    }
  };

  return (
    <>
      <PageDocumentTitle title={t('reel.createTitle')} />

      <Box sx={{ width: 1, maxWidth: 480, mx: 'auto', py: { xs: 2, sm: 4 }, px: { xs: 2, sm: 3 } }}>
        {/* Header */}
        <Stack direction="row" sx={{ alignItems: 'center', mb: 3 }}>
          <IconButton onClick={() => router.back()} sx={{ mr: 1 }}>
            <Iconify icon="solar:arrow-left-linear" width={24} />
          </IconButton>
          <Typography variant="h5" sx={{ flexGrow: 1 }}>
            {t('reel.createTitle')}
          </Typography>
          <Button
            variant="contained"
            color="inherit"
            onClick={submit}
            disabled={!canPost}
            sx={{ borderRadius: 999, px: 3 }}
          >
            {posting ? t('reel.publishing') : t('reel.publish')}
          </Button>
        </Stack>

        {/* Author */}
        <Stack direction="row" spacing={1.5} sx={{ alignItems: 'center', mb: 3 }}>
          <PersonaAvatar persona={viewer} size={44} />
          <Box>
            <Typography variant="subtitle1">{viewer.displayName}</Typography>
            <Typography variant="caption" color="text.secondary">
              {t('reel.maxDuration', { seconds: MAX_DURATION })}
            </Typography>
          </Box>
        </Stack>

        {/* Video preview or upload zone */}
        {preview ? (
          <Box sx={{ position: 'relative', mb: 2, borderRadius: 3, overflow: 'hidden', bgcolor: 'common.black' }}>
            <Box
              component="video"
              ref={videoRef}
              src={preview}
              controls
              playsInline
              onLoadedMetadata={handleLoadedMetadata}
              sx={{ width: 1, maxHeight: 520, display: 'block', mx: 'auto' }}
            />
            <IconButton
              onClick={() => { setFile(null); setDuration(null); }}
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
            {duration != null && (
              <Box
                sx={{
                  position: 'absolute',
                  bottom: 48,
                  left: 12,
                  px: 1,
                  py: 0.25,
                  borderRadius: 1,
                  bgcolor: 'rgba(0,0,0,0.6)',
                }}
              >
                <Typography variant="caption" sx={{ color: 'common.white' }}>
                  {duration}s
                  {duration > MAX_DURATION && ` — ${t('reel.tooLong')}`}
                </Typography>
              </Box>
            )}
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
              accept={VIDEO_ACCEPT}
              onChange={handleFileInput}
            />
            <Iconify icon="solar:videocamera-add-linear" width={40} sx={{ color: 'text.secondary' }} />
            <Typography variant="body2" color="text.secondary">
              {t('reel.addVideo')}
            </Typography>
            <Typography variant="caption" color="text.disabled">
              {t('reel.videoHint')}
            </Typography>
          </Box>
        )}

        {/* Caption */}
        <InputBase
          value={caption}
          onChange={(e) => setCaption(e.target.value)}
          placeholder={t('reel.captionPlaceholder')}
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
            border: (theme) => `1px solid ${theme.vars.palette.divider}`,
            '&.Mui-focused': { borderColor: 'text.primary' },
          }}
        />

        {/* Network toggle */}
        <NetworkToggle
          label={t('composer.postTo')}
          options={NETWORK_CHOICES}
          value={network}
          onChange={(next) => validChoices.includes(next) && setChoice(next)}
          disabled={posting}
        />
      </Box>
    </>
  );
}
