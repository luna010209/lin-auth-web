import { useState } from 'react';
import { enqueueSnackbar } from 'notistack';

import Button from '@mui/material/Button';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';

import { getApiErrorMessage } from '../../api/axios';
import { updatePersonaPost } from '../../api/services/personaResources';
import { useTranslate } from '../../locales';

// ----------------------------------------------------------------------

/** Edits the title and text of the user's own post. Photos and the feed cannot be changed. */
export function PostEditForm({ post, onSaved, onCancel }) {
  const { t } = useTranslate('feed');
  const [title, setTitle] = useState(post.title ?? '');
  const [description, setDescription] = useState(post.description ?? '');
  const [saving, setSaving] = useState(false);

  const hasMedia = Boolean(post.images?.length || post.videos?.length);
  const canSave = !saving && Boolean(title.trim() || description.trim() || hasMedia);

  const submit = async (event) => {
    event.preventDefault();
    if (!canSave) return;

    // The API needs a title, and an empty text clears the old one.
    const body = { title: title.trim(), description: description.trim() };
    try {
      setSaving(true);
      await updatePersonaPost(post.personaId, post.id, body);
      enqueueSnackbar(t('edit.success'), { variant: 'success' });
      onSaved(body);
    } catch (error) {
      enqueueSnackbar(getApiErrorMessage(error, t('edit.fail')), { variant: 'error' });
      setSaving(false);
    }
  };

  return (
    <Stack component="form" spacing={1.5} onSubmit={submit} sx={{ mt: 1.5 }}>
      <TextField
        size="small"
        label={t('edit.title')}
        value={title}
        onChange={(event) => setTitle(event.target.value)}
        slotProps={{ htmlInput: { maxLength: 255 } }}
        fullWidth
      />
      <TextField
        size="small"
        label={t('edit.text')}
        value={description}
        onChange={(event) => setDescription(event.target.value)}
        multiline
        minRows={3}
        autoFocus
        fullWidth
      />
      <Stack direction="row" spacing={1} sx={{ justifyContent: 'flex-end' }}>
        <Button color="inherit" onClick={onCancel} disabled={saving}>
          {t('edit.cancel')}
        </Button>
        <Button type="submit" variant="contained" color="inherit" disabled={!canSave}>
          {t('edit.save')}
        </Button>
      </Stack>
    </Stack>
  );
}
