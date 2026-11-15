import { useCallback, useMemo, useState } from 'react';
import { enqueueSnackbar } from 'notistack';

import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Card from '@mui/material/Card';
import Chip from '@mui/material/Chip';
import CircularProgress from '@mui/material/CircularProgress';
import Grid from '@mui/material/Grid';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import { alpha } from '@mui/material/styles';

import { Iconify } from '../../../../components/iconify';
import { EmptyContent } from '../../../../components/emptyContent/EmptyContent';
import { getApiErrorMessage } from '../../../../api/axios';
import { personaExperienceApi } from '../../../../api/services/personaResources';
import { usePersonaCollection } from '../hooks/usePersonaCollection';
import { StudioItemDialog } from '../components/StudioItemDialog';
import { useTranslate } from '../../../../locales';

const emptyForm = { company: '', title: '', location: '', startDate: '', endDate: '', description: '' };

export function PersonaStudioExperienceSection({ personaId }) {
  const { t } = useTranslate('persona');
  const s = useCallback((key) => t(`studio.${key}`), [t]);
  const { items, loading, reload } = usePersonaCollection(personaId, personaExperienceApi.list);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(emptyForm);

  const dialogTitle = useMemo(() => (editingId ? s('experience.editTitle') : s('experience.addTitle')), [editingId, s]);

  const openCreate = () => { setEditingId(null); setForm(emptyForm); setDialogOpen(true); };
  const openEdit = (row) => {
    setEditingId(row.id);
    setForm({
      company: row.company || '',
      title: row.title || '',
      location: row.location || '',
      startDate: row.startDate || '',
      endDate: row.endDate || '',
      description: row.description || '',
    });
    setDialogOpen(true);
  };

  const handleSave = async () => {
    const company = form.company.trim();
    if (!company) {
      enqueueSnackbar(s('experience.companyRequired'), { variant: 'warning' });
      return;
    }
    const body = {
      company,
      title: form.title.trim() || null,
      location: form.location.trim() || null,
      startDate: form.startDate || null,
      endDate: form.endDate || null,
      description: form.description.trim() || null,
    };
    try {
      setSaving(true);
      if (editingId) await personaExperienceApi.update(personaId, editingId, body);
      else await personaExperienceApi.create(personaId, body);
      enqueueSnackbar(s('saved'), { variant: 'success' });
      setDialogOpen(false);
      reload();
    } catch (error) {
      enqueueSnackbar(getApiErrorMessage(error, s('saveFail')), { variant: 'error' });
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm(s('confirmDelete'))) return;
    try {
      await personaExperienceApi.remove(personaId, id);
      reload();
    } catch (error) {
      enqueueSnackbar(getApiErrorMessage(error, s('deleteFail')), { variant: 'error' });
    }
  };

  if (loading) {
    return <Box sx={{ py: 8, display: 'flex', justifyContent: 'center' }}><CircularProgress /></Box>;
  }

  return (
    <Box>
      <Stack direction="row" sx={{ mb: 3, justifyContent: 'space-between', alignItems: 'center' }}>
        <Typography variant="h5">{s('nav.experience')}</Typography>
        <Button variant="soft" color="secondary" startIcon={<Iconify icon="mingcute:add-line" />} onClick={openCreate}>{s('add')}</Button>
      </Stack>
      {!items.length ? (
        <EmptyContent title={s('experience.empty')} />
      ) : (
        <Grid container spacing={2}>
          {items.map((row, index) => (
            <Grid key={row.id} size={{ xs: 12, md: 6 }}>
              <Card
                sx={(theme) => ({
                  p: 2.5,
                  height: 1,
                  borderLeft: `4px solid ${theme.palette.secondary.main}`,
                  bgcolor: index % 2 === 0 ? alpha(theme.palette.secondary.main, 0.04) : 'background.paper',
                })}
              >
                <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'flex-start' }}>
                  <Box>
                    <Typography variant="overline" color="secondary">{row.company}</Typography>
                    <Typography variant="h6">{row.title || '—'}</Typography>
                    {row.location && <Chip size="small" icon={<Iconify icon="solar:map-point-bold" width={16} />} label={row.location} sx={{ mt: 1 }} />}
                  </Box>
                  <Typography variant="caption" color="text.secondary">
                    {[row.startDate, row.endDate || '…'].filter(Boolean).join(' → ')}
                  </Typography>
                </Stack>
                {row.description && (
                  <Typography variant="body2" sx={{ mt: 2, color: 'text.secondary' }}>{row.description}</Typography>
                )}
                <Stack direction="row" spacing={1} sx={{ mt: 2 }}>
                  <Button size="small" onClick={() => openEdit(row)}>{s('edit')}</Button>
                  <Button size="small" color="error" onClick={() => handleDelete(row.id)}>{s('delete')}</Button>
                </Stack>
              </Card>
            </Grid>
          ))}
        </Grid>
      )}
      <StudioItemDialog open={dialogOpen} title={dialogTitle} onClose={() => setDialogOpen(false)} onSubmit={handleSave} saving={saving} saveLabel={s('save')} cancelLabel={s('cancel')}>
        <TextField required label={s('experience.company')} value={form.company} onChange={(e) => setForm({ ...form, company: e.target.value })} fullWidth />
        <TextField label={s('experience.title')} value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} fullWidth />
        <TextField label={s('experience.location')} value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} fullWidth />
        <Stack direction="row" spacing={2}>
          <TextField type="date" label={s('startDate')} value={form.startDate} onChange={(e) => setForm({ ...form, startDate: e.target.value })} InputLabelProps={{ shrink: true }} fullWidth />
          <TextField type="date" label={s('endDate')} value={form.endDate} onChange={(e) => setForm({ ...form, endDate: e.target.value })} InputLabelProps={{ shrink: true }} fullWidth />
        </Stack>
        <TextField label={s('description')} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} multiline minRows={3} fullWidth />
      </StudioItemDialog>
    </Box>
  );
}