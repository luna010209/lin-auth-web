import { useState } from 'react';
import { enqueueSnackbar } from 'notistack';

import Box from '@mui/material/Box';
import ButtonBase from '@mui/material/ButtonBase';
import IconButton from '@mui/material/IconButton';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';

import { getApiErrorMessage } from '../../api/axios';
import {
  reactToPost,
  removePostReaction,
  savePost,
  unsavePost,
} from '../../api/services/personaResources';
import { Iconify } from '../../components/iconify';
import { NetworkLabels } from '../../components/networkToggle/NetworkLabels';
import { PersonaAvatar } from '../../layouts/social/PersonaSwitcher';
import { useTranslate } from '../../locales';
import { RouterLink } from '../../routes/components/RouterLink';
import { paths } from '../../routes/paths';
import { compactCount, shortTimeAgo } from './feedUtils';
import { PostComments } from './PostComments';
import { PostEditForm } from './PostEditForm';
import { PostMedia } from './PostMedia';
import { ReactionButton } from './ReactionButton';

// ----------------------------------------------------------------------

const actionSx = {
  gap: 0.75,
  px: 1,
  height: 36,
  minWidth: 36,
  borderRadius: 18,
  typography: 'body2',
  color: 'text.secondary',
  '&:hover': { bgcolor: 'action.hover' },
};

/**
 * One post in the feed. `author` is resolved by the feed (API fields, or one of
 * the viewer's own personas); reactions and saves update optimistically via `onPatch`.
 * `onView` adds the button that opens the post. `detail` is the look inside the pop-up:
 * larger photos and open comments. A guest has no `viewer`; their actions call `onLogin`.
 * `own` is true for a post of any of the user's personas and adds the edit button.
 */
