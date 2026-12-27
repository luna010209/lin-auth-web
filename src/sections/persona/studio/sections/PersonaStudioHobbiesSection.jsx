import { useCallback, useState } from 'react';
import { enqueueSnackbar } from 'notistack';

import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Chip from '@mui/material/Chip';
import CircularProgress from '@mui/material/CircularProgress';
import Fab from '@mui/material/Fab';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import { alpha } from '@mui/material/styles';

import { Iconify } from '../../../../components/iconify';
import { EmptyContent } from '../../../../components/emptyContent/EmptyContent';
import { getApiErrorMessage } from '../../../../api/axios';
import { personaHobbyApi } from '../../../../api/services/personaResources';
import { usePersonaCollection } from '../hooks/usePersonaCollection';
import { StudioItemDialog } from '../components/StudioItemDialog';
import { useTranslate } from '../../../../locales';

const COLORS = ['error', 'warning', 'info', 'success', 'secondary', 'primary'];

export function PersonaStudioHobbiesSection({ personaId }) {
  const { t } = useTranslate('persona');
  const s = useCallback((key) => t(`studio.${key}`), [t]);
  const { items, loading, reload } = usePersonaCollection(personaId, personaHobbyApi.list);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [name, setName] = useState('');

  const handleSave = async () => {
    const value = name.trim();
    if (!value) {
      enqueueSnackbar(s('hobbies.nameRequired'), { variant: 'warning' });
      return;
    }
    try {
      setSaving(true);
      await personaHobbyApi.create(personaId, { name: value });
      setDialogOpen(false);
      setName('');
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
    <Box sx={{ position: 'relative', minHeight: 280 }}>
      <Typography variant="h5" sx={{ mb: 2 }}>{s('nav.hobbies')}</Typography>
      {!items.length ? <EmptyContent title={s('hobbies.empty')} /> : (
        <Stack direction="row" useFlexGap sx={{ flexWrap: 'wrap', gap: 1.5 }}>
          {items.map((row, i) => (
            <Chip
              key={row.id}
              label={row.name}
              color={COLORS[i % COLORS.length]}
              variant="soft"
              onDelete={async () => {
                try {
                  await personaHobbyApi.remove(personaId, row.id);
                  reload();
                } catch (error) {
                  enqueueSnackbar(getApiErrorMessage(error, s('deleteFail')), { variant: 'error' });
                }
              }}
              sx={(theme) => ({
                fontSize: '0.95rem',
                py: 2.5,
                px: 0.5,
                borderRadius: 99,
                boxShadow: `0 8px 24px ${alpha(theme.palette[COLORS[i % COLORS.length]].main, 0.25)}`,
              })}
            />
          ))}
        </Stack>
      )}
      <Fab color="error" sx={{ position: 'absolute', right: 16, bottom: 16 }} onClick={() => setDialogOpen(true)}>
        <Iconify icon="solar:heart-plus-bold" />
      </Fab>
      <StudioItemDialog open={dialogOpen} title={s('hobbies.addTitle')} onClose={() => setDialogOpen(false)} onSubmit={handleSave} saving={saving} saveLabel={s('save')} cancelLabel={s('cancel')}>
        <TextField autoFocus label={s('hobbies.name')} value={name} onChange={(e) => setName(e.target.value)} fullWidth />
      </StudioItemDialog>
    </Box>
  );
}