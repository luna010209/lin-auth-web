import { useEffect, useMemo, useRef } from 'react';

import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import IconButton from '@mui/material/IconButton';

import { useTranslate } from '../../locales';
import { MAX_POST_PHOTOS, PHOTO_ACCEPT_ATTR, isPhoto } from '../../utils/photoFile';
import { Iconify } from '../iconify';

// ----------------------------------------------------------------------

/** Previews and the "Add photos" button of a post form. The form keeps the files. */
export function PhotoPicker({ files, onAdd, onRemove, disabled, converting }) {
  const { t } = useTranslate('assistant');
  const { t: tPersona } = useTranslate('persona');
  const inputRef = useRef(null);
  const previews = useMemo(() => files.map((file) => URL.createObjectURL(file)), [files]);

  useEffect(() => () => previews.forEach((url) => URL.revokeObjectURL(url)), [previews]);

  const addFiles = (event) => {
    const picked = Array.from(event.target.files ?? []).filter(isPhoto);
    event.target.value = '';
    onAdd(picked.slice(0, MAX_POST_PHOTOS - files.length));
  };

  return (
    <Box>
      {previews.length > 0 && (
        <Box sx={{ display: 'flex', gap: 1, overflowX: 'auto', pb: 1 }}>
          {previews.map((url, index) => (
            <Box key={url} sx={{ position: 'relative', flexShrink: 0 }}>
              <Box
                component="img"
                src={url}
                alt=""
                sx={{ display: 'block', height: 80, borderRadius: 1, objectFit: 'cover' }}
              />
              <IconButton
                size="small"
                disabled={disabled}
                onClick={() => onRemove(index)}
                aria-label={t('card.removePhoto')}
                sx={{
                  position: 'absolute',
                  top: 2,
                  right: 2,
                  p: 0.25,
                  color: 'common.white',
                  bgcolor: 'rgba(0, 0, 0, 0.6)',
                  '&:hover': { bgcolor: 'rgba(0, 0, 0, 0.8)' },
                }}
              >
                <Iconify icon="mingcute:close-line" width={14} />
              </IconButton>
            </Box>
          ))}
        </Box>
      )}

      <input
        ref={inputRef}
        type="file"
        hidden
        multiple
        accept={PHOTO_ACCEPT_ATTR}
        onChange={addFiles}
      />
      <Button
        size="small"
        color="inherit"
        onClick={() => inputRef.current?.click()}
        disabled={disabled || files.length >= MAX_POST_PHOTOS}
        startIcon={<Iconify icon="solar:gallery-add-linear" />}
      >
        {converting ? tPersona('message.photoPreparing') : t('card.addPhotos')}
      </Button>
    </Box>
  );
}