export function PostCard({ post, author, viewer, onPatch, onView, onLogin, own = false, detail = false }) {
  const { t } = useTranslate('feed');
  const [commentsOpen, setCommentsOpen] = useState(detail);
  const [editing, setEditing] = useState(false);

  const reactionCount = post.reactionCount ?? 0;
  const commentCount = post.commentCount ?? 0;

  const changeReaction = async (next) => {
    if (!viewer) {
      onLogin();
      return;
    }
    const previous = { myReaction: post.myReaction ?? null, reactionCount };
    if (next === previous.myReaction) return;

    const delta = (next ? 1 : 0) - (previous.myReaction ? 1 : 0);
    onPatch(post.id, { myReaction: next, reactionCount: Math.max(0, reactionCount + delta) });

    try {
      if (next) await reactToPost(viewer.id, post.id, next);
      else await removePostReaction(viewer.id, post.id);
    } catch (error) {
      onPatch(post.id, previous);
      enqueueSnackbar(getApiErrorMessage(error, t('post.reactFail')), { variant: 'error' });
    }
  };

  const toggleSave = async () => {
    if (!viewer) {
      onLogin();
      return;
    }
    const previous = Boolean(post.saved);
    onPatch(post.id, { saved: !previous });

    try {
      if (previous) await unsavePost(viewer.id, post.id);
      else await savePost(viewer.id, post.id);
    } catch (error) {
      onPatch(post.id, { saved: previous });
      enqueueSnackbar(getApiErrorMessage(error, t('post.saveFail')), { variant: 'error' });
    }
  };

  const authorName = author?.displayName?.trim() || t('post.unknownAuthor');

  return (
    <Box
      component="article"
      sx={(theme) => ({
        px: { xs: 2, sm: 3 },
        py: 2,
        display: 'flex',
        gap: 1.5,
        ...(!detail && { borderBottom: `1px solid ${theme.vars.palette.divider}` }),
      })}
    >
      <ButtonBase
        component={RouterLink}
        href={author?.id ? paths.persona.profile(author.id) : '#'}
        sx={{ borderRadius: '50%', flexShrink: 0, alignSelf: 'flex-start' }}
      >
        <PersonaAvatar persona={author} size={40} />
      </ButtonBase>

      <Box sx={{ flexGrow: 1, minWidth: 0 }}>
        <Stack direction="row" spacing={1} sx={{ alignItems: 'baseline' }}>
          <Typography
            component={RouterLink}
            href={author?.id ? paths.persona.profile(author.id) : '#'}
            variant="subtitle2"
            noWrap
            sx={{ color: 'text.primary', textDecoration: 'none', '&:hover': { textDecoration: 'underline' } }}
          >
            {authorName}
          </Typography>
          <Typography variant="caption" color="text.disabled" sx={{ flexShrink: 0 }}>
            {shortTimeAgo(post.createdAt)}
          </Typography>
          {post.network && (
            <NetworkLabels network={post.network} compact sx={{ alignSelf: 'center' }} />
          )}
          <Box
            sx={{ display: 'flex', alignSelf: 'center', ml: 'auto !important', mr: '-6px !important', my: -0.75 }}
          >
            {own && !editing && (
              <IconButton
                size="small"
                onClick={() => setEditing(true)}
                aria-label={t('post.edit')}
                title={t('post.edit')}
              >
                <Iconify icon="solar:pen-new-square-linear" />
              </IconButton>
            )}
            {onView && (
              <IconButton
                size="small"
                onClick={() => onView(post.id)}
                aria-label={t('post.view')}
                title={t('post.view')}
                aria-haspopup="dialog"
              >
                <Iconify icon="solar:full-screen-square-outline" />
              </IconButton>
            )}
          </Box>
        </Stack>

        {author?.headline?.trim() && (
          <Typography variant="caption" color="text.secondary" noWrap component="div">
            {author.headline}
          </Typography>
        )}

        {editing && (
          <PostEditForm
            post={post}
            onSaved={(patch) => {
              onPatch(post.id, patch);
              setEditing(false);
            }}
            onCancel={() => setEditing(false)}
          />
        )}

        {!editing && post.title && (
          <Typography variant="subtitle1" sx={{ mt: 0.75, overflowWrap: 'anywhere' }}>
            {post.title}
          </Typography>
        )}

        {!editing && post.description && (
          <Typography
            variant="body2"
            sx={{ mt: 0.5, whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}
          >
            {post.description}
          </Typography>
        )}

        <PostMedia images={post.images} videos={post.videos} large={detail} />

        {post.music?.title && (
          <Stack
            direction="row"
            spacing={1}
            sx={{ mt: 1.5, alignItems: 'center', color: 'text.secondary' }}
          >
            <Iconify icon="solar:music-note-2-linear" width={18} />
            <Typography variant="caption" noWrap>
              {[post.music.title, post.music.artistName].filter(Boolean).join(' · ')}
            </Typography>
          </Stack>
        )}

        <Stack direction="row" spacing={0.5} sx={{ mt: 1, ml: -1, alignItems: 'center' }}>
          <ReactionButton
            reaction={post.myReaction ?? null}
            count={reactionCount}
            onChange={changeReaction}
            label={t('post.react')}
            reactionLabel={(type) => t(`reaction.${type}`)}
          />

          <ButtonBase
            onClick={() => setCommentsOpen((value) => !value)}
            aria-label={t('post.comment')}
            aria-expanded={commentsOpen}
            sx={actionSx}
          >
            <Iconify icon="solar:chat-round-line-linear" width={22} />
            {commentCount > 0 && <span>{compactCount(commentCount)}</span>}
          </ButtonBase>

          <Box sx={{ flexGrow: 1 }} />

          <ButtonBase
            onClick={toggleSave}
            aria-label={post.saved ? t('post.unsave') : t('post.save')}
            aria-pressed={Boolean(post.saved)}
            sx={{ ...actionSx, color: post.saved ? 'text.primary' : 'text.secondary' }}
          >
            <Iconify icon={post.saved ? 'solar:bookmark-bold' : 'solar:bookmark-linear'} width={22} />
          </ButtonBase>
        </Stack>

        {commentsOpen && (
          <PostComments
            post={post}
            viewer={viewer}
            onLogin={onLogin}
            onCommentAdded={() => onPatch(post.id, { commentCount: commentCount + 1 })}
            onCommentDeleted={() =>
              onPatch(post.id, { commentCount: Math.max(0, commentCount - 1) })
            }
          />
        )}
      </Box>
    </Box>
  );
}
