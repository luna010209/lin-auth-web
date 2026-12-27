import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useDropzone } from 'react-dropzone';
import { varAlpha, mergeClasses } from 'minimal-shared/utils';
import { enqueueSnackbar } from 'notistack';

import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import CircularProgress from '@mui/material/CircularProgress';
import Typography from '@mui/material/Typography';
import Avatar from '@mui/material/Avatar';

import { uploadClasses } from '../../components/hookForm/rhfUpload/classes';
import { RejectionFiles } from '../../components/hookForm/rhfUpload/components/RejectionFiles';
import { Iconify } from '../../components/iconify';
import { getApiErrorMessage } from '../../api/axios';
import { updatePersonaAvatar } from '../../api/services/personaService';
import { useHeicConverter } from '../../hooks/useHeicConverter';
import { useTranslate } from '../../locales';
import { PHOTO_ACCEPT } from '../../utils/photoFile';

// ----------------------------------------------------------------------

export function PersonaAvatarUpload({
  personaId,
  avatarUrl,
  displayName,
  onSaved,
  disabled = false,
}) {
  const { t } = useTranslate('persona');
  const l = useCallback((key) => t(`label.${key}`), [t]);
  const m = useCallback((key) => t(`message.${key}`), [t]);

  const [pendingFile, setPendingFile] = useState(null);
  const [saving, setSaving] = useState(false);
  const { convert, converting } = useHeicConverter();
  /** Shown after successful upload (same CDN path may be cached). */
  const [savedPreviewUrl, setSavedPreviewUrl] = useState(null);
  const savedPreviewUrlRef = useRef(null);

  const revokeSavedPreview = useCallback(() => {
    if (savedPreviewUrlRef.current) {
      URL.revokeObjectURL(savedPreviewUrlRef.current);
      savedPreviewUrlRef.current = null;
    }
    setSavedPreviewUrl(null);
  }, []);

  useEffect(() => {
    setPendingFile(null);
    revokeSavedPreview();
  }, [personaId, revokeSavedPreview]);

  const pendingPreviewUrl = useMemo(() => {
    if (!(pendingFile instanceof File)) return null;
    return URL.createObjectURL(pendingFile);
  }, [pendingFile]);

  useEffect(() => {
    if (!pendingPreviewUrl) return undefined;
    return () => URL.revokeObjectURL(pendingPreviewUrl);
  }, [pendingPreviewUrl]);

  const preview = pendingPreviewUrl || savedPreviewUrl || avatarUrl || '';

  const previewKey = savedPreviewUrl || pendingPreviewUrl || avatarUrl || 'empty';

  const { getRootProps, getInputProps, isDragActive, isDragReject, fileRejections } = useDropzone({
    multiple: false,
    disabled: disabled || saving || converting || !personaId,
    accept: PHOTO_ACCEPT,
    onDrop: async (accepted) => {
      const [file] = await convert(accepted);
      if (file) setPendingFile(file);
    },
  });

  const hasPending = pendingFile instanceof File;
  const hasPreview = !!preview;

  const handleSaveAvatar = async () => {
    if (!personaId || !(pendingFile instanceof File)) return;

    try {
      setSaving(true);
      await updatePersonaAvatar(personaId, pendingFile);

      const file = pendingFile;
      const nextPreview = URL.createObjectURL(file);
      if (savedPreviewUrlRef.current && savedPreviewUrlRef.current !== nextPreview) {
        URL.revokeObjectURL(savedPreviewUrlRef.current);
      }
      savedPreviewUrlRef.current = nextPreview;
      setSavedPreviewUrl(nextPreview);
      setPendingFile(null);

      enqueueSnackbar(m('avatarUpdateSuccess'), { variant: 'success' });
      onSaved?.({ personaId, previewUrl: nextPreview, kind: 'avatar' });
    } catch (error) {
      enqueueSnackbar(getApiErrorMessage(error, m('avatarUpdateFail')), { variant: 'error' });
    } finally {
      setSaving(false);
    }
  };

  const initial = (displayName?.trim()?.[0] || '?').toUpperCase();

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 1.5 }}>
      <Typography variant="subtitle2" sx={{ alignSelf: 'stretch' }}>
        {l('avatar')}
      </Typography>

      <Box
        {...getRootProps()}
        className={mergeClasses([uploadClasses.uploadBox])}
        sx={(theme) => ({
          p: 1,
          width: 160,
          height: 160,
          cursor: disabled || !personaId ? 'default' : 'pointer',
          borderRadius: '50%',
          border: `1px dashed ${varAlpha(theme.vars.palette.grey['500Channel'], 0.32)}`,
          position: 'relative',
          ...(isDragActive && { opacity: 0.88 }),
          ...(isDragReject && { borderColor: 'error.main' }),
        })}
      >
        <input {...getInputProps()} />
        <Box
          sx={{
            width: 1,
            height: 1,
            borderRadius: '50%',
            overflow: 'hidden',
            position: 'relative',
            bgcolor: 'action.hover',
          }}
        >
          <Avatar
            key={previewKey}
            alt={displayName || 'avatar'}
            src={hasPreview ? preview : undefined}
            slotProps={{ img: { referrerPolicy: 'no-referrer' } }}
            sx={{ width: 1, height: 1, typography: 'h3' }}
          >
            {initial}
          </Avatar>

          {!disabled && personaId && (
            <Box
              className="upload-placeholder"
              sx={(theme) => ({
                inset: 0,
                gap: 0.5,
                opacity: hasPreview ? 0 : 0.92,
                display: 'flex',
                position: 'absolute',
                alignItems: 'center',
                flexDirection: 'column',
                justifyContent: 'center',
                color: 'common.white',
                typography: 'caption',
                bgcolor: varAlpha(theme.vars.palette.grey['900Channel'], 0.55),
                transition: theme.transitions.create('opacity'),
                '.MuiBox-root:hover > &': { opacity: 1 },
              })}
            >
              <Iconify icon="solar:camera-add-bold" width={28} />
              {hasPreview ? l('avatarUpdate') : l('avatarUpload')}
            </Box>
          )}
        </Box>
      </Box>

      <Typography variant="caption" color="text.secondary" sx={{ textAlign: 'center', px: 1 }}>
        {m(converting ? 'photoPreparing' : 'avatarHelper')}
      </Typography>

      {hasPending && (
        <Button
          size="small"
          variant="contained"
          disabled={saving || converting}
          onClick={handleSaveAvatar}
          startIcon={saving ? <CircularProgress size={16} color="inherit" /> : undefined}
        >
          {saving ? l('avatarSaving') : l('saveAvatar')}
        </Button>
      )}

      {!!fileRejections.length && <RejectionFiles files={fileRejections} />}
    </Box>
  );
}