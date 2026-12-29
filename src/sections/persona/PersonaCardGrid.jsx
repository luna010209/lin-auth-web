import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import CardActionArea from '@mui/material/CardActionArea';
import CardContent from '@mui/material/CardContent';
import IconButton from '@mui/material/IconButton';
import Skeleton from '@mui/material/Skeleton';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import Avatar from '@mui/material/Avatar';
import { alpha } from '@mui/material/styles';

import { Iconify } from '../../components/iconify';
import { NetworkLabels } from '../../components/networkToggle/NetworkLabels';
import { resolvePersonaAvatarUrl } from '../../utils/personaMedia';
import { formatDateTime } from '../../utils/formatTime';

// ----------------------------------------------------------------------

function PersonaCardSkeleton() {
  return (
    <Card sx={{ height: 1 }}>
      <CardContent sx={{ p: 2.5 }}>
        <Stack spacing={2} sx={{ alignItems: 'center' }}>
          <Skeleton variant="circular" width={88} height={88} />
          <Skeleton width="70%" height={28} />
          <Skeleton width="90%" height={20} />
          <Skeleton width="100%" height={40} />
        </Stack>
      </CardContent>
    </Card>
  );
}

function PersonaCard({ persona, labels, onOpen, onDelete, deleteDisabled, avatarCacheBust, selected }) {
  const avatarUrl = resolvePersonaAvatarUrl(persona, avatarCacheBust);
  const name = persona.displayName?.trim() || labels.unnamed;
  const initial = name.charAt(0).toUpperCase();

  return (
    <Card
      sx={(theme) => ({
        height: 1,
        position: 'relative',
        overflow: 'visible',
        border: `1px solid ${
          selected ? theme.palette.primary.main : alpha(theme.palette.primary.main, 0.12)
        }`,
        background: `linear-gradient(165deg, ${alpha(theme.palette.primary.main, selected ? 0.12 : 0.06)} 0%, ${theme.palette.background.paper} 48%)`,
        boxShadow: selected ? theme.shadows[6] : 'none',
        transition: theme.transitions.create(['box-shadow', 'transform', 'border-color'], {
          duration: theme.transitions.duration.shorter,
        }),
        '&:hover': {
          boxShadow: theme.shadows[8],
          transform: 'translateY(-2px)',
        },
      })}
    >
      <IconButton
        size="small"
        color="error"
        disabled={deleteDisabled}
        onClick={(event) => {
          event.stopPropagation();
          onDelete(persona.id);
        }}
        aria-label={labels.delete}
        title={deleteDisabled ? labels.deleteLastHint : undefined}
        sx={{
          position: 'absolute',
          top: 8,
          right: 8,
          zIndex: 2,
          bgcolor: 'background.paper',
          boxShadow: 1,
          '&:hover': { bgcolor: 'background.paper' },
        }}
      >
        <Iconify icon="solar:trash-bin-trash-bold" width={18} />
      </IconButton>

      <CardActionArea onClick={() => onOpen(persona.id)} sx={{ height: 1, borderRadius: 1 }}>
        <CardContent sx={{ p: 2.5, pt: 3 }}>
          <Stack spacing={2} sx={{ alignItems: 'center', textAlign: 'center' }}>
            <Avatar
              src={avatarUrl || undefined}
              alt={name}
              sx={(theme) => ({
                width: 88,
                height: 88,
                fontSize: 32,
                fontWeight: 700,
                border: `3px solid ${theme.palette.background.paper}`,
                boxShadow: theme.shadows[4],
              })}
            >
              {initial}
            </Avatar>

            <Box sx={{ width: 1 }}>
              <Typography variant="subtitle1" noWrap sx={{ fontWeight: 700 }}>
                {name}
              </Typography>
              <NetworkLabels network={persona.network} sx={{ my: 0.75 }} />
              {persona.headline?.trim() && (
                <Typography variant="body2" color="primary.main" sx={{ mt: 0.25 }} noWrap>
                  {persona.headline}
                </Typography>
              )}
              {persona.bio?.trim() && (
                <Typography
                  variant="body2"
                  color="text.secondary"
                  sx={{
                    mt: 1,
                    display: '-webkit-box',
                    WebkitLineClamp: 3,
                    WebkitBoxOrient: 'vertical',
                    overflow: 'hidden',
                    minHeight: 60,
                  }}
                >
                  {persona.bio}
                </Typography>
              )}
            </Box>

            <Typography variant="caption" color="text.disabled" sx={{ alignSelf: 'stretch' }}>
              {labels.createdAt}: {persona.createdAt ? formatDateTime(persona.createdAt) : '—'}
            </Typography>
          </Stack>
        </CardContent>
      </CardActionArea>
    </Card>
  );
}

export function PersonaCardGrid({
  personas,
  loading,
  skeletonCount = 6,
  labels,
  onOpen,
  onDelete,
  isLastPersona,
  avatarCacheBustById = {},
  selectedId = null,
}) {
  if (loading) {
    return (
      <Box
        sx={{
          display: 'grid',
          gap: 2.5,
          gridTemplateColumns: {
            xs: '1fr',
            sm: 'repeat(2, 1fr)',
            md: 'repeat(3, 1fr)',
          },
        }}
      >
        {Array.from({ length: skeletonCount }, (_, index) => (
          <PersonaCardSkeleton key={index} />
        ))}
      </Box>
    );
  }

  return (
    <Box
      sx={{
        display: 'grid',
        gap: 2.5,
        gridTemplateColumns: {
          xs: '1fr',
          sm: 'repeat(2, 1fr)',
          md: 'repeat(3, 1fr)',
          lg: 'repeat(3, 1fr)',
        },
      }}
    >
      {personas.map((persona) => (
        <PersonaCard
          key={persona.id}
          persona={persona}
          labels={labels}
          onOpen={onOpen}
          onDelete={onDelete}
          deleteDisabled={isLastPersona}
          avatarCacheBust={avatarCacheBustById[persona.id]}
          selected={selectedId === persona.id}
        />
      ))}
    </Box>
  );
}