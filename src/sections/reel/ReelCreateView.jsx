import { useEffect, useMemo, useRef, useState } from 'react';
import { enqueueSnackbar } from 'notistack';

import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import ButtonBase from '@mui/material/ButtonBase';
import Card from '@mui/material/Card';
import Chip from '@mui/material/Chip';
import Divider from '@mui/material/Divider';
import IconButton from '@mui/material/IconButton';
import InputBase from '@mui/material/InputBase';
import Stack from '@mui/material/Stack';
import ToggleButton from '@mui/material/ToggleButton';
import ToggleButtonGroup from '@mui/material/ToggleButtonGroup';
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
import { VideoTrimSlider } from './VideoTrimSlider';

// ----------------------------------------------------------------------

const VIDEO_ACCEPT = 'video/mp4,video/quicktime,video/webm';
const MAX_DURATION = 60;

const OVERLAY_POSITIONS = [
  { value: 'top', icon: 'solar:align-top-linear' },
  { value: 'center', icon: 'solar:align-vertical-center-linear' },
  { value: 'bottom', icon: 'solar:align-bottom-linear' },
];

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

  // Trim state
  const [trimRange, setTrimRange] = useState([0, 0]);

  // Overlay state
  const [overlayText, setOverlayText] = useState('');
  const [overlayPosition, setOverlayPosition] = useState('bottom');
  const [privacy, setPrivacy] = useState('PUBLIC');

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
      setTrimRange([0, 0]);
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
    if (v) {
      const dur = Math.round(v.duration);
      setDuration(dur);
      setTrimRange([0, Math.round(v.duration * 1000)]);
    }
  };

  const trimmedDuration = duration != null ? (trimRange[1] - trimRange[0]) / 1000 : null;
  const canPost = file && !posting && trimmedDuration != null && trimmedDuration <= MAX_DURATION && trimmedDuration > 0;

  const submit = async () => {
    if (!canPost) return;
    try {
      setPosting(true);
      await createPersonaReelWithMedia(
        viewer.id,
        {
          network,
          privacy,
          caption: caption.trim(),
          durationSeconds: Math.round(trimmedDuration),
          trimStartMs: trimRange[0],
          trimEndMs: trimRange[1],
          overlayText: overlayText.trim() || undefined,
          overlayPosition: overlayText.trim() ? overlayPosition : undefined,
        },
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

  const overlayAlignMap = { top: 'flex-start', center: 'center', bottom: 'flex-end' };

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

        <Card sx={{ p: { xs: 2, sm: 3 }, borderRadius: 3 }}>
        {/* Author */}
        <Stack direction="row" spacing={1.5} sx={{ alignItems: 'center', mb: 2.5 }}>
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
          <Box sx={{ mb: 2 }}>
            {/* Video with overlay preview */}
            <Box sx={{ position: 'relative', borderRadius: 3, overflow: 'hidden', bgcolor: 'common.black' }}>
              <Box
                component="video"
                ref={videoRef}
                src={preview}
                controls
                playsInline
                onLoadedMetadata={handleLoadedMetadata}
                sx={{ width: 1, maxHeight: 520, display: 'block', mx: 'auto' }}
              />

              {/* Overlay text preview on video */}
              {overlayText.trim() && (
                <Box
                  sx={{
                    position: 'absolute',
                    inset: 0,
                    display: 'flex',
                    alignItems: overlayAlignMap[overlayPosition],
                    justifyContent: 'center',
                    p: 2,
                    pointerEvents: 'none',
                  }}
                >
                  <Box
                    sx={{
                      px: 2,
                      py: 1,
                      borderRadius: 1.5,
                      bgcolor: 'rgba(0,0,0,0.55)',
                      backdropFilter: 'blur(6px)',
                      maxWidth: '85%',
                    }}
                  >
                    <Typography
                      variant="subtitle2"
                      sx={{
                        color: 'common.white',
                        textAlign: 'center',
                        wordBreak: 'break-word',
                        textShadow: '0 1px 3px rgba(0,0,0,0.5)',
                      }}
                    >
                      {overlayText}
                    </Typography>
                  </Box>
                </Box>
              )}

              {/* Remove button */}
              <IconButton
                onClick={() => { setFile(null); setDuration(null); setTrimRange([0, 0]); }}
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

              {/* Duration badge */}
              {trimmedDuration != null && (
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
                    {trimmedDuration.toFixed(1)}s
                    {trimmedDuration > MAX_DURATION && ` — ${t('reel.tooLong')}`}
                  </Typography>
                </Box>
              )}
            </Box>

            {/* Trim slider */}
            {duration != null && duration > 1 && (
              <VideoTrimSlider
                videoRef={videoRef}
                duration={duration}
                trimRange={trimRange}
                onTrimChange={setTrimRange}
              />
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

        {/* Text overlay input */}
        <Box sx={{ mb: 2 }}>
          <Typography variant="caption" fontWeight={600} color="text.secondary" sx={{ mb: 0.5, display: 'block' }}>
            {t('reel.overlayLabel')}
          </Typography>
          <InputBase
            value={overlayText}
            onChange={(e) => setOverlayText(e.target.value)}
            placeholder={t('reel.overlayPlaceholder')}
            fullWidth
            inputProps={{ maxLength: 200 }}
            sx={{
              typography: 'body2',
              p: 1.5,
              borderRadius: 2,
              bgcolor: (theme) => theme.vars.palette.background.neutral,
              '&.Mui-focused': { bgcolor: 'transparent', outline: (theme) => `1.5px solid ${theme.vars.palette.text.primary}` },
            }}
          />
          {overlayText.trim() && (
            <Stack direction="row" spacing={1} sx={{ alignItems: 'center', mt: 1 }}>
              <Typography variant="caption" color="text.secondary">
                {t('reel.overlayPositionLabel')}
              </Typography>
              <ToggleButtonGroup
                value={overlayPosition}
                exclusive
                onChange={(_e, val) => val && setOverlayPosition(val)}
                size="small"
              >
                {OVERLAY_POSITIONS.map((pos) => (
                  <ToggleButton key={pos.value} value={pos.value} sx={{ px: 1.5, py: 0.5 }}>
                    <Iconify icon={pos.icon} width={18} />
                  </ToggleButton>
                ))}
              </ToggleButtonGroup>
            </Stack>
          )}
        </Box>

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
