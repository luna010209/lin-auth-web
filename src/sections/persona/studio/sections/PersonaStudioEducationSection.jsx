import { useCallback, useMemo, useState } from 'react';
import { enqueueSnackbar } from 'notistack';

import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Card from '@mui/material/Card';
import CircularProgress from '@mui/material/CircularProgress';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import { alpha } from '@mui/material/styles';

import { Iconify } from '../../../../components/iconify';
import { EmptyContent } from '../../../../components/emptyContent/EmptyContent';
import { getApiErrorMessage } from '../../../../api/axios';
import { personaEducationApi } from '../../../../api/services/personaResources';
import { usePersonaCollection } from '../hooks/usePersonaCollection';
import { StudioItemDialog } from '../components/StudioItemDialog';
import { useTranslate } from '../../../../locales';

function formatYearRange(start, end) {
  const s = start ? String(start).slice(0, 4) : '—';
  const e = end ? String(end).slice(0, 4) : 'Present';
  return `${s} – ${e}`;
}

const emptyForm = {
  school: '',
  degree: '',
  fieldOfStudy: '',
  startDate: '',
  endDate: '',
  description: '',
};

export function PersonaStudioEducationSection({ personaId }) {
  const { t } = useTranslate('persona');
  const s = useCallback((key) => t(`studio.${key}`), [t]);
  const { items, loading, reload } = usePersonaCollection(personaId, personaEducationApi.list);

  const [dialogOpen, setDialogOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(emptyForm);

  const dialogTitle = useMemo(
    () => (editingId ? s('education.editTitle') : s('education.addTitle')),
    [editingId, s]
  );

  const openCreate = () => {
    setEditingId(null);
    setForm(emptyForm);
    setDialogOpen(true);
  };

  const openEdit = (row) => {
    setEditingId(row.id);
    setForm({
      school: row.school || '',
      degree: row.degree || '',
      fieldOfStudy: row.fieldOfStudy || '',
      startDate: row.startDate || '',
      endDate: row.endDate || '',
      description: row.description || '',
    });
    setDialogOpen(true);
  };

  const handleSave = async () => {
    const school = form.school.trim();
    if (!school) {
      enqueueSnackbar(s('education.schoolRequired'), { variant: 'warning' });
      return;
    }
    const body = {
      school,
      degree: form.degree.trim() || null,
      fieldOfStudy: form.fieldOfStudy.trim() || null,
      startDate: form.startDate || null,
      endDate: form.endDate || null,
      description: form.description.trim() || null,
    };
    try {
      setSaving(true);
      if (editingId) {
        await personaEducationApi.update(personaId, editingId, body);
      } else {
        await personaEducationApi.create(personaId, body);
      }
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
      await personaEducationApi.remove(personaId, id);
      enqueueSnackbar(s('deleted'), { variant: 'success' });
      reload();
    } catch (error) {
      enqueueSnackbar(getApiErrorMessage(error, s('deleteFail')), { variant: 'error' });
    }
  };

  if (loading) {
    return (
      <Box sx={{ py: 8, display: 'flex', justifyContent: 'center' }}>
        <CircularProgress />
      </Box>
    );
  }

  return (
    <Card
      sx={(theme) => ({
        p: { xs: 2, md: 3 },
        background: `linear-gradient(135deg, ${alpha(theme.palette.info.main, 0.08)} 0%, ${theme.palette.background.paper} 55%)`,
      })}
    >
      <Stack direction="row" sx={{ mb: 3, alignItems: 'center', justifyContent: 'space-between' }}>
        <Stack direction="row" spacing={1.5} sx={{ alignItems: 'center' }}>
          <Iconify icon="solar:square-academic-cap-bold" width={32} sx={{ color: 'info.main' }} />
          <Box>
            <Typography variant="h5">{s('nav.education')}</Typography>
            <Typography variant="body2" color="text.secondary">
              {s('education.subtitle')}
            </Typography>
          </Box>
        </Stack>
        <Button variant="contained" color="info" startIcon={<Iconify icon="mingcute:add-line" />} onClick={openCreate}>
          {s('add')}
        </Button>
      </Stack>

      {!items.length ? (
        <EmptyContent title={s('education.empty')} sx={{ py: 6 }} />
      ) : (
        <Stack spacing={0} sx={{ pl: { xs: 0, sm: 2 } }}>
          {items.map((row, index) => (
            <Stack key={row.id} direction="row" spacing={2} sx={{ pb: 3, position: 'relative' }}>
              <Box
                sx={(theme) => ({
                  width: 14,
                  flexShrink: 0,
                  display: 'flex',
                  justifyContent: 'center',
                  '&::before': {
                    content: '""',
                    position: 'absolute',
                    left: 6,
                    top: index === 0 ? 12 : 0,
                    bottom: index === items.length - 1 ? '50%' : 0,
                    width: 2,
                    bgcolor: alpha(theme.palette.info.main, 0.35),
                  },
                })}
              >
                <Box
                  sx={(theme) => ({
                    width: 14,
                    height: 14,
                    borderRadius: '50%',
                    mt: 1.5,
                    border: `3px solid ${theme.palette.info.main}`,
                    bgcolor: 'background.paper',
                    zIndex: 1,
                  })}
                />
              </Box>
              <Box sx={{ flexGrow: 1 }}>
                <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mb: 0.5 }}>
                  {formatYearRange(row.startDate, row.endDate)}
                </Typography>
                <Card variant="outlined" sx={{ p: 2, borderRadius: 2 }}>
                  <Typography variant="subtitle1" sx={{ fontWeight: 700 }}>
                    {row.school}
                  </Typography>
                  {(row.degree || row.fieldOfStudy) && (
                    <Typography variant="body2" color="text.secondary">
                      {[row.degree, row.fieldOfStudy].filter(Boolean).join(' · ')}
                    </Typography>
                  )}
                  {row.description && (
                    <Typography variant="body2" sx={{ mt: 1, whiteSpace: 'pre-wrap' }}>
                      {row.description}
                    </Typography>
                  )}
                  <Stack direction="row" spacing={1} sx={{ mt: 1.5 }}>
                    <Button size="small" onClick={() => openEdit(row)}>
                      {s('edit')}
                    </Button>
                    <Button size="small" color="error" onClick={() => handleDelete(row.id)}>
                      {s('delete')}
                    </Button>
                  </Stack>
                </Card>
              </Box>
            </Stack>
          ))}
        </Stack>
      )}

      <StudioItemDialog
        open={dialogOpen}
        title={dialogTitle}
        onClose={() => setDialogOpen(false)}
        onSubmit={handleSave}
        saving={saving}
        saveLabel={s('save')}
        cancelLabel={s('cancel')}
      >
        <TextField label={s('education.school')} required value={form.school} onChange={(e) => setForm({ ...form, school: e.target.value })} fullWidth />
        <TextField label={s('education.degree')} value={form.degree} onChange={(e) => setForm({ ...form, degree: e.target.value })} fullWidth />
        <TextField label={s('education.field')} value={form.fieldOfStudy} onChange={(e) => setForm({ ...form, fieldOfStudy: e.target.value })} fullWidth />
        <Stack direction="row" spacing={2}>
          <TextField type="date" label={s('startDate')} value={form.startDate} onChange={(e) => setForm({ ...form, startDate: e.target.value })} InputLabelProps={{ shrink: true }} fullWidth />
          <TextField type="date" label={s('endDate')} value={form.endDate} onChange={(e) => setForm({ ...form, endDate: e.target.value })} InputLabelProps={{ shrink: true }} fullWidth />
        </Stack>
        <TextField label={s('description')} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} multiline minRows={3} fullWidth />
      </StudioItemDialog>
    </Card>
  );
}