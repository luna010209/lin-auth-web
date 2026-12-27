import { useEffect, useMemo, useRef } from 'react';

import Alert from '@mui/material/Alert';
import Autocomplete from '@mui/material/Autocomplete';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import IconButton from '@mui/material/IconButton';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';

import { Iconify } from '../../components/iconify';
import { useTranslate } from '../../locales';
import { formatDateTime } from '../../utils/formatTime';
import {
  FIELD_CONFIG,
  canSubmit,
  formFields,
  hasPhotos,
  isPartlySaved,
  isTooLong,
} from './assistantActions';

// ----------------------------------------------------------------------

const MAX_IMAGES = 10;
const IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const DANGER_ACTIONS = ['DELETE_POST', 'DEACTIVATE_PERSONA', 'REMOVE_PERSONA_DETAIL'];

function PhotoPicker({ files, onChange, disabled }) {
  const { t } = useTranslate('assistant');
  const inputRef = useRef(null);
  const previews = useMemo(() => files.map((file) => URL.createObjectURL(file)), [files]);

  useEffect(() => () => previews.forEach((url) => URL.revokeObjectURL(url)), [previews]);

  const addFiles = (event) => {
    const picked = Array.from(event.target.files ?? []).filter((f) => IMAGE_TYPES.includes(f.type));
    event.target.value = '';
    onChange([...files, ...picked].slice(0, MAX_IMAGES));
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
                onClick={() => onChange(files.filter((_, i) => i !== index))}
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
        accept={IMAGE_TYPES.join(',')}
        onChange={addFiles}
      />
      <Button
        size="small"
        color="inherit"
        onClick={() => inputRef.current?.click()}
        disabled={disabled || files.length >= MAX_IMAGES}
        startIcon={<Iconify icon="solar:gallery-add-linear" />}
      >
        {t('card.addPhotos')}
      </Button>
    </Box>
  );
}

function CardField({ field, value, onChange, disabled }) {
  const { t } = useTranslate('assistant');
  const { list, options, multiline, maxLength, required } = FIELD_CONFIG[field];
  const label = t(`field.${field}`);

  if (list) {
    return (
      <Autocomplete
        multiple
        size="small"
        freeSolo={!options}
        autoSelect={!options}
        options={options ?? []}
        value={value}
        onChange={(_, next) => onChange([...new Set(next.map((v) => v.trim()).filter(Boolean))])}
        disabled={disabled}
        renderInput={(params) => (
          <TextField {...params} label={label} helperText={options ? null : t('card.listHint')} />
        )}
      />
    );
  }

  const tooLong = isTooLong(field, value);

  return (
    <TextField
      size="small"
      fullWidth
      label={label}
      value={value}
      onChange={(event) => onChange(event.target.value)}
      disabled={disabled}
      required={required}
      multiline={multiline}
      minRows={multiline ? 3 : undefined}
      maxRows={multiline ? 12 : undefined}
      error={tooLong}
      helperText={tooLong ? t('card.tooLong', { max: maxLength }) : null}
    />
  );
}

/** The form of one action. Nothing is sent to lin-auth before the user presses the button. */
export function AssistantActionCard({ card, onChange, onSubmit, onCancel, saving, busy }) {
  const { t } = useTranslate('assistant');
  const { name, target, failed } = card;
  const isDanger = DANGER_ACTIONS.includes(name);
  const isPartial = failed.length > 0;
  const text = (key) => t(`action.${name}.${key}`);

  return (
    <Stack
      spacing={2}
      sx={(theme) => ({
        p: 2,
        borderRadius: 2,
        border: `1px solid ${theme.vars.palette.divider}`,
        bgcolor: 'background.paper',
      })}
    >
      <Box>
        <Typography variant="subtitle1">{text('title')}</Typography>
        {target && (
          <Typography variant="body2" color="text.secondary" sx={{ wordBreak: 'break-word' }}>
            {target.label || t('card.untitled')}
            {target.createdAt && ` · ${formatDateTime(target.createdAt)}`}
          </Typography>
        )}
        {target?.detail && (
          <Typography variant="body2" sx={{ mt: 0.5, fontWeight: 600 }}>
            {target.detail.label}
          </Typography>
        )}
      </Box>

      {(name === 'DELETE_POST' || name === 'DEACTIVATE_PERSONA') && (
        <Alert severity={name === 'DELETE_POST' ? 'warning' : 'info'}>{text('warning')}</Alert>
      )}

      {formFields(card).map((field) => (
        <CardField
          key={field}
          field={field}
          value={card.values[field]}
          onChange={(value) => onChange({ ...card, values: { ...card.values, [field]: value } })}
          // The persona already exists, so only its details can still be changed here
          disabled={busy || (isPartlySaved(card) && !FIELD_CONFIG[field].list)}
        />
      ))}

      {hasPhotos(card) && (
        <PhotoPicker
          files={card.files}
          onChange={(files) => onChange({ ...card, files })}
          disabled={busy}
        />
      )}

      {card.error && <Alert severity="error">{card.error}</Alert>}

      {isPartial && (
        <Alert severity="warning">
          {t(isPartlySaved(card) ? 'card.personaPartlySaved' : 'card.partlySaved')}
          {failed.map(({ field, item, message }) => (
            <Box key={`${field}:${item}`}>{`${item}: ${message}`}</Box>
          ))}
        </Alert>
      )}

      <Stack direction="row" spacing={1} sx={{ justifyContent: 'flex-end' }}>
        <Button color="inherit" onClick={onCancel} disabled={busy}>
          {t(isPartial ? 'card.finish' : 'card.cancel')}
        </Button>
        <Button
          variant="contained"
          color={isDanger ? 'error' : 'inherit'}
          onClick={onSubmit}
          disabled={busy || !canSubmit(card)}
        >
          {saving && t('card.saving')}
          {!saving && (isPartial ? t('card.retry') : text('submit'))}
        </Button>
      </Stack>
    </Stack>
  );
}
