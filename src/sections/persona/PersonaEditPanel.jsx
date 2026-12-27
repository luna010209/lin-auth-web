import { useCallback, useEffect, useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z as zod } from 'zod';
import { enqueueSnackbar } from 'notistack';

import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import CircularProgress from '@mui/material/CircularProgress';
import Divider from '@mui/material/Divider';
import IconButton from '@mui/material/IconButton';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';

import { Iconify } from '../../components/iconify';
import { Form } from '../../components/hookForm/FormProvider';
import { Field } from '../../components/hookForm/Fields';
import { getApiErrorMessage } from '../../api/axios';
import { fetchPersona, updatePersona } from '../../api/services/personaService';
import { useTranslate } from '../../locales';
import { formatDateTime } from '../../utils/formatTime';
import { NETWORK_CHOICES } from '../../utils/network';
import { resolvePersonaAvatarUrl } from '../../utils/personaMedia';
import { PersonaAvatarUpload } from './PersonaAvatarUpload';
import { PersonaNetworkPicker } from './PersonaNetworkPicker';
import { RouterLink } from '../../routes/components/RouterLink';
import { paths } from '../../routes/paths';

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

export function PersonaEditPanel({ personaId, avatarCacheBust, onClose, onSaved }) {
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
    if (!personaId) {
      return undefined;
    }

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
        if (!cancelled) {
          setLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [methods, m, onClose, personaId]);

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
      setMeta((prev) =>
        prev
          ? {
              ...prev,
              displayName: body.displayName,
              headline: body.headline,
              bio: body.bio,
              network: body.network,
            }
          : prev
      );
      enqueueSnackbar(m('updateSuccess'), { variant: 'success' });
      onSaved?.({ personaId, refreshList: true });
    } catch (error) {
      enqueueSnackbar(getApiErrorMessage(error, m('updateFail')), { variant: 'error' });
    } finally {
      setSaving(false);
    }
  });

  const title = meta?.displayName?.trim() || l('detailTitle');
  const remoteAvatarUrl = resolvePersonaAvatarUrl(
    meta,
    localAvatarPreview ? undefined : avatarCacheBust
  );
  const avatarUrl = localAvatarPreview || remoteAvatarUrl;

  return (
    <Card
      sx={{
        position: { lg: 'sticky' },
        top: { lg: 88 },
        border: (theme) => `1px solid ${theme.palette.divider}`,
      }}
    >
      <CardContent sx={{ p: { xs: 2, md: 2.5 } }}>
        <Stack
          direction="row"
          spacing={1}
          sx={{ alignItems: 'flex-start', justifyContent: 'space-between' }}
        >
          <Box sx={{ minWidth: 0 }}>
            <Typography variant="h6" noWrap>
              {loading ? l('detailTitle') : title}
            </Typography>
            {meta && (
              <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 0.5 }}>
                ID: {meta.id}
                {meta.createdAt ? ` · ${l('createdAt')}: ${formatDateTime(meta.createdAt)}` : ''}
              </Typography>
            )}
          </Box>
          {onClose ? (
            <IconButton size="small" onClick={onClose} aria-label={l('cancel')} disabled={saving}>
              <Iconify icon="mingcute:close-line" />
            </IconButton>
          ) : null}
        </Stack>

        {loading ? (
          <Box sx={{ display: 'flex', justifyContent: 'center', py: 6 }}>
            <CircularProgress size={32} />
          </Box>
        ) : (
          <Form methods={methods} onSubmit={onSubmit}>
            <Stack spacing={2.5} sx={{ mt: 2 }}>
              <PersonaAvatarUpload
                personaId={personaId}
                avatarUrl={avatarUrl}
                displayName={meta?.displayName}
                onSaved={({ personaId: pid, previewUrl, kind } = {}) => {
                  if (previewUrl) {
                    setLocalAvatarPreview(previewUrl);
                  }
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

              <Stack direction="row" spacing={1} sx={{ justifyContent: 'flex-end', flexWrap: 'wrap' }}>
                <Button
                  component={RouterLink}
                  to={paths.persona.studio(personaId)}
                  variant="soft"
                  color="secondary"
                  startIcon={<Iconify icon="solar:widget-4-bold" />}
                >
                  {t('studio.openStudio')}
                </Button>
                {onClose ? (
                  <Button onClick={onClose} disabled={saving}>
                    {l('cancel')}
                  </Button>
                ) : null}
                <Button type="submit" variant="contained" disabled={saving}>
                  {saving ? l('saving') : l('save')}
                </Button>
              </Stack>
            </Stack>
          </Form>
        )}
      </CardContent>
    </Card>
  );
}