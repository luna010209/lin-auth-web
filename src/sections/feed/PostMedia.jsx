import Box from '@mui/material/Box';

// ----------------------------------------------------------------------

/**
 * Photos and videos of a post: one item fills the width, several scroll sideways.
 * `large` shows them bigger and a single one without cutting it.
 */
export function PostMedia({ images = [], videos = [], large = false }) {
  const items = [
    ...videos.filter((v) => v.videoUrl).map((v) => ({ kind: 'video', key: `v${v.id}`, ...v })),
    ...images.filter((i) => i.photoUrl).map((i) => ({ kind: 'image', key: `i${i.id}`, ...i })),
  ];

  if (items.length === 0) {
    return null;
  }

  const single = items.length === 1;

  const frameSx = (theme) => ({
    display: 'block',
    borderRadius: 1.5,
    bgcolor: 'background.neutral',
    border: `1px solid ${theme.vars.palette.divider}`,
    ...(single
      ? { width: 1, maxHeight: large ? '70vh' : 520, objectFit: large ? 'contain' : 'cover' }
      : { height: large ? { xs: 320, sm: 440 } : 260, width: 'auto', maxWidth: '85%', flexShrink: 0, objectFit: 'cover', scrollSnapAlign: 'start' }),
  });

  return (
    <Box
      sx={{
        mt: 1.5,
        display: 'flex',
        gap: 1,
        ...(!single && { overflowX: 'auto', scrollSnapType: 'x mandatory', pb: 0.5 }),
      }}
    >
      {items.map((item) =>
        item.kind === 'video' ? (
          <Box
            key={item.key}
            component="video"
            src={item.videoUrl}
            poster={item.thumbnailUrl || undefined}
            controls
            preload="none"
            sx={frameSx}
          />
        ) : (
          <Box
            key={item.key}
            component="img"
            src={item.photoUrl}
            alt={item.caption || ''}
            loading="lazy"
            sx={frameSx}
          />
        )
      )}
    </Box>
  );
}
