import { useCallback, useState } from 'react';
import { enqueueSnackbar } from 'notistack';

import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Card from '@mui/material/Card';
import CircularProgress from '@mui/material/CircularProgress';
import IconButton from '@mui/material/IconButton';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';

import { Iconify } from '../../../../components/iconify';
import { EmptyContent } from '../../../../components/emptyContent/EmptyContent';
import { getApiErrorMessage } from '../../../../api/axios';
import {
  createPersonaCertificateWithFile,
  personaCertificateApi,
  updatePersonaCertificateWithFile,
} from '../../../../api/services/personaResources';
import { usePersonaCollection } from '../hooks/usePersonaCollection';
import { StudioItemDialog } from '../components/StudioItemDialog';
import { useHeicConverter } from '../../../../hooks/useHeicConverter';
import { useTranslate } from '../../../../locales';

const emptyForm = { name: '', issuingOrganization: '', issueDate: '', expirationDate: '' };

export function PersonaStudioCertificatesSection({ personaId }) {
  const { t } = useTranslate('persona');
  const s = useCallback((key) => t(`studio.${key}`), [t]);
  const { items, loading, reload } = usePersonaCollection(personaId, personaCertificateApi.list);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [file, setFile] = useState(null);
  const { convert, converting } = useHeicConverter();

  const pickFile = async (event) => {
    const picked = Array.from(event.target.files ?? []);
    event.target.value = '';
    const [ready] = await convert(picked);
    if (ready) setFile(ready);
  };

  const move = async (index, dir) => {
    const swap = index + dir;
    if (swap < 0 || swap >= items.length) return;
    const order = items.map((row, i) => {
      if (i === index) return { certificateId: items[swap].id, sortOrder: i + 1 };
      if (i === swap) return { certificateId: items[index].id, sortOrder: i + 1 };
      return { certificateId: row.id, sortOrder: i + 1 };
    });
    try {
      await personaCertificateApi.reorder(personaId, order);
      reload();
    } catch (error) {
      enqueueSnackbar(getApiErrorMessage(error, s('reorderFail')), { variant: 'error' });
    }
  };

  const handleSave = async () => {
    const name = form.name.trim();
    if (!name) {
      enqueueSnackbar(s('certificates.nameRequired'), { variant: 'warning' });
      return;
    }
    if (!editingId && !file) {
      enqueueSnackbar(s('certificates.fileRequired'), { variant: 'warning' });
      return;
    }
    const fields = {
      name,
      issuingOrganization: form.issuingOrganization.trim() || null,
      issueDate: form.issueDate || null,
      expirationDate: form.expirationDate || null,
    };
    try {
      setSaving(true);
      if (editingId) {
        await updatePersonaCertificateWithFile(personaId, editingId, fields, file);
      } else {
        await createPersonaCertificateWithFile(personaId, fields, file);
      }
      setDialogOpen(false);
      setFile(null);
      reload();
    } catch (error) {
      enqueueSnackbar(getApiErrorMessage(error, s('saveFail')), { variant: 'error' });
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return <Box sx={{ py: 8, display: 'flex', justifyContent: 'center' }}><CircularProgress /></Box>;
  }

  return (
    <Box>
      <Stack direction="row" sx={{ mb: 2, justifyContent: 'space-between' }}>
        <Typography variant="h5">{s('nav.certificates')}</Typography>
        <Button variant="contained" color="warning" onClick={() => { setEditingId(null); setForm(emptyForm); setFile(null); setDialogOpen(true); }}>{s('add')}</Button>
      </Stack>
      {!items.length ? <EmptyContent title={s('certificates.empty')} /> : (
        <Box
          sx={{
            columnCount: { xs: 1, sm: 2, lg: 3 },
            columnGap: 2,
          }}
        >
          {items.map((row, index) => (
            <Card key={row.id} sx={{ breakInside: 'avoid', mb: 2, overflow: 'hidden' }}>
              {row.certificateUrl && (
                <Box
                  component="img"
                  src={row.certificateUrl}
                  alt={row.name}
                  sx={{ width: 1, maxHeight: 160, objectFit: 'cover' }}
                />
              )}
              <Box sx={{ p: 2 }}>
                <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'flex-start' }}>
                  <Box>
                    <Typography variant="subtitle1" sx={{ fontWeight: 700 }}>{row.name}</Typography>
                    {row.issuingOrganization && (
                      <Typography variant="body2" color="text.secondary">{row.issuingOrganization}</Typography>
                    )}
                  </Box>
                  <Stack direction="row">
                    <IconButton size="small" onClick={() => move(index, -1)}><Iconify icon="solar:alt-arrow-up-bold" /></IconButton>
                    <IconButton size="small" onClick={() => move(index, 1)}><Iconify icon="solar:alt-arrow-down-bold" /></IconButton>
                  </Stack>
                </Stack>
                <Stack direction="row" spacing={1} sx={{ mt: 1 }}>
                  <Button size="small" onClick={() => { setEditingId(row.id); setForm({ name: row.name || '', issuingOrganization: row.issuingOrganization || '', issueDate: row.issueDate || '', expirationDate: row.expirationDate || '' }); setFile(null); setDialogOpen(true); }}>{s('edit')}</Button>
                  <Button size="small" color="error" onClick={async () => { await personaCertificateApi.remove(personaId, row.id); reload(); }}>{s('delete')}</Button>
                </Stack>
              </Box>
            </Card>
          ))}
        </Box>
      )}
      <StudioItemDialog open={dialogOpen} title={editingId ? s('certificates.editTitle') : s('certificates.addTitle')} onClose={() => setDialogOpen(false)} onSubmit={handleSave} saving={saving || converting} saveLabel={s('save')} cancelLabel={s('cancel')}>
        <TextField required label={s('certificates.name')} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} fullWidth />
        <TextField label={s('certificates.issuer')} value={form.issuingOrganization} onChange={(e) => setForm({ ...form, issuingOrganization: e.target.value })} fullWidth />
        <Stack direction="row" spacing={2}>
          <TextField type="date" label={s('certificates.issueDate')} value={form.issueDate} onChange={(e) => setForm({ ...form, issueDate: e.target.value })} InputLabelProps={{ shrink: true }} fullWidth />
          <TextField type="date" label={s('certificates.expiry')} value={form.expirationDate} onChange={(e) => setForm({ ...form, expirationDate: e.target.value })} InputLabelProps={{ shrink: true }} fullWidth />
        </Stack>
        <Button component="label" variant="outlined" fullWidth disabled={converting}>
          {converting ? t('message.photoPreparing') : file?.name || s('certificates.pickFile')}
          <input hidden type="file" accept="image/*,application/pdf" onChange={pickFile} />
        </Button>
      </StudioItemDialog>
    </Box>
  );
}