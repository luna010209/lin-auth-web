import { useCallback, useState } from 'react';
import { enqueueSnackbar } from 'notistack';

import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Card from '@mui/material/Card';
import CircularProgress from '@mui/material/CircularProgress';
import IconButton from '@mui/material/IconButton';
import LinearProgress from '@mui/material/LinearProgress';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import { alpha } from '@mui/material/styles';

import { Iconify } from '../../../../components/iconify';
import { EmptyContent } from '../../../../components/emptyContent/EmptyContent';
import { getApiErrorMessage } from '../../../../api/axios';
import { personaSkillApi } from '../../../../api/services/personaResources';
import { usePersonaCollection } from '../hooks/usePersonaCollection';
import { StudioItemDialog } from '../components/StudioItemDialog';
import { useTranslate } from '../../../../locales';

function proficiencyPercent(value) {
  const v = (value || '').toLowerCase();
  if (v.includes('expert') || v.includes('native')) return 95;
  if (v.includes('advanced') || v.includes('fluent')) return 80;
  if (v.includes('intermediate')) return 55;
  if (v.includes('beginner') || v.includes('basic')) return 30;
  return 50;
}

const emptyForm = { name: '', proficiency: '' };

export function PersonaStudioSkillsSection({ personaId }) {
  const { t } = useTranslate('persona');
  const s = useCallback((key) => t(`studio.${key}`), [t]);
  const { items, loading, reload } = usePersonaCollection(personaId, personaSkillApi.list);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(emptyForm);

  const move = async (index, dir) => {
    const swap = index + dir;
    if (swap < 0 || swap >= items.length) return;
    const order = items.map((row, i) => {
      if (i === index) return { skillId: items[swap].id, sortOrder: i + 1 };
      if (i === swap) return { skillId: items[index].id, sortOrder: i + 1 };
      return { skillId: row.id, sortOrder: i + 1 };
    });
    try {
      await personaSkillApi.reorder(personaId, order);
      reload();
    } catch (error) {
      enqueueSnackbar(getApiErrorMessage(error, s('reorderFail')), { variant: 'error' });
    }
  };

  const handleSave = async () => {
    const name = form.name.trim();
    if (!name) {
      enqueueSnackbar(s('skills.nameRequired'), { variant: 'warning' });
      return;
    }
    const body = { name, proficiency: form.proficiency.trim() || null };
    try {
      setSaving(true);
      if (editingId) await personaSkillApi.update(personaId, editingId, body);
      else await personaSkillApi.create(personaId, body);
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
    <Card sx={(theme) => ({ p: 3, background: `radial-gradient(circle at top right, ${alpha(theme.palette.success.main, 0.15)}, transparent 50%)` })}>
      <Stack direction="row" sx={{ mb: 3, justifyContent: 'space-between' }}>
        <Typography variant="h5">{s('nav.skills')}</Typography>
        <Button color="success" variant="contained" onClick={() => { setEditingId(null); setForm(emptyForm); setDialogOpen(true); }}>{s('add')}</Button>
      </Stack>
      {!items.length ? <EmptyContent title={s('skills.empty')} /> : (
        <Stack spacing={2}>
          {items.map((row, index) => (
            <Box key={row.id}>
              <Stack direction="row" sx={{ alignItems: 'center', justifyContent: 'space-between' }}>
                <Typography sx={{ fontWeight: 600 }}>{row.name}</Typography>
                <Stack direction="row" spacing={0.5}>
                  <IconButton size="small" onClick={() => move(index, -1)}><Iconify icon="solar:alt-arrow-up-bold" /></IconButton>
                  <IconButton size="small" onClick={() => move(index, 1)}><Iconify icon="solar:alt-arrow-down-bold" /></IconButton>
                  <Button size="small" onClick={() => { setEditingId(row.id); setForm({ name: row.name, proficiency: row.proficiency || '' }); setDialogOpen(true); }}>{s('edit')}</Button>
                  <Button size="small" color="error" onClick={async () => { await personaSkillApi.remove(personaId, row.id); reload(); }}>{s('delete')}</Button>
                </Stack>
              </Stack>
              <LinearProgress variant="determinate" value={proficiencyPercent(row.proficiency)} color="success" sx={{ mt: 1, height: 8, borderRadius: 1 }} />
              {row.proficiency && <Typography variant="caption" color="text.secondary">{row.proficiency}</Typography>}
            </Box>
          ))}
        </Stack>
      )}
      <StudioItemDialog open={dialogOpen} title={editingId ? s('skills.editTitle') : s('skills.addTitle')} onClose={() => setDialogOpen(false)} onSubmit={handleSave} saving={saving} saveLabel={s('save')} cancelLabel={s('cancel')}>
        <TextField required label={s('skills.name')} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} fullWidth />
        <TextField label={s('skills.proficiency')} placeholder="Beginner · Intermediate · Advanced" value={form.proficiency} onChange={(e) => setForm({ ...form, proficiency: e.target.value })} fullWidth />
      </StudioItemDialog>
    </Card>
  );
}