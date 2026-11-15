import { useEffect, useRef, useState } from 'react';

import Box from '@mui/material/Box';
import ButtonBase from '@mui/material/ButtonBase';
import Fade from '@mui/material/Fade';
import Paper from '@mui/material/Paper';
import Popper from '@mui/material/Popper';

import { Iconify } from '../../components/iconify';
import { REACTIONS, compactCount, reactionEmoji } from './feedUtils';

// ----------------------------------------------------------------------

const OPEN_DELAY = 350;
const CLOSE_DELAY = 250;
const LONG_PRESS = 400;

/**
 * Heart button. Click toggles a like (or clears the current reaction);
 * hover or long-press opens the six-reaction picker.
 */
export function ReactionButton({ reaction, count, onChange, label, reactionLabel }) {
  const timerRef = useRef(null);
  const longPressedRef = useRef(false);
  const [anchorEl, setAnchorEl] = useState(null);
  const [open, setOpen] = useState(false);

  useEffect(() => () => clearTimeout(timerRef.current), []);

  const schedule = (next, delay) => {
    clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => setOpen(next), delay);
  };

  const pick = (type) => {
    clearTimeout(timerRef.current);
    setOpen(false);
    onChange(type);
  };

  const handleClick = () => {
    if (longPressedRef.current) {
      longPressedRef.current = false;
      return;
    }
    pick(reaction ? null : 'LIKE');
  };

  const emoji = reactionEmoji(reaction);

  return (
    <Box
      onMouseEnter={() => schedule(true, OPEN_DELAY)}
      onMouseLeave={() => schedule(false, CLOSE_DELAY)}
      sx={{ display: 'inline-flex' }}
    >
      <ButtonBase
        ref={setAnchorEl}
        onClick={handleClick}
        onTouchStart={() => {
          longPressedRef.current = false;
          clearTimeout(timerRef.current);
          timerRef.current = setTimeout(() => {
            longPressedRef.current = true;
            setOpen(true);
          }, LONG_PRESS);
        }}
        onTouchEnd={() => {
          if (!longPressedRef.current) clearTimeout(timerRef.current);
        }}
        onContextMenu={(event) => {
          if (longPressedRef.current) event.preventDefault();
        }}
        aria-label={label}
        aria-pressed={Boolean(reaction)}
        sx={{
          gap: 0.75,
          px: 1,
          height: 36,
          minWidth: 36,
          borderRadius: 18,
          typography: 'body2',
          color: reaction ? 'error.main' : 'text.secondary',
          '&:hover': { bgcolor: 'action.hover' },
        }}
      >
        {emoji && reaction !== 'LIKE' ? (
          <Box component="span" sx={{ fontSize: 18, lineHeight: 1 }}>
            {emoji}
          </Box>
        ) : (
          <Iconify icon={reaction ? 'solar:heart-bold' : 'solar:heart-linear'} width={22} />
        )}
        {count > 0 && <span>{compactCount(count)}</span>}
      </ButtonBase>

      <Popper
        open={open && Boolean(anchorEl)}
        anchorEl={anchorEl}
        placement="top-start"
        transition
        sx={(theme) => ({ zIndex: theme.zIndex.tooltip })}
      >
        {({ TransitionProps }) => (
          <Fade {...TransitionProps} timeout={150}>
            <Paper
              elevation={8}
              onMouseEnter={() => clearTimeout(timerRef.current)}
              sx={{ mb: 0.5, p: 0.5, display: 'flex', gap: 0.25, borderRadius: 999 }}
            >
              {REACTIONS.map((item) => (
                <ButtonBase
                  key={item.type}
                  onClick={() => pick(item.type === reaction ? null : item.type)}
                  aria-label={reactionLabel(item.type)}
                  title={reactionLabel(item.type)}
                  sx={{
                    width: 40,
                    height: 40,
                    fontSize: 24,
                    borderRadius: '50%',
                    transition: 'transform 120ms',
                    bgcolor: item.type === reaction ? 'action.selected' : 'transparent',
                    '&:hover': { transform: 'scale(1.25)' },
                  }}
                >
                  {item.emoji}
                </ButtonBase>
              ))}
            </Paper>
          </Fade>
        )}
      </Popper>
    </Box>
  );
}
