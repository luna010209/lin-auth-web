import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z as zod } from 'zod';
import { enqueueSnackbar } from 'notistack';

import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Dialog from '@mui/material/Dialog';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import DialogTitle from '@mui/material/DialogTitle';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';

import { PageDocumentTitle } from '../../components/documentTitle/PageDocumentTitle';
import { EmptyContent } from '../../components/emptyContent/EmptyContent';
import { Iconify } from '../../components/iconify';
import { Form } from '../../components/hookForm/FormProvider';
import { Field } from '../../components/hookForm/Fields';
import { getApiErrorMessage } from '../../api/axios';
import {
  createPersona,
  deletePersona,
  fetchPersonas,
  updatePersonaAvatar,
} from '../../api/services/personaService';
import { PersonaDetailPanel } from './PersonaDetailPanel';
import { PersonaEditDialog } from './PersonaEditDialog';
import { PersonaCardGrid } from './PersonaCardGrid';
import { PersonaNetworkPicker } from './PersonaNetworkPicker';
import { useActivePersona } from './context/ActivePersonaContext';
import { useAuthContext } from '../../auth/hooks';
import { useRouter } from '../../routes/hooks/useRouter';
import { useSearchParams } from '../../routes/hooks/useSearchParams';
import { paths } from '../../routes/paths';
import { useHeicConverter } from '../../hooks/useHeicConverter';
import { useTranslate } from '../../locales';
import { NETWORK_CHOICES } from '../../utils/network';
import { PHOTO_ACCEPT } from '../../utils/photoFile';

// ----------------------------------------------------------------------

const createSchema = zod.object({
  displayName: zod.string().max(150).optional(),
  headline: zod.string().max(255).optional(),
  bio: zod.string().max(5000).optional(),
  network: zod.enum(NETWORK_CHOICES),
  avatar: zod
    .custom((value) => value == null || value instanceof File, {
      message: 'Invalid avatar file',
    })
    .optional()
    .nullable(),
});

