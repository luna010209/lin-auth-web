import { useCallback, useState } from 'react';
import { enqueueSnackbar } from 'notistack';

import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Card from '@mui/material/Card';
import CircularProgress from '@mui/material/CircularProgress';
import MenuItem from '@mui/material/MenuItem';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';

import { EmptyContent } from '../../../../components/emptyContent/EmptyContent';
import { getApiErrorMessage } from '../../../../api/axios';
import { personaLanguageApi } from '../../../../api/services/personaResources';
import { LANGUAGE_OPTIONS } from '../personaStudioConfig';
import { usePersonaCollection } from '../hooks/usePersonaCollection';
import { StudioItemDialog } from '../components/StudioItemDialog';
import { useTranslate } from '../../../../locales';

const LANGUAGE_LABELS = {
  VI: 'Tiếng Việt',
  EN: 'English',
  KO: '한국어',
  JA: '日本語',
  ZH: '中文',
};

export function PersonaStudioLanguagesSection({ personaId }) {
  const { t } = useTranslate('persona');
  const s = useCallback((key) => t(`studio.${key}`), [t]);
  const { items, loading, reload } = usePersonaCollection(personaId, personaLanguageApi.list);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [language, setLanguage] = useState('EN');

  const handleSave = async () => {
    try {
      setSaving(true);
      await personaLanguageApi.create(personaId, { language });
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
        <Typography variant="h5">{s('nav.languages')}</Typography>
        <Button variant="contained" color="info" onClick={() => setDialogOpen(true)}>{s('add')}</Button>
      </Stack>
      {!items.length ? <EmptyContent title={s('languages.empty')} /> : (
        <Stack direction="row" useFlexGap sx={{ flexWrap: 'wrap', gap: 2 }}>
          {items.map((row) => (
            <Card key={row.id} sx={{ width: 140, textAlign: 'center', p: 2, borderRadius: 3 }}>
              <Typography variant="h4" sx={{ lineHeight: 1 }}>{row.language}</Typography>
              <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 0.5 }}>
                {LANGUAGE_LABELS[row.language] || row.language}
              </Typography>
              <Button size="small" color="error" sx={{ mt: 1 }} onClick={async () => { await personaLanguageApi.remove(personaId, row.id); reload(); }}>
                {s('delete')}
              </Button>
            </Card>
          ))}
        </Stack>
      )}
      <StudioItemDialog open={dialogOpen} title={s('languages.addTitle')} onClose={() => setDialogOpen(false)} onSubmit={handleSave} saving={saving} saveLabel={s('save')} cancelLabel={s('cancel')}>
        <TextField select label={s('languages.pick')} value={language} onChange={(e) => setLanguage(e.target.value)} fullWidth>
          {LANGUAGE_OPTIONS.map((code) => (
            <MenuItem key={code} value={code}>{LANGUAGE_LABELS[code] || code}</MenuItem>
          ))}
        </TextField>
      </StudioItemDialog>
    </Box>
  );
}