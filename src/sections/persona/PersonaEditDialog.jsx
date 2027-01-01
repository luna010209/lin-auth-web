import { useCallback, useEffect, useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z as zod } from 'zod';
import { enqueueSnackbar } from 'notistack';

import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import CircularProgress from '@mui/material/CircularProgress';
import Dialog from '@mui/material/Dialog';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import DialogTitle from '@mui/material/DialogTitle';
import Divider from '@mui/material/Divider';
import Stack from '@mui/material/Stack';

import { Form } from '../../components/hookForm/FormProvider';
import { Field } from '../../components/hookForm/Fields';
import { getApiErrorMessage } from '../../api/axios';
import { fetchPersona, updatePersona } from '../../api/services/personaService';
import { useTranslate } from '../../locales';
import { NETWORK_CHOICES } from '../../utils/network';
import { resolvePersonaAvatarUrl } from '../../utils/personaMedia';
import { PersonaAvatarUpload } from './PersonaAvatarUpload';
import { PersonaNetworkPicker } from './PersonaNetworkPicker';

// ----------------------------------------------------------------------

const editSchema = zod.object({
  displayName: zod.string().max(150).optional(),
  headline: zod.string().max(255).optional(),
  bio: zod.string().max(5000).optional(),
  network: zod.enum(NETWORK_CHOICES),
});

function personaToFormValues(persona) {
  return {
    displayName: persona?.displayName?.trim() || '',
    headline: persona?.headline?.trim() || '',
    bio: persona?.bio?.trim() || '',
    network: persona?.network || 'BOTH',
  };
}

export function PersonaEditDialog({ open, personaId, avatarCacheBust, onClose, onSaved }) {
  const { t } = useTranslate('persona');
  const l = useCallback((key) => t(`label.${key}`), [t]);
  const m = useCallback((key) => t(`message.${key}`), [t]);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [meta, setMeta] = useState(null);
  const [localAvatarPreview, setLocalAvatarPreview] = useState(null);

  const methods = useForm({
    resolver: zodResolver(editSchema),
    defaultValues: personaToFormValues(null),
  });

  useEffect(() => {
    if (!open || !personaId) return undefined;

    let cancelled = false;
    setLoading(true);
    setLocalAvatarPreview(null);
    setMeta(null);

    fetchPersona(personaId)
      .then((persona) => {
        if (cancelled) return;
        setMeta(persona);
        methods.reset(personaToFormValues(persona));
      })
      .catch((error) => {
        if (cancelled) return;
        enqueueSnackbar(getApiErrorMessage(error, m('loadDetailFail')), { variant: 'error' });
        onClose?.();
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [open, personaId, methods, m, onClose]);

  const onSubmit = methods.handleSubmit(async (data) => {
    if (!personaId) return;

    const body = {
      displayName: data.displayName?.trim() || null,
      headline: data.headline?.trim() || null,
      bio: data.bio?.trim() || null,
      network: data.network,
    };

    try {
      setSaving(true);
      await updatePersona(personaId, body);
      enqueueSnackbar(m('updateSuccess'), { variant: 'success' });
      onSaved?.({ personaId, refreshList: true });
      onClose?.();
    } catch (error) {
      enqueueSnackbar(getApiErrorMessage(error, m('updateFail')), { variant: 'error' });
    } finally {
      setSaving(false);
    }
  });

  const remoteAvatarUrl = resolvePersonaAvatarUrl(meta, localAvatarPreview ? undefined : avatarCacheBust);
  const avatarUrl = localAvatarPreview || remoteAvatarUrl;

  return (
    <Dialog open={open} onClose={saving ? undefined : onClose} fullWidth maxWidth="sm">
      <DialogTitle>{l('editPersona')}</DialogTitle>

      {loading ? (
        <DialogContent>
          <Box sx={{ display: 'flex', justifyContent: 'center', py: 6 }}>
            <CircularProgress size={32} />
          </Box>
        </DialogContent>
      ) : (
        <Form methods={methods} onSubmit={onSubmit}>
          <DialogContent sx={{ display: 'flex', flexDirection: 'column', gap: 2, pt: 1 }}>
            <PersonaAvatarUpload
              personaId={personaId}
              avatarUrl={avatarUrl}
              displayName={meta?.displayName}
              onSaved={({ personaId: pid, previewUrl, kind } = {}) => {
                if (previewUrl) setLocalAvatarPreview(previewUrl);
                onSaved?.({
                  personaId: pid,
                  previewUrl,
                  refreshList: kind !== 'avatar',
                  bumpAvatar: kind === 'avatar',
                });
              }}
            />

            <Divider sx={{ borderStyle: 'dashed' }} />

            <Field.Text name="displayName" label={l('displayName')} />
            <Field.Text name="headline" label={l('headline')} />
            <Field.Text name="bio" label={l('bio')} multiline minRows={4} />
            <Controller
              name="network"
              control={methods.control}
              render={({ field }) => (
                <PersonaNetworkPicker
                  value={field.value}
                  savedValue={meta?.network}
                  onChange={field.onChange}
                  disabled={saving}
                />
              )}
            />
          </DialogContent>

          <DialogActions>
            <Button onClick={onClose} disabled={saving}>
              {l('cancel')}
            </Button>
            <Button type="submit" variant="contained" disabled={saving}>
              {saving ? l('saving') : l('save')}
            </Button>
          </DialogActions>
        </Form>
      )}
    </Dialog>
  );
}
