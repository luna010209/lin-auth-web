import { useCallback, useEffect, useState } from 'react';

import Avatar from '@mui/material/Avatar';
import Box from '@mui/material/Box';
import ButtonBase from '@mui/material/ButtonBase';
import Skeleton from '@mui/material/Skeleton';
import Typography from '@mui/material/Typography';

import { listStoryGroups } from '../../api/services/personaResources';
import { Iconify } from '../../components/iconify';
import { useTranslate } from '../../locales';
import { useRouter } from '../../routes/hooks/useRouter';
import { paths } from '../../routes/paths';

// ----------------------------------------------------------------------

function StoryCircle({ group, onClick }) {
  return (
    <ButtonBase
      onClick={() => onClick(group)}
      sx={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        gap: 0.5,
        width: 72,
        flexShrink: 0,
      }}
    >
      <Box
        sx={{
          width: 56,
          height: 56,
          borderRadius: '50%',
          p: '3px',
          background: group.hasUnviewed
            ? 'linear-gradient(135deg, #f09433, #e6683c, #dc2743, #cc2366, #bc1888)'
            : 'transparent',
          border: (theme) => group.hasUnviewed ? 'none' : `2px solid ${theme.vars.palette.divider}`,
        }}
      >
        <Avatar
          src={group.personaAvatarUrl}
          alt={group.personaName}
          sx={{ width: 1, height: 1, border: '2px solid', borderColor: 'background.default' }}
        />
      </Box>
      <Typography
        variant="caption"
        noWrap
        sx={{
          maxWidth: 68,
          color: 'text.secondary',
          fontWeight: group.hasUnviewed ? 600 : 400,
        }}
      >
        {group.personaName}
      </Typography>
    </ButtonBase>
  );
}

function AddStoryButton({ onClick, label }) {
  return (
    <ButtonBase
      onClick={onClick}
      sx={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        gap: 0.5,
        width: 72,
        flexShrink: 0,
      }}
    >
      <Box
        sx={{
          width: 56,
          height: 56,
          borderRadius: '50%',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          border: (theme) => `2px dashed ${theme.vars.palette.divider}`,
          color: 'text.secondary',
          '&:hover': { borderColor: 'text.primary', color: 'text.primary' },
          transition: 'all 0.2s',
        }}
      >
        <Iconify icon="solar:add-circle-linear" width={28} />
      </Box>
      <Typography variant="caption" noWrap sx={{ maxWidth: 68, color: 'text.secondary' }}>
        {label}
      </Typography>
    </ButtonBase>
  );
}

export function StoryBar({ viewerId, mode, onOpenStory, onGroupsLoaded }) {
  const { t } = useTranslate('feed');
  const router = useRouter();
  const [groups, setGroups] = useState([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    if (!viewerId) return;
    try {
      setLoading(true);
      const data = await listStoryGroups(viewerId, { mode });
      setGroups(data ?? []);
      onGroupsLoaded?.(data ?? []);
    } catch {
      setGroups([]);
    } finally {
      setLoading(false);
    }
  }, [viewerId, mode]);

  useEffect(() => { load(); }, [load]);

  if (!viewerId) return null;
  if (!loading && groups.length === 0) {
    return (
      <Box
        sx={(theme) => ({
          px: { xs: 2, sm: 3 },
          py: 1.5,
          display: 'flex',
          gap: 1,
          borderBottom: `1px solid ${theme.vars.palette.divider}`,
          overflowX: 'auto',
          '&::-webkit-scrollbar': { display: 'none' },
        })}
      >
        <AddStoryButton
          onClick={() => router.push(paths.main.createStory)}
          label={t('story.add')}
        />
      </Box>
    );
  }

  return (
    <Box
      sx={(theme) => ({
        px: { xs: 2, sm: 3 },
        py: 1.5,
        display: 'flex',
        gap: 1,
        borderBottom: `1px solid ${theme.vars.palette.divider}`,
        overflowX: 'auto',
        '&::-webkit-scrollbar': { display: 'none' },
      })}
    >
      <AddStoryButton
        onClick={() => router.push(paths.main.createStory)}
        label={t('story.add')}
      />

      {loading
        ? Array.from({ length: 4 }, (_, i) => (
            <Box key={i} sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 0.5, width: 72, flexShrink: 0 }}>
              <Skeleton variant="circular" width={56} height={56} />
              <Skeleton width={48} height={14} />
            </Box>
          ))
        : groups.map((group) => (
            <StoryCircle key={group.personaId} group={group} onClick={onOpenStory} />
          ))}
    </Box>
  );
}
