import { useCallback, useState } from 'react';
import { enqueueSnackbar } from 'notistack';

import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Card from '@mui/material/Card';
import CircularProgress from '@mui/material/CircularProgress';
import Link from '@mui/material/Link';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import { alpha } from '@mui/material/styles';

import { Iconify } from '../../../../components/iconify';
import { EmptyContent } from '../../../../components/emptyContent/EmptyContent';
import { getApiErrorMessage } from '../../../../api/axios';
import { personaWebsiteApi } from '../../../../api/services/personaResources';
import { usePersonaCollection } from '../hooks/usePersonaCollection';
import { StudioItemDialog } from '../components/StudioItemDialog';
import { useTranslate } from '../../../../locales';

const emptyForm = { url: '', label: '' };

export function PersonaStudioWebsitesSection({ personaId }) {
  const { t } = useTranslate('persona');
  const s = useCallback((key) => t(`studio.${key}`), [t]);
  const { items, loading, reload } = usePersonaCollection(personaId, personaWebsiteApi.list);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(emptyForm);

  const handleSave = async () => {
    const url = form.url.trim();
    if (!url) {
      enqueueSnackbar(s('websites.urlRequired'), { variant: 'warning' });
      return;
    }
    const body = { url, label: form.label.trim() || null };
    try {
      setSaving(true);
      if (editingId) await personaWebsiteApi.update(personaId, editingId, body);
      else await personaWebsiteApi.create(personaId, body);
      setDialogOpen(false);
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
    <Stack spacing={2}>
      <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'center' }}>
        <Typography variant="h5">{s('nav.websites')}</Typography>
        <Button color="error" variant="outlined" startIcon={<Iconify icon="solar:link-bold" />} onClick={() => { setEditingId(null); setForm(emptyForm); setDialogOpen(true); }}>{s('add')}</Button>
      </Stack>
      {!items.length ? <EmptyContent title={s('websites.empty')} /> : (
        items.map((row) => (
          <Card
            key={row.id}
            sx={(theme) => ({
              p: 2,
              display: 'flex',
              alignItems: 'center',
              gap: 2,
              background: `linear-gradient(90deg, ${alpha(theme.palette.error.main, 0.12)} 0%, transparent 70%)`,
            })}
          >
            <Iconify icon="solar:globus-bold" width={40} sx={{ color: 'error.main' }} />
            <Box sx={{ flexGrow: 1, minWidth: 0 }}>
              <Typography variant="subtitle1" noWrap>{row.label || row.url}</Typography>
              <Link href={row.url} target="_blank" rel="noopener" variant="body2" noWrap sx={{ display: 'block' }}>{row.url}</Link>
            </Box>
            <Button size="small" onClick={() => { setEditingId(row.id); setForm({ url: row.url || '', label: row.label || '' }); setDialogOpen(true); }}>{s('edit')}</Button>
            <Button size="small" color="error" onClick={async () => { await personaWebsiteApi.remove(personaId, row.id); reload(); }}>{s('delete')}</Button>
          </Card>
        ))
      )}
      <StudioItemDialog open={dialogOpen} title={editingId ? s('websites.editTitle') : s('websites.addTitle')} onClose={() => setDialogOpen(false)} onSubmit={handleSave} saving={saving} saveLabel={s('save')} cancelLabel={s('cancel')}>
        <TextField required label="URL" value={form.url} onChange={(e) => setForm({ ...form, url: e.target.value })} fullWidth />
        <TextField label={s('websites.label')} value={form.label} onChange={(e) => setForm({ ...form, label: e.target.value })} fullWidth />
      </StudioItemDialog>
    </Stack>
  );
}