export function PersonaManageView() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { user } = useAuthContext();
  const { syncPersonas, dataVersion } = useActivePersona();
  const { t } = useTranslate('persona');
  const l = useCallback((key) => t(`label.${key}`), [t]);
  const m = useCallback((key) => t(`message.${key}`), [t]);

  const onboarding = searchParams?.get('onboarding') === '1';
  const onboardingDialogShown = useRef(false);

  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [createOpen, setCreateOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const { convert, converting } = useHeicConverter();
  const [editPersonaId, setEditPersonaId] = useState(null);
  const [editDialogId, setEditDialogId] = useState(null);
  const [avatarCacheBustById, setAvatarCacheBustById] = useState({});

  const methods = useForm({
    resolver: zodResolver(createSchema),
    defaultValues: {
      displayName: '',
      headline: '',
      bio: '',
      network: 'BOTH',
      avatar: null,
    },
  });

  const openCreateDialog = useCallback(() => {
    methods.reset({
      displayName: user?.displayName?.trim() || '',
      headline: '',
      bio: '',
      network: 'BOTH',
      avatar: null,
    });
    setCreateOpen(true);
  }, [methods, user?.displayName]);

  const loadPersonas = useCallback(async ({ silent = false } = {}) => {
    try {
      if (!silent) {
        setLoading(true);
      }
      const list = (await fetchPersonas()) ?? [];
      setRows(Array.isArray(list) ? list : []);
      syncPersonas(list);
    } catch (error) {
      enqueueSnackbar(getApiErrorMessage(error, m('loadFail')), { variant: 'error' });
      if (!silent) {
        setRows([]);
      }
    } finally {
      if (!silent) {
        setLoading(false);
      }
    }
  }, [m, syncPersonas]);

  useEffect(() => {
    loadPersonas();
  }, [loadPersonas, dataVersion]);

  useEffect(() => {
    if (!onboarding || loading || onboardingDialogShown.current) {
      return;
    }
    if (rows.length === 0) {
      onboardingDialogShown.current = true;
      openCreateDialog();
    }
  }, [loading, onboarding, openCreateDialog, rows.length]);

  const handleDelete = useCallback(
    async (id) => {
      if (!window.confirm(m('deleteConfirm'))) return;
      try {
        await deletePersona(id);
        enqueueSnackbar(m('deleteSuccess'), { variant: 'success' });
        if (editPersonaId === id) {
          setEditPersonaId(null);
        }
        await loadPersonas();
      } catch (error) {
        enqueueSnackbar(getApiErrorMessage(error, m('deleteFail')), { variant: 'error' });
      }
    },
    [editPersonaId, loadPersonas, m]
  );

  const handleOpenPersona = useCallback((id) => {
    setEditPersonaId((prev) => (prev === id ? null : id));
  }, []);

  const handlePersonaSaved = useCallback(
    ({ personaId, refreshList, bumpAvatar } = {}) => {
      if (personaId != null && bumpAvatar) {
        setAvatarCacheBustById((prev) => ({
          ...prev,
          [personaId]: Date.now(),
        }));
      }
      if (refreshList) {
        loadPersonas({ silent: true });
      }
    },
    [loadPersonas]
  );

  const isLastPersona = rows.length === 1;

  const gridLabels = useMemo(
    () => ({
      createdAt: l('createdAt'),
      delete: l('delete'),
      deleteLastHint: m('deleteLastHint'),
      unnamed: l('unnamedPersona'),
    }),
    [l, m]
  );

  const onCreate = methods.handleSubmit(async (data) => {
    const body = {
      displayName: data.displayName?.trim() || null,
      headline: data.headline?.trim() || null,
      bio: data.bio?.trim() || null,
      network: data.network,
    };

    try {
      setSaving(true);
      const newId = await createPersona(body);

      if (data.avatar instanceof File && newId != null) {
        try {
          await updatePersonaAvatar(newId, data.avatar);
          setAvatarCacheBustById((prev) => ({
            ...prev,
            [newId]: Date.now(),
          }));
        } catch (avatarError) {
          enqueueSnackbar(getApiErrorMessage(avatarError, m('avatarUpdateFail')), {
            variant: 'warning',
          });
        }
      }

      enqueueSnackbar(m('createSuccess'), { variant: 'success' });
      setCreateOpen(false);
      methods.reset();
      await loadPersonas();
      if (onboarding) {
        router.replace(
          searchParams?.get('compose') === '1'
            ? `${paths.main.home}?compose=1`
            : paths.persona.manage
        );
      }
    } catch (error) {
      enqueueSnackbar(getApiErrorMessage(error, m('createFail')), { variant: 'error' });
    } finally {
      setSaving(false);
    }
  });

  return (
    <>
      <PageDocumentTitle title={l('title')} />

      <Box sx={{ p: { xs: 2, md: 3 }, maxWidth: 1200, mx: 'auto' }}>
        {onboarding && rows.length === 0 && !loading && (
          <Alert severity="info" sx={{ mb: 2 }}>
            {m('onboardingBanner')}
          </Alert>
        )}

        <Stack
          direction={{ xs: 'column', sm: 'row' }}
          spacing={1.5}
          sx={{ mb: 3, alignItems: { sm: 'center' }, justifyContent: 'space-between' }}
        >
          <Box>
            <Typography variant="h4">{l('manage')}</Typography>
            <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
              {m('manageSubtitle')}
            </Typography>
          </Box>
          <Stack direction="row" spacing={1} sx={{ flexShrink: 0 }}>
            <Button
              variant="outlined"
              onClick={loadPersonas}
              disabled={loading}
              startIcon={<Iconify icon="solar:refresh-bold" />}
            >
              {l('refresh')}
            </Button>
            <Button
              variant="contained"
              onClick={openCreateDialog}
              startIcon={<Iconify icon="mingcute:add-line" />}
            >
              {l('create')}
            </Button>
          </Stack>
        </Stack>

        {!loading && rows.length === 0 ? (
          <EmptyContent
            filled
            title={l('emptyTitle')}
            description={l('emptyDescription')}
            sx={{ py: 10 }}
            action={
              <Box sx={{ mt: 4 }}>
                <Button
                  variant="contained"
                  onClick={openCreateDialog}
                  startIcon={<Iconify icon="mingcute:add-line" />}
                >
                  {l('create')}
                </Button>
              </Box>
            }
          />
        ) : (
          <Box
            sx={{
              display: 'grid',
              gap: 3,
              alignItems: 'start',
              gridTemplateColumns: {
                xs: '1fr',
                lg: editPersonaId != null ? 'minmax(0, 1fr) minmax(300px, 400px)' : '1fr',
              },
            }}
          >
            <PersonaCardGrid
              personas={rows}
              loading={loading}
              labels={gridLabels}
              onOpen={handleOpenPersona}
              onDelete={handleDelete}
              isLastPersona={isLastPersona}
              avatarCacheBustById={avatarCacheBustById}
              selectedId={editPersonaId}
            />

            {editPersonaId != null && (
              <PersonaDetailPanel
                key={`${editPersonaId}-${dataVersion}`}
                personaId={editPersonaId}
                avatarCacheBust={avatarCacheBustById[editPersonaId]}
                onClose={() => setEditPersonaId(null)}
                onEdit={(id) => setEditDialogId(id)}
              />
            )}
          </Box>
        )}
      </Box>

      <Dialog
        open={createOpen}
        onClose={() => {
          if (saving) return;
          if (onboarding && rows.length === 0) return;
          setCreateOpen(false);
        }}
        fullWidth
        maxWidth="sm"
      >
        <DialogTitle>{onboarding && rows.length === 0 ? l('onboardingTitle') : l('create')}</DialogTitle>
        <Form methods={methods} onSubmit={onCreate}>
          <DialogContent sx={{ display: 'flex', flexDirection: 'column', gap: 2, pt: 1 }}>
            {onboarding && rows.length === 0 && (
              <Typography variant="body2" color="text.secondary">
                {m('onboardingHint')}
              </Typography>
            )}

            <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 0.5 }}>
              <Typography variant="subtitle2" sx={{ alignSelf: 'flex-start' }}>
                {l('avatar')}
              </Typography>
              <Field.UploadAvatar
                name="avatar"
                helperText={m(converting ? 'photoPreparing' : 'avatarCreateHelper')}
                uploadCaption={l('avatarUpload')}
                updateCaption={l('avatarUpdate')}
                accept={PHOTO_ACCEPT}
                disabled={converting}
                onDrop={async (accepted) => {
                  const [file] = await convert(accepted);
                  if (file) methods.setValue('avatar', file, { shouldValidate: true });
                }}
              />
            </Box>

            <Field.Text name="displayName" label={l('displayName')} />
            <Field.Text name="headline" label={l('headline')} />
            <Field.Text name="bio" label={l('bio')} multiline rows={4} />
            <Controller
              name="network"
              control={methods.control}
              render={({ field }) => (
                <PersonaNetworkPicker value={field.value} onChange={field.onChange} disabled={saving} />
              )}
            />
          </DialogContent>
          <DialogActions>
            {!(onboarding && rows.length === 0) && (
              <Button onClick={() => setCreateOpen(false)} disabled={saving}>
                {l('cancel')}
              </Button>
            )}
            <Button type="submit" variant="contained" disabled={saving || converting}>
              {saving ? l('creating') : l('create')}
            </Button>
          </DialogActions>
        </Form>
      </Dialog>

      <PersonaEditDialog
        open={editDialogId != null}
        personaId={editDialogId}
        avatarCacheBust={editDialogId ? avatarCacheBustById[editDialogId] : undefined}
        onClose={() => setEditDialogId(null)}
        onSaved={handlePersonaSaved}
      />

    </>
  );
}