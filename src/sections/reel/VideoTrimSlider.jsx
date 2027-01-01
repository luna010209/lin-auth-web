import { useCallback, useEffect, useRef, useState } from 'react';

import Box from '@mui/material/Box';
import Slider from '@mui/material/Slider';
import Typography from '@mui/material/Typography';

import { useTranslate } from '../../locales';

// ----------------------------------------------------------------------

function formatTime(ms) {
  const totalSec = Math.floor(ms / 1000);
  const min = Math.floor(totalSec / 60);
  const sec = totalSec % 60;
  const frac = Math.floor((ms % 1000) / 100);
  return `${min}:${String(sec).padStart(2, '0')}.${frac}`;
}

export function VideoTrimSlider({ videoRef, duration, trimRange, onTrimChange }) {
  const { t } = useTranslate('feed');
  const [playing, setPlaying] = useState(false);
  const rafRef = useRef(null);

  const durationMs = Math.round(duration * 1000);
  const [start, end] = trimRange;
  const trimmedDuration = (end - start) / 1000;

  const handleChange = useCallback(
    (_event, newValue) => {
      onTrimChange(newValue);
      const video = videoRef.current;
      if (video) {
        video.currentTime = newValue[0] / 1000;
      }
    },
    [onTrimChange, videoRef],
  );

  const previewTrim = useCallback(() => {
    const video = videoRef.current;
    if (!video) return;
    video.currentTime = start / 1000;
    video.play();
    setPlaying(true);

    const check = () => {
      if (video.currentTime >= end / 1000) {
        video.pause();
        video.currentTime = start / 1000;
        setPlaying(false);
        return;
      }
      rafRef.current = requestAnimationFrame(check);
    };
    rafRef.current = requestAnimationFrame(check);
  }, [videoRef, start, end]);

  useEffect(
    () => () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    },
    [],
  );

  return (
    <Box sx={{ px: 1, py: 1.5 }}>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 0.5 }}>
        <Typography variant="caption" color="text.secondary">
          {t('reel.trim')}
        </Typography>
        <Typography variant="caption" color="text.secondary">
          {formatTime(start)} – {formatTime(end)} ({trimmedDuration.toFixed(1)}s)
        </Typography>
      </Box>

      <Slider
        value={trimRange}
        onChange={handleChange}
        min={0}
        max={durationMs}
        step={100}
        disableSwap
        valueLabelDisplay="auto"
        valueLabelFormat={formatTime}
        sx={{
          '& .MuiSlider-thumb': { width: 14, height: 14 },
          '& .MuiSlider-rail': { opacity: 0.3 },
        }}
      />

      <Box
        onClick={playing ? undefined : previewTrim}
        sx={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: 0.5,
          cursor: playing ? 'default' : 'pointer',
          color: playing ? 'text.disabled' : 'primary.main',
          typography: 'caption',
          fontWeight: 600,
          mt: 0.5,
        }}
      >
        {playing ? t('reel.previewing') : t('reel.previewTrim')}
      </Box>
    </Box>
  );
}
