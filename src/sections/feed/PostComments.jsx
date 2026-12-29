import { useCallback, useEffect, useState } from 'react';
import { enqueueSnackbar } from 'notistack';

import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import CircularProgress from '@mui/material/CircularProgress';
import InputBase from '@mui/material/InputBase';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';

import { getApiErrorMessage } from '../../api/axios';
import {
  createPostComment,
  deletePostComment,
  listPostComments,
  listPublicPostComments,
} from '../../api/services/personaResources';
import { PersonaAvatar } from '../../layouts/social/PersonaSwitcher';
import { useTranslate } from '../../locales';
import { shortTimeAgo } from './feedUtils';

// ----------------------------------------------------------------------

const PAGE_SIZE = 20;

/** A guest has no `viewer`: they read the comments and get a login button instead of the form. */
export function PostComments({ post, viewer, onLogin, onCommentAdded, onCommentDeleted }) {
  const { t } = useTranslate('feed');
  const [comments, setComments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [body, setBody] = useState('');
  const [sending, setSending] = useState(false);

  const viewerId = viewer?.id ?? null;

  const load = useCallback(async () => {
    try {
      const params = { limit: PAGE_SIZE };
      const page = await (viewerId == null
        ? listPublicPostComments(post.id, params)
        : listPostComments(viewerId, post.id, params));
      setComments(page?.items ?? []);
    } catch (error) {
      enqueueSnackbar(getApiErrorMessage(error, t('comments.loadFail')), { variant: 'error' });
    } finally {
      setLoading(false);
    }
  }, [post.id, t, viewerId]);

  useEffect(() => {
    load();
  }, [load]);

  const submit = async (event) => {
    event.preventDefault();
    const text = body.trim();
    if (!text || sending) return;

    try {
      setSending(true);
      await createPostComment(viewer.id, post.id, { body: text });
      setBody('');
      onCommentAdded();
      await load();
    } catch (error) {
      enqueueSnackbar(getApiErrorMessage(error, t('comments.sendFail')), { variant: 'error' });
    } finally {
      setSending(false);
    }
  };

  return (
    <Box sx={{ mt: 1.5 }}>
      {viewer ? (
        <Stack
          component="form"
          direction="row"
          spacing={1.5}
          onSubmit={submit}
          sx={{ alignItems: 'center' }}
        >
          <PersonaAvatar persona={viewer} size={28} />
          <InputBase
            value={body}
            onChange={(event) => setBody(event.target.value)}
            placeholder={t('comments.placeholder', { name: post.personaName || '' }).trim()}
            inputProps={{ 'aria-label': t('comments.label'), maxLength: 2000 }}
            sx={{ flexGrow: 1, typography: 'body2' }}
          />
          <Button type="submit" size="small" disabled={!body.trim() || sending}>
            {t('comments.send')}
          </Button>
        </Stack>
      ) : (
        <Button size="small" onClick={onLogin} sx={{ ml: -0.5 }}>
          {t('guest.commentLogin')}
        </Button>
      )}

      {loading ? (
        <Box sx={{ py: 2, display: 'flex', justifyContent: 'center' }}>
          <CircularProgress size={20} />
        </Box>
      ) : (
        <Stack spacing={1.5} sx={{ mt: comments.length ? 2 : 0 }}>
          {comments.map((comment) => {
            const isOwn = viewerId != null && Number(comment.personaId) === Number(viewerId);
            return (
              <Stack key={comment.id} direction="row" spacing={1.5}>
                <PersonaAvatar persona={{ displayName: comment.personaName }} size={28} />
                <Box sx={{ minWidth: 0, flexGrow: 1 }}>
                  <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
                    <Typography variant="subtitle2" component="span">
                      {comment.personaName || t('post.unknownAuthor')}
                    </Typography>
                    <Typography variant="caption" color="text.disabled">
                      {shortTimeAgo(comment.createdAt)}
                    </Typography>
                    {isOwn && comment.visible !== false && (
                      <Button
                        size="small"
                        color="inherit"
                        sx={{ minWidth: 0, ml: 'auto' }}
                        onClick={async () => {
                          try {
                            await deletePostComment(viewer.id, post.id, comment.id);
                            onCommentDeleted();
                            await load();
                          } catch (error) {
                            enqueueSnackbar(getApiErrorMessage(error, t('comments.deleteFail')), {
                              variant: 'error',
                            });
                          }
                        }}
                      >
                        {t('comments.delete')}
                      </Button>
                    )}
                  </Stack>
                  <Typography
                    variant="body2"
                    sx={{ whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}
                  >
                    {comment.body}
                  </Typography>
                  {comment.visibilityNotice && (
                    <Typography variant="caption" color="warning.main">
                      {comment.visibilityNotice}
                    </Typography>
                  )}
                </Box>
              </Stack>
            );
          })}
        </Stack>
      )}
    </Box>
  );
}
