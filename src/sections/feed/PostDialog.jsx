import { useEffect, useState } from 'react';

import Box from '@mui/material/Box';
import CircularProgress from '@mui/material/CircularProgress';
import Dialog from '@mui/material/Dialog';
import DialogTitle from '@mui/material/DialogTitle';
import IconButton from '@mui/material/IconButton';
import Typography from '@mui/material/Typography';
import useMediaQuery from '@mui/material/useMediaQuery';

import { getApiErrorMessage } from '../../api/axios';
import { getPersonaPost, getPublicPost } from '../../api/services/personaResources';
import { Iconify } from '../../components/iconify';
import { useTranslate } from '../../locales';
import { PostCard } from './PostCard';

// ----------------------------------------------------------------------

/**
 * One post in a pop-up. `feedPost` is the post when the feed has it; otherwise it is loaded here.
 * A guest has no `viewer`.
 */
export function PostDialog({ postId, feedPost, viewer, resolveAuthor, isOwn, onPatch, onLogin, onClose }) {
  const { t } = useTranslate('feed');
  const fullScreen = useMediaQuery((theme) => theme.breakpoints.down('sm'));
  const [loadedPost, setLoadedPost] = useState(null);
  const [errorMessage, setErrorMessage] = useState('');

  const viewerId = viewer?.id ?? null;
  const inFeed = Boolean(feedPost);
  const post = feedPost ?? loadedPost;

  useEffect(() => {
    if (inFeed) return undefined;
    let ignore = false;

    (viewerId == null ? getPublicPost(postId) : getPersonaPost(viewerId, postId))
      .then((result) => {
        if (!ignore) setLoadedPost(result);
      })
      .catch((error) => {
        if (!ignore) setErrorMessage(getApiErrorMessage(error, t('post.loadFail')));
      });

    return () => {
      ignore = true;
    };
  }, [inFeed, postId, t, viewerId]);

  const patchPost = (id, patch) => {
    setLoadedPost((current) => current && { ...current, ...patch });
    onPatch(id, patch);
  };

  const renderContent = () => {
    if (post) {
      return (
        <PostCard
          post={post}
          author={resolveAuthor(post)}
          viewer={viewer}
          own={isOwn(post)}
          onPatch={patchPost}
          onLogin={onLogin}
          detail
        />
      );
    }

    return (
      <Box sx={{ py: 8, px: 3, textAlign: 'center' }}>
        {errorMessage ? (
          <Typography color="text.secondary">{errorMessage}</Typography>
        ) : (
          <CircularProgress size={28} color="inherit" />
        )}
      </Box>
    );
  };

  return (
    <Dialog
      open
      onClose={onClose}
      fullScreen={fullScreen}
      fullWidth
      maxWidth="md"
      aria-labelledby="post-dialog-title"
    >
      <DialogTitle
        id="post-dialog-title"
        sx={(theme) => ({
          px: { xs: 2, sm: 3 },
          py: 1,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          borderBottom: `1px solid ${theme.vars.palette.divider}`,
        })}
      >
        {t('post.title')}
        <IconButton onClick={onClose} aria-label={t('post.close')} title={t('post.close')} edge="end">
          <Iconify icon="mingcute:close-line" />
        </IconButton>
      </DialogTitle>

      <Box sx={{ overflowY: 'auto' }}>{renderContent()}</Box>
    </Dialog>
  );
}
