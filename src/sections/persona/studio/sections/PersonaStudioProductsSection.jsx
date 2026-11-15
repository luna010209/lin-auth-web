import { useCallback, useEffect, useState } from 'react';
import { enqueueSnackbar } from 'notistack';

import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Card from '@mui/material/Card';
import CircularProgress from '@mui/material/CircularProgress';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { alpha } from '@mui/material/styles';

import { Iconify } from '../../../../components/iconify';
import { getApiErrorMessage } from '../../../../api/axios';
import { getPersonaProduct, listPersonaProducts, setPersonaProduct } from '../../../../api/services/personaResources';
import { LIN_PRODUCTS } from '../personaStudioConfig';
import { useTranslate } from '../../../../locales';

const PRODUCT_META = {
  LANGA: { icon: 'solar:chat-round-dots-bold', color: 'primary', blurb: 'Language learning' },
  READ: { icon: 'solar:book-2-bold', color: 'info', blurb: 'Reading companion' },
  PROFILE: { icon: 'solar:user-id-bold', color: 'secondary', blurb: 'Public identity' },
};

export function PersonaStudioProductsSection({ personaId }) {
  const { t } = useTranslate('persona');
  const s = useCallback((key) => t(`studio.${key}`), [t]);
  const [loading, setLoading] = useState(true);
  const [assignments, setAssignments] = useState({});
  const [savingProduct, setSavingProduct] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const rows = (await listPersonaProducts()) || [];
      const map = {};
      rows.forEach((row) => {
        map[row.product] = row;
      });
      setAssignments(map);
    } catch {
      setAssignments({});
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const handleAssign = async (product) => {
    try {
      setSavingProduct(product);
      await setPersonaProduct(personaId, product);
      const fresh = await getPersonaProduct(product).catch(() => null);
      setAssignments((prev) => ({ ...prev, [product]: fresh || { product, personaId } }));
      enqueueSnackbar(s('products.assigned'), { variant: 'success' });
    } catch (error) {
      enqueueSnackbar(getApiErrorMessage(error, s('saveFail')), { variant: 'error' });
    } finally {
      setSavingProduct(null);
    }
  };

  if (loading) {
    return <Box sx={{ py: 8, display: 'flex', justifyContent: 'center' }}><CircularProgress /></Box>;
  }

  return (
    <Stack spacing={2}>
      <Typography variant="h5">{s('nav.products')}</Typography>
      <Typography variant="body2" color="text.secondary">{s('products.subtitle')}</Typography>
      <Stack spacing={2}>
        {LIN_PRODUCTS.map((product) => {
          const meta = PRODUCT_META[product] || {};
          const assigned = assignments[product];
          const isCurrent = Number(assigned?.personaId) === Number(personaId);
          return (
            <Card
              key={product}
              sx={(theme) => ({
                p: 2.5,
                display: 'flex',
                alignItems: 'center',
                gap: 2,
                border: isCurrent ? `2px solid ${theme.palette[meta.color || 'primary'].main}` : '1px solid',
                borderColor: isCurrent ? undefined : 'divider',
                background: isCurrent
                  ? `linear-gradient(120deg, ${alpha(theme.palette[meta.color || 'primary'].main, 0.16)}, transparent)`
                  : 'background.paper',
              })}
            >
              <Iconify icon={meta.icon || 'solar:box-bold'} width={48} sx={{ color: `${meta.color || 'primary'}.main` }} />
              <Box sx={{ flexGrow: 1 }}>
                <Typography variant="h6">{product}</Typography>
                <Typography variant="body2" color="text.secondary">{meta.blurb}</Typography>
                {assigned && (
                  <Typography variant="caption" color={isCurrent ? 'success.main' : 'text.secondary'}>
                    {isCurrent ? s('products.activeHere') : `${s('products.usedBy')} #${assigned.personaId}`}
                  </Typography>
                )}
              </Box>
              <Button
                variant={isCurrent ? 'outlined' : 'contained'}
                color={meta.color || 'primary'}
                disabled={savingProduct === product}
                onClick={() => handleAssign(product)}
              >
                {isCurrent ? s('products.reassign') : s('products.usePersona')}
              </Button>
            </Card>
          );
        })}
      </Stack>
    </Stack>
  );
}