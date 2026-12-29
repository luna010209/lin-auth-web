import Alert from '@mui/material/Alert';
import Autocomplete from '@mui/material/Autocomplete';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';

import { UploadAvatar } from '../../components/hookForm/rhfUpload/UploadAvatar';
import { NetworkToggle } from '../../components/networkToggle/NetworkToggle';
import { PhotoPicker } from '../../components/photoPicker/PhotoPicker';
import { useHeicConverter } from '../../hooks/useHeicConverter';
import { useTranslate } from '../../locales';
import { formatDateTime } from '../../utils/formatTime';
import { MAX_POST_PHOTOS, PHOTO_ACCEPT } from '../../utils/photoFile';
import { PersonaNetworkPicker } from '../persona/PersonaNetworkPicker';
import {
  FIELD_CONFIG,
  canSubmit,
  formFields,
  hasAvatar,
  hasPhotos,
  hasWrongDates,
  isPartlySaved,
  isPersonaAction,
  isProjectAction,
  isTooLong,
} from './assistantActions';

// ----------------------------------------------------------------------

/** The same labels as in the persona form on the page. */
const PERSONA_FIELDS = ['displayName', 'headline', 'bio'];
const DELETE_ACTIONS = ['DELETE_POST', 'DELETE_PERSONA_PROJECT'];
const DANGER_ACTIONS = [...DELETE_ACTIONS, 'DEACTIVATE_PERSONA', 'REMOVE_PERSONA_DETAIL'];

function AvatarPicker({ files, onPick, disabled, converting }) {
  const { t } = useTranslate('persona');

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 0.5 }}>
      <Typography variant="subtitle2" sx={{ alignSelf: 'flex-start' }}>
        {t('label.avatar')}
      </Typography>
      <UploadAvatar
        value={files[0] ?? null}
        onDrop={(accepted) => accepted[0] && onPick(accepted[0])}
        accept={PHOTO_ACCEPT}
        disabled={disabled}
        uploadCaption={t('label.avatarUpload')}
        updateCaption={t('label.avatarUpdate')}
        helperText={
          <Typography variant="caption" color="text.secondary" sx={{ textAlign: 'center' }}>
            {t(converting ? 'message.photoPreparing' : 'message.avatarCreateHelper')}
          </Typography>
        }
      />
    </Box>
  );
}

function CardField({ card, field, value, onChange, disabled }) {
  const { t } = useTranslate('assistant');
  const { t: tFeed } = useTranslate('feed');
  const { t: tPersona } = useTranslate('persona');
  const { list, choices, options, multiline, date, maxLength, required } = FIELD_CONFIG[field];
  const labelKey =
    field === 'description' && isProjectAction(card.name) ? 'projectDescription' : field;
  const label = PERSONA_FIELDS.includes(field) ? tPersona(`label.${field}`) : t(`field.${labelKey}`);

  if (choices) {
    return isPersonaAction(card.name) ? (
      <PersonaNetworkPicker
        value={value}
        savedValue={card.target ? card.original[field] : null}
        onChange={onChange}
        disabled={disabled}
      />
    ) : (
      <NetworkToggle
        label={tFeed('composer.postTo')}
        options={card.networks}
        value={value}
        onChange={onChange}
        disabled={disabled}
      />
    );
  }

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

  if (date) {
    const wrongDates = field === 'endDate' && hasWrongDates(card);
    return (
      <TextField
        type="date"
        size="small"
        fullWidth
        label={label}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        disabled={disabled}
        error={wrongDates}
        helperText={wrongDates ? t('card.wrongDates') : null}
        slotProps={{ inputLabel: { shrink: true } }}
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
export function AssistantActionCard({ card, onChange, onSubmit, onCancel, saving, busy: chatBusy }) {
  const { t } = useTranslate('assistant');
  const { t: tPersona } = useTranslate('persona');
  const { convert, converting } = useHeicConverter();
  const busy = chatBusy || converting;
  const { name, target, failed } = card;
  const isDanger = DANGER_ACTIONS.includes(name);
  const isPartial = failed.length > 0;
  const text = (key) => t(`action.${name}.${key}`);

  /** The chat can change the card while a photo is converted, so this works on the newest card. */
  const changeFiles = (update) =>
    onChange((current) =>
      current?.name === name ? { ...current, files: update(current.files) } : current
    );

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

      {(DELETE_ACTIONS.includes(name) || name === 'DEACTIVATE_PERSONA') && (
        <Alert severity={DELETE_ACTIONS.includes(name) ? 'warning' : 'info'}>
          {text('warning')}
        </Alert>
      )}

      {hasAvatar(card) && (
        <AvatarPicker
          files={card.files}
          onPick={async (file) => {
            const ready = await convert([file]);
            if (ready.length) changeFiles(() => ready);
          }}
          disabled={busy}
          converting={converting}
        />
      )}

      {formFields(card).map((field) => (
        <CardField
          key={field}
          card={card}
          field={field}
          value={card.values[field]}
          onChange={(value) => onChange({ ...card, values: { ...card.values, [field]: value } })}
          // The persona already exists, so only its photo can still be changed here
          disabled={busy || isPartlySaved(card)}
        />
      ))}

      {hasPhotos(card) && (
        <PhotoPicker
          files={card.files}
          onAdd={async (picked) => {
            const ready = await convert(picked);
            changeFiles((files) => [...files, ...ready].slice(0, MAX_POST_PHOTOS));
          }}
          onRemove={(index) => changeFiles((files) => files.filter((_, i) => i !== index))}
          disabled={busy}
          converting={converting}
        />
      )}

      {card.error && <Alert severity="error">{card.error}</Alert>}

      {isPartial && (
        <Alert severity="warning">
          {t(isPartlySaved(card) ? 'card.personaPartlySaved' : 'card.partlySaved')}
          {failed.map(({ field, item, message }) => (
            <Box key={`${field}:${item}`}>
              {`${field === 'avatar' ? tPersona('label.avatar') : item}: ${message}`}
            </Box>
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
