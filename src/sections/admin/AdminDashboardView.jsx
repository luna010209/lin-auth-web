import { useCallback, useEffect, useState } from 'react';
import { enqueueSnackbar } from 'notistack';

import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import CircularProgress from '@mui/material/CircularProgress';
import Grid from '@mui/material/Grid';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';

import { fetchAdminUserOverview, fetchAdminUserStats } from '../../api/services/adminService';
import { getApiErrorMessage } from '../../api/axios';
import { PageDocumentTitle } from '../../components/documentTitle/PageDocumentTitle';
import { useTranslate } from '../../locales';

function StatCard({ label, value }) {
  return (
    <Card sx={{ p: 2.5, height: 1 }}>
      <Typography variant="overline" color="text.secondary">
        {label}
      </Typography>
      <Typography variant="h4" sx={{ mt: 0.5 }}>
        {value ?? '—'}
      </Typography>
    </Card>
  );
}

export function AdminDashboardView() {
  const { t } = useTranslate('admin');
  const a = useCallback((key) => t(key), [t]);

  const [loading, setLoading] = useState(true);
  const [overview, setOverview] = useState(null);
  const [rangeTotal, setRangeTotal] = useState(null);

  useEffect(() => {
    let cancelled = false;

    (async () => {
      setLoading(true);
      try {
        const [overviewData, statsData] = await Promise.all([
          fetchAdminUserOverview(),
          fetchAdminUserStats(),
        ]);
        if (cancelled) return;
        setOverview(overviewData);
        setRangeTotal(statsData?.totalUsers ?? null);
      } catch (error) {
        if (!cancelled) {
          enqueueSnackbar(getApiErrorMessage(error, a('loadFail')), { variant: 'error' });
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [a]);

  return (
    <>
      <PageDocumentTitle title={a('title')} />

      <Box sx={{ p: { xs: 2, md: 3 }, maxWidth: 960, mx: 'auto', width: 1 }}>
        <Typography variant="h4" sx={{ mb: 3 }}>
          {a('title')}
        </Typography>

        {loading ? (
          <Stack sx={{ py: 8, alignItems: 'center' }}>
            <CircularProgress />
          </Stack>
        ) : (
          <Grid container spacing={2}>
            <Grid size={{ xs: 12, sm: 4 }}>
              <StatCard label={a('totalUsers')} value={overview?.totalUsers} />
            </Grid>
            <Grid size={{ xs: 12, sm: 4 }}>
              <StatCard label={a('newThisMonth')} value={overview?.newUsersThisMonth} />
            </Grid>
            <Grid size={{ xs: 12, sm: 4 }}>
              <StatCard label={a('firebaseLinked')} value={overview?.firebaseLinkedUsers} />
            </Grid>
            {rangeTotal != null && (
              <Grid size={{ xs: 12 }}>
                <StatCard label={a('statsTotal')} value={rangeTotal} />
              </Grid>
            )}
          </Grid>
        )}
      </Box>
    </>
  );
}