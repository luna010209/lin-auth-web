import { useCallback, useEffect, useRef, useState } from 'react';

import Avatar from '@mui/material/Avatar';
import Box from '@mui/material/Box';
import Dialog from '@mui/material/Dialog';
import IconButton from '@mui/material/IconButton';
import LinearProgress from '@mui/material/LinearProgress';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';

import { markStoryViewed } from '../../api/services/personaResources';
import { Iconify } from '../../components/iconify';

// ----------------------------------------------------------------------

const STORY_DURATION = 5000; // 5s per story for images

function ProgressBars({ total, current, progress }) {
  return (
    <Stack direction="row" spacing={0.5} sx={{ px: 1, pt: 1 }}>
      {Array.from({ length: total }, (_, i) => (
        <LinearProgress
          key={i}
          variant="determinate"
          value={i < current ? 100 : i === current ? progress : 0}
          sx={{
            flex: 1,
            height: 3,
            borderRadius: 2,
            bgcolor: 'rgba(255,255,255,0.3)',
            '& .MuiLinearProgress-bar': { bgcolor: 'common.white', borderRadius: 2 },
          }}
        />
      ))}
    </Stack>
  );
}

export function StoryViewer({ group, groups, onClose, viewerId }) {
  const [groupIndex, setGroupIndex] = useState(() =>
    groups.findIndex((g) => g.personaId === group.personaId)
  );
  const [storyIndex, setStoryIndex] = useState(0);
  const [progress, setProgress] = useState(0);
  const [paused, setPaused] = useState(false);
  const timerRef = useRef(null);
  const videoRef = useRef(null);

  const currentGroup = groups[groupIndex];
  const stories = currentGroup?.stories ?? [];
  const story = stories[storyIndex];

  const isVideo = story?.mediaType === 'VIDEO';

  const markViewed = useCallback(
    (storyId) => {
      if (viewerId) markStoryViewed(viewerId, storyId).catch(() => {});
    },
    [viewerId],
  );

  useEffect(() => {
    if (story && !story.viewed) markViewed(story.id);
  }, [story, markViewed]);

  const goNext = useCallback(() => {
    if (storyIndex < stories.length - 1) {
      setStoryIndex((i) => i + 1);
      setProgress(0);
    } else if (groupIndex < groups.length - 1) {
      setGroupIndex((i) => i + 1);
      setStoryIndex(0);
      setProgress(0);
    } else {
      onClose();
    }
  }, [storyIndex, stories.length, groupIndex, groups.length, onClose]);

  const goPrev = useCallback(() => {
    if (storyIndex > 0) {
      setStoryIndex((i) => i - 1);
      setProgress(0);
    } else if (groupIndex > 0) {
      setGroupIndex((i) => i - 1);
      const prevStories = groups[groupIndex - 1]?.stories ?? [];
      setStoryIndex(prevStories.length - 1);
      setProgress(0);
    }
  }, [storyIndex, groupIndex, groups]);

  // Auto-advance for images
  useEffect(() => {
    if (!story || isVideo || paused) return undefined;
    const start = Date.now();
    timerRef.current = setInterval(() => {
      const elapsed = Date.now() - start;
      const pct = Math.min((elapsed / STORY_DURATION) * 100, 100);
      setProgress(pct);
      if (pct >= 100) {
        clearInterval(timerRef.current);
        goNext();
      }
    }, 50);
    return () => clearInterval(timerRef.current);
  }, [story, isVideo, paused, goNext]);

  // Handle video time updates
  const handleVideoTimeUpdate = () => {
    const v = videoRef.current;
    if (v && v.duration) setProgress((v.currentTime / v.duration) * 100);
  };

  const handleVideoEnd = () => goNext();

  useEffect(() => {
    const handleKey = (e) => {
      if (e.key === 'ArrowRight') goNext();
      else if (e.key === 'ArrowLeft') goPrev();
      else if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [goNext, goPrev, onClose]);

  const timeAgoRef = useRef('');
  if (story?.createdAt) {
    // eslint-disable-next-line react-hooks/purity
    const hours = Math.round((Date.now() - new Date(story.createdAt).getTime()) / 3600000);
    timeAgoRef.current = `${hours}h`;
  }

  if (!story) return null;
  const timeAgo = timeAgoRef.current;

  return (
    <Dialog
      open
      onClose={onClose}
      fullScreen
      PaperProps={{
        sx: {
          bgcolor: 'common.black',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
        },
      }}
    >
      <Box
        sx={{
          position: 'relative',
          width: 1,
          maxWidth: 420,
          height: 1,
          maxHeight: '100dvh',
          display: 'flex',
          flexDirection: 'column',
        }}
      >
        {/* Progress bars */}
        <Box sx={{ position: 'absolute', top: 0, left: 0, right: 0, zIndex: 2 }}>
          <ProgressBars total={stories.length} current={storyIndex} progress={progress} />
        </Box>

        {/* Header */}
        <Stack
          direction="row"
          spacing={1}
          sx={{
            position: 'absolute',
            top: 20,
            left: 8,
            right: 8,
            zIndex: 2,
            alignItems: 'center',
          }}
        >
          <Avatar src={currentGroup.personaAvatarUrl} sx={{ width: 36, height: 36 }} />
          <Typography variant="subtitle2" sx={{ color: 'common.white', flexGrow: 1 }}>
            {currentGroup.personaName}
          </Typography>
          <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.7)' }}>
            {timeAgo}
          </Typography>
          <IconButton onClick={onClose} sx={{ color: 'common.white' }}>
            <Iconify icon="mingcute:close-line" width={24} />
          </IconButton>
        </Stack>

        {/* Media */}
        <Box
          sx={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }}
          onMouseDown={() => setPaused(true)}
          onMouseUp={() => setPaused(false)}
          onTouchStart={() => setPaused(true)}
          onTouchEnd={() => setPaused(false)}
        >
          {story.mediaUrl ? (
            isVideo ? (
              <Box
                component="video"
                ref={videoRef}
                src={story.mediaUrl}
                autoPlay
                playsInline
                onTimeUpdate={handleVideoTimeUpdate}
                onEnded={handleVideoEnd}
                sx={{ width: 1, height: 1, objectFit: 'contain' }}
              />
            ) : (
              <Box
                component="img"
                src={story.mediaUrl}
                alt=""
                sx={{ width: 1, height: 1, objectFit: 'contain' }}
              />
            )
          ) : (
            <Box sx={{ p: 4, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <Typography variant="h5" sx={{ color: 'common.white', textAlign: 'center' }}>
                {story.text}
              </Typography>
            </Box>
          )}
        </Box>

        {/* Text overlay (when media exists) */}
        {story.text && story.mediaUrl && (
          <Box
            sx={{
              position: 'absolute',
              bottom: 60,
              left: 0,
              right: 0,
              px: 3,
              py: 1.5,
              bgcolor: 'rgba(0,0,0,0.5)',
              backdropFilter: 'blur(4px)',
              zIndex: 2,
            }}
          >
            <Typography variant="body2" sx={{ color: 'common.white', textAlign: 'center' }}>
              {story.text}
            </Typography>
          </Box>
        )}

        {/* Tap zones for prev/next */}
        <Box
          onClick={goPrev}
          sx={{ position: 'absolute', top: 0, left: 0, bottom: 0, width: '30%', zIndex: 1, cursor: 'pointer' }}
        />
        <Box
          onClick={goNext}
          sx={{ position: 'absolute', top: 0, right: 0, bottom: 0, width: '70%', zIndex: 1, cursor: 'pointer' }}
        />
      </Box>
    </Dialog>
  );
}
