import { useCallback, useState } from 'react';
import { enqueueSnackbar } from 'notistack';

import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Card from '@mui/material/Card';
import CircularProgress from '@mui/material/CircularProgress';
import Grid from '@mui/material/Grid';
import IconButton from '@mui/material/IconButton';
import Link from '@mui/material/Link';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';

import { Iconify } from '../../../../components/iconify';
import { EmptyContent } from '../../../../components/emptyContent/EmptyContent';
import { getApiErrorMessage } from '../../../../api/axios';
import { personaProjectApi } from '../../../../api/services/personaResources';
import { usePersonaCollection } from '../hooks/usePersonaCollection';
import { StudioItemDialog } from '../components/StudioItemDialog';
import { useTranslate } from '../../../../locales';

const emptyForm = { title: '', description: '', url: '', startDate: '', endDate: '' };

export function PersonaStudioProjectsSection({ personaId }) {
  const { t } = useTranslate('persona');
  const s = useCallback((key) => t(`studio.${key}`), [t]);
  const { items, loading, reload } = usePersonaCollection(personaId, personaProjectApi.list);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(emptyForm);

  const move = async (index, dir) => {
    const swap = index + dir;
    if (swap < 0 || swap >= items.length) return;
    const order = items.map((row, i) => {
      if (i === index) return { projectId: items[swap].id, sortOrder: i + 1 };
      if (i === swap) return { projectId: items[index].id, sortOrder: i + 1 };
      return { projectId: row.id, sortOrder: i + 1 };
    });
    try {
      await personaProjectApi.reorder(personaId, order);
      reload();
    } catch (error) {
      enqueueSnackbar(getApiErrorMessage(error, s('reorderFail')), { variant: 'error' });
    }
  };

  const handleSave = async () => {
    const title = form.title.trim();
    if (!title) {
      enqueueSnackbar(s('projects.titleRequired'), { variant: 'warning' });
      return;
    }
    const body = {
      title,
      description: form.description.trim() || null,
      url: form.url.trim() || null,
      startDate: form.startDate || null,
      endDate: form.endDate || null,
    };
    try {
      setSaving(true);
      if (editingId) await personaProjectApi.update(personaId, editingId, body);
      else await personaProjectApi.create(personaId, body);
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
    <Box>
      <Stack direction="row" sx={{ mb: 2, justifyContent: 'space-between' }}>
        <Typography variant="h5">{s('nav.projects')}</Typography>
        <Button variant="contained" color="warning" onClick={() => { setEditingId(null); setForm(emptyForm); setDialogOpen(true); }}>{s('add')}</Button>
      </Stack>
      {!items.length ? <EmptyContent title={s('projects.empty')} /> : (
        <Grid container spacing={2}>
          {items.map((row, index) => (
            <Grid key={row.id} size={{ xs: 12, sm: 6, lg: 4 }}>
              <Card sx={{ p: 2, height: 1, display: 'flex', flexDirection: 'column', bgcolor: 'warning.lighter' }}>
                <Stack direction="row" sx={{ justifyContent: 'space-between' }}>
                  <Typography variant="h6">{row.title}</Typography>
                  <Stack direction="row">
                    <IconButton size="small" onClick={() => move(index, -1)}><Iconify icon="solar:alt-arrow-left-bold" /></IconButton>
                    <IconButton size="small" onClick={() => move(index, 1)}><Iconify icon="solar:alt-arrow-right-bold" /></IconButton>
                  </Stack>
                </Stack>
                {row.description && <Typography variant="body2" sx={{ mt: 1, flexGrow: 1 }}>{row.description}</Typography>}
                {row.url && (
                  <Link href={row.url} target="_blank" rel="noopener" sx={{ mt: 1 }}>{row.url}</Link>
                )}
                <Stack direction="row" spacing={1} sx={{ mt: 2 }}>
                  <Button size="small" onClick={() => { setEditingId(row.id); setForm({ title: row.title || '', description: row.description || '', url: row.url || '', startDate: row.startDate || '', endDate: row.endDate || '' }); setDialogOpen(true); }}>{s('edit')}</Button>
                  <Button size="small" color="error" onClick={async () => { await personaProjectApi.remove(personaId, row.id); reload(); }}>{s('delete')}</Button>
                </Stack>
              </Card>
            </Grid>
          ))}
        </Grid>
      )}
      <StudioItemDialog open={dialogOpen} title={editingId ? s('projects.editTitle') : s('projects.addTitle')} onClose={() => setDialogOpen(false)} onSubmit={handleSave} saving={saving} saveLabel={s('save')} cancelLabel={s('cancel')}>
        <TextField required label={s('projects.title')} value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} fullWidth />
        <TextField label={s('description')} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} multiline minRows={2} fullWidth />
        <TextField label="URL" value={form.url} onChange={(e) => setForm({ ...form, url: e.target.value })} fullWidth />
        <Stack direction="row" spacing={2}>
          <TextField type="date" label={s('startDate')} value={form.startDate} onChange={(e) => setForm({ ...form, startDate: e.target.value })} InputLabelProps={{ shrink: true }} fullWidth />
          <TextField type="date" label={s('endDate')} value={form.endDate} onChange={(e) => setForm({ ...form, endDate: e.target.value })} InputLabelProps={{ shrink: true }} fullWidth />
        </Stack>
      </StudioItemDialog>
    </Box>
  );
